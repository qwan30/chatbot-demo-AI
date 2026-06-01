# BẢN ĐÁNH GIÁ VÀ ĐỀ XUẤT CẢI TIẾN DỰ ÁN (PROJECT REFLECTION)

Tài liệu này phân tích cấu trúc hiện tại, trạng thái mã nguồn và đề xuất các điểm cần cải thiện cho dự án **AI Job Assistant (Aivora/AITasker)**.

---

## 1. Tổng Quan Dự Án & Kiến Trúc Hiện Tại

Dự án là một hệ thống hỗ trợ người tuyển dụng (Client) tạo tin tuyển dụng (Job Post) chất lượng cao bằng AI thông qua giao diện Chat kết hợp Form chỉnh sửa tương tác thời gian thực.

### Cấu trúc thư mục chính:
*   **Surfaces/Frontend (`src/`):** React 19 + TypeScript + Vite + Tailwind CSS v4 + Motion/React (Framer Motion).
*   **Backend (`server/`):** Node.js + Express + TypeScript + `better-sqlite3` + Zod (Validation) + Google Generative AI SDK (`gemini-2.5-flash`).
*   **Harness Layer (`docs/`, `scripts/`):** Hệ thống đặc tả tác vụ (stories, decisions, test matrix) phục vụ cho việc cộng tác giữa người dùng và AI Agent (theo chuẩn RIPER-5 / Harness Maturity Ladder H2).

---

## 2. Phân Tích Trạng Thái Mã Nguồn & Điểm Cần Cải Thiện

Qua việc phân tích sâu các file nguồn từ cả phía Frontend và Backend, dưới đây là các phát hiện quan trọng về mặt kiến trúc, kỹ thuật và UX cần được tối ưu:

### 2.1. Quản lý Trạng thái Chat & Phiên làm việc (State & Session Management)
*   **Hiện trạng:** Frontend (`src/App.tsx`) thực hiện lưu trữ toàn bộ lịch sử hội thoại (`messages`), phiên chat (`sessions`), và thông tin gợi ý (`suggestion`) vào `localStorage` của trình duyệt. 
*   **Hạn chế:** 
    *   **Mất mát dữ liệu:** Người dùng sẽ mất toàn bộ lịch sử chat nếu xóa cache trình duyệt hoặc chuyển đổi thiết bị (mặc dù gợi ý công việc đã được lưu trong SQLite ở backend).
    *   **Thiếu API backend:** Backend hoàn toàn thiếu các endpoint để lấy danh sách Session hoặc lịch sử hội thoại của một Client.
*   **Đề xuất:** 
    1.  Xây dựng thêm các bảng `chat_sessions` và `chat_messages` trong cơ sở dữ liệu SQLite để lưu trữ lịch sử hội thoại lâu dài.
    2.  Bổ sung các API endpoint trên server: `GET /api/v1/sessions` và `GET /api/v1/sessions/:id/messages`.
    3.  Chuyển việc quản lý state phức tạp ở `src/App.tsx` sang một thư viện quản lý state chuyên dụng như **Zustand** để code dễ bảo trì hơn.

### 2.2. Khả năng xử lý ngữ cảnh của AI (AI Context & Refinement)
*   **Hiện trạng:** Khi người dùng nhắn tin yêu cầu chỉnh sửa dự thảo (`refineSuggestion` trong `AiJobService.ts`), server chỉ gửi bản gợi ý hiện tại (`current`) và tin nhắn mới nhất của người dùng (`message`) lên Gemini API.
*   **Hạn chế:** AI bị **"mất trí nhớ tạm thời"** (blind to conversation history). Nếu người dùng ra lệnh liên tục dạng: *"Sửa ngân sách thành 1000 USD"* sau đó nhắn tiếp *"Giảm đi 10% nữa"*, AI sẽ không hiểu "Giảm đi 10%" là dựa trên số tiền 1000 USD trước đó vì nó không nhận được toàn bộ lịch sử chat.
*   **Đề xuất:** Thay đổi API `/api/v1/ai/job-assistant/:id/refine` để nhận thêm mảng lịch sử chat gần nhất (`history`) từ Frontend và truyền mảng này vào hàm gọi LLM để AI có đầy đủ thông tin ngữ cảnh.

### 2.3. Cơ chế phản hồi tư vấn tĩnh (Static Advisory Mode)
*   **Hiện trạng:** Khi người dùng hỏi các câu hỏi tư vấn (ví dụ: *"nên chọn Expert hay Intermediate?"*), hàm `refineSuggestion` sẽ nhận diện qua regex tĩnh (`advisoryPatterns`) và gọi hàm `getAdvisoryResponse`. Hàm này trả về các chuỗi văn bản được hardcode sẵn.
*   **Hạn chế:** Các phản hồi tư vấn rất đơn điệu, kém linh hoạt và không tận dụng được sức mạnh tri thức của mô hình ngôn ngữ lớn (Gemini).
*   **Đề xuất:** Tận dụng Gemini API để trả lời các câu hỏi tư vấn này bằng cách cung cấp System Prompt định hướng vai trò "chuyên gia tư vấn tuyển dụng" cho AI, thay vì trả về các câu trả lời tĩnh.

### 2.4. Tính an toàn khi phân tích cú pháp JSON từ LLM
*   **Hiện trạng:** Ở `AiJobService.ts`, chương trình sử dụng cấu hình `responseMimeType: "application/json"` của Gemini và thực hiện `JSON.parse(text)` trực tiếp trên kết quả trả về.
*   **Hạn chế:** Mặc dù tỷ lệ lỗi thấp, LLM vẫn có xác suất trả về cấu trúc JSON không đúng schema yêu cầu (ví dụ: thiếu trường bắt buộc, hoặc sai định dạng mảng). Việc này sẽ trực tiếp gây crash API hoặc trả về lỗi 500 cho Client.
*   **Đề xuất:** Sử dụng thư viện **Zod** ở phía Backend để validate dữ liệu đầu ra từ LLM trước khi lưu vào DB hoặc gửi về Frontend. Sử dụng cấu hình `responseSchema` của Gemini SDK để ép kiểu đầu ra từ mức độ API của Google.

### 2.5. Cơ sở dữ liệu & Cơ chế Migration
*   **Hiện trạng:**
    *   Sử dụng thư viện `better-sqlite3` chạy đồng bộ (synchronous). Khi có lượng truy cập đồng thời lớn, các truy vấn đồng bộ sẽ làm nghẽn Event Loop của Node.js.
    *   Cơ chế migration (`migrate.ts`) chỉ đơn thuần đọc file SQL `002-app-tables.sql` và chạy `db.exec(sql)`. Không có bảng lịch sử migration để theo dõi các phiên bản DB đã chạy.
    *   Đường dẫn cơ sở dữ liệu `harness.db` đang chứa các giá trị hardcode tuyệt đối như `"d:/download/chat-demo/harness.db"`. Điều này sẽ gây lỗi lập tức khi chạy trên máy tính khác hoặc deploy lên server.
*   **Đề xuất:**
    1.  Chuyển sang sử dụng thư viện SQLite bất đồng bộ (như `sqlite` hoặc `sqlite3`) hoặc các ORM hiện đại (như Prisma, Drizzle).
    2.  Sử dụng công cụ Migration bài bản (ví dụ: Knex Migrations hoặc Prisma Migrate) để quản lý lịch sử thay đổi database.
    3.  Đọc đường dẫn DB và các thông tin nhạy cảm từ biến môi trường (`process.env.DATABASE_PATH`).

### 2.6. Trải nghiệm người dùng (UX) trên Frontend
*   **Hiện trạng:** Mỗi khi người dùng chỉnh sửa thủ công một trường trên form (ví dụ: sửa tiêu đề), hệ thống sẽ gửi một PATCH API và đồng thời tự động chèn một dòng tin nhắn hệ thống vào khung Chat: `📝 Title updated to "..." (manual edit)`.
*   **Hạn chế:** Nếu người dùng sửa nhanh nhiều trường hoặc gõ phím liên tục, khung chat sẽ bị ngập tràn (flooded) bởi các tin nhắn hệ thống vô nghĩa, làm loãng nội dung trao đổi chính giữa Client và AI.
*   **Đề xuất:** Gom các thông báo chỉnh sửa thủ công này lại (batching) hoặc chỉ hiển thị một badge thông báo nhỏ trên đầu khung chat, thay vì liên tục chèn tin nhắn mới vào lịch sử trò chuyện.

### 2.7. Trùng lặp mã nguồn (Code Duplication)
*   **Hiện trạng:** File định nghĩa kiểu TypeScript (`types.ts`) đang bị nhân bản ở cả Frontend (`src/types.ts`) và Backend (`server/src/types.ts`) với cấu trúc gần như giống hệt nhau.
*   **Hạn chế:** Khi cần cập nhật thêm bớt các thuộc tính của Job Suggestion, nhà phát triển phải sửa thủ công ở cả 2 nơi, rất dễ dẫn đến tình trạng bất đồng bộ kiểu dữ liệu.
*   **Đề xuất:** Tổ chức dự án dưới dạng Monorepo sử dụng npm workspaces hoặc yarn workspaces, đặt các kiểu dữ liệu dùng chung vào một thư mục `@shared/types`.

---

## 3. Kế Hoạch Triển Khai Cải Tiến Đề Xuất

Dưới đây là thứ tự ưu tiên đề xuất để cải tiến mã nguồn dự án từ mức độ quan trọng nhất đến tối ưu hóa:

```mermaid
graph TD
    A[1. Sửa Lỗi Ngữ Cảnh AI & Lịch Sử Chat] --> B[2. Chuyển Lịch Sử Chat Vào SQLite Database]
    B --> C[3. Tách Biệt Độc Lập Types & Cấu Hình Env Path DB]
    C --> D[4. Dùng Zod Validate Kết Quả LLM]
    D --> E[5. Nâng Cấp UX Chat - Hạn Chế System Message]
```

### Chi tiết các bước thực hiện:

1.  **Ưu tiên 1 (Nghiệp vụ AI):**
    *   Cập nhật `AiJobService.ts` nhận mảng `history: ChatMessage[]` từ request body của API refine.
    *   Chuyển đổi hàm tư vấn `getAdvisoryResponse` tĩnh thành động bằng cách gửi câu hỏi trực tiếp cho Gemini API kèm theo thông tin Job Draft hiện tại làm ngữ cảnh (context).
2.  **Ưu tiên 2 (Cơ sở dữ liệu & Lưu trữ):**
    *   Tạo bảng `chat_sessions` và `chat_messages` trong DB. Bổ sung các API quản lý session để Frontend fetch dữ liệu thay vì lạm dụng `localStorage`.
    *   Sửa file `sqlite.ts` để đọc đường dẫn database qua cấu hình `dotenv` linh hoạt.
3.  **Ưu tiên 3 (Dọn dẹp & Tối ưu code):**
    *   Xây dựng cơ chế gom nhóm (debounce) tin nhắn hệ thống trên Frontend khi người dùng sửa form trực tiếp.
    *   Gộp kiểu dữ liệu TypeScript về một nơi quản lý duy nhất.
