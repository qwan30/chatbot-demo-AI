# PHÂN TÍCH ĐỒNG BỘ GIỮA MÃ NGUỒN VÀ TÀI LIỆU ĐẶC TẢ (SPECIFICATION ALIGNMENT REPORT)

Báo cáo này phân tích sự sai lệch (deviations) giữa mã nguồn triển khai thực tế của dự án **AI Job Assistant (Aivora)** và các tài liệu đặc tả:
1.  `API-CONTRACT.md` (Hợp đồng API)
2.  `db-schemas.md` (Thiết kế cơ sở dữ liệu)
3.  `main-flow.md` (Quy trình nghiệp vụ cốt lõi)

---

## 1. Phân Tích Sự Sai Lệch & Khoảng Trống (Gap Analysis)

### 1.1. Về mặt Cơ sở dữ liệu (`db-schemas.md` vs CSDL thực tế)

| Tiêu chí | Đặc tả trong `db-schemas.md` | Triển khai thực tế (`002-app-tables.sql` & SQLite) | Đánh giá & Sai lệch |
| :--- | :--- | :--- | :--- |
| **DBMS** | SQL Server (MS SQL) | SQLite (`better-sqlite3`) | **Thay đổi nền tảng:** Code sử dụng SQLite thay vì SQL Server. Điều này hợp lý cho bản chạy thử (PoC/Demo) nhưng cần đổi lại định dạng câu lệnh nếu lên production. |
| **Số lượng bảng** | **24 bảng** (quản lý đầy đủ Auth, Profile, Category, Skills, Job, Proposal, Project, Milestone, Deliverable, Wallet, Payment, Transaction, Chat, Review, Dispute). | **4 bảng** (`ai_job_suggestions`, `job_posts`, `job_skills`, `job_milestones`). | **Thiếu hụt nghiêm trọng:** Mới chỉ đáp ứng 15% thiết kế DB. Toàn bộ các bảng cốt lõi phục vụ quy trình sau khi tạo Job (đấu thầu, thanh toán, bàn giao, khiếu nại) chưa tồn tại. |
| **Đặt tên** | PascalCase (ví dụ: `JobPosts`, `Users`) | snake_case (ví dụ: `job_posts`, `job_skills`) | Không khớp quy chuẩn đặt tên. |
| **ID Format** | UUID (`UNIQUEIDENTIFIER` / string UUIDv4) | Chuỗi tự sinh có prefix (`SUG-XXXXXX`, `JOB-XXXXXX`) | **Sai lệch lớn:** Vi phạm quy tắc ID format UUID toàn cục trong Spec. Cần cấu trúc lại trường ID để dùng UUIDv4. |
| **Cấu trúc trường** | `AIJobSuggestions` dùng JSON kết thúc bằng `Json` (ví dụ: `SuggestedSkillsJson`). `JobPosts` lưu `OriginalDescription` và `OfficialDescription`. `JobSkills` dùng ID liên kết đến bảng `Skills` hệ thống. | `ai_job_suggestions` lưu tên dạng `suggested_skills`. `job_posts` chỉ lưu `description`. `job_skills` lưu trực tiếp chuỗi tên skill (`skill_name`). | **Sai lệch thiết kế:** Việc code lưu trực tiếp `skill_name` bỏ qua bảng `Skills` làm giảm khả năng thống kê và chuẩn hóa từ khóa kỹ thuật. |

---

### 1.2. Về mặt API Contract (`API-CONTRACT.md` vs API thực tế)

| Endpoint / Quy tắc | Đặc tả trong `API-CONTRACT.md` | Triển khai thực tế | Đánh giá & Sai lệch |
| :--- | :--- | :--- | :--- |
| **Xác thực (Auth)** | Yêu cầu JWT Bearer Token trong header `Authorization`. Hỗ trợ phân quyền `CLIENT`, `EXPERT`, `ADMIN`. | Hoàn toàn chưa triển khai. `clientId` đang gán cứng là `client_123` trong Controller. | **Lỗ hổng bảo mật:** Chưa có cơ chế bảo mật. Mọi API đều public và có thể bị can thiệp. |
| **Định dạng phản hồi** | Bắt buộc bọc trong envelope thành công/thất bại dạng:<br>`{ "success": true, "data": {...}, "message": "OK" }` | Trả về trực tiếp object thô (ví dụ: `suggestion` hoặc `{ jobId }`). | **Sai lệch định dạng:** Không tuân thủ hợp đồng API toàn cục. Frontend sẽ gặp lỗi nếu backend chuyển sang định dạng chuẩn hoặc ngược lại. |
| **`POST /ai/job-assistant`** | Nhận body dạng cấu trúc `{ rawInput, businessDomain, expectedOutcome, budgetMin, budgetMax, timelineDays }`. | Chỉ nhận `{ prompt: string }` thô. | AI Service phải tự bóc tách hoặc giả định thông tin từ prompt thô thay vì nhận cấu trúc rõ ràng. |
| **`POST /ai/job-assistant/{id}/accept`** | Nhận body `{ categoryId, selectedSkillIds }` và trả về Job Object chuẩn. | Không nhận body, chỉ copy bản ghi gợi ý sang bảng job và trả về `{ jobId }` thô. | Thiếu sự kiểm soát danh mục và lọc kỹ năng khi Client chấp nhận bản nháp. |
| **Các API Chat tinh chỉnh** | Không được định nghĩa trong `API-CONTRACT.md`. | Triển khai các API `POST /refine` và `PATCH` để hỗ trợ Chatbot cập nhật form. | **Bất đồng bộ Spec:** Code đã đi trước Spec ở phần tính năng chat tương tác và cập nhật form. |
| **Các API Module khác** | Đầy đủ API cho Proposals, Projects, Payments, Reviews, Disputes... | Hoàn toàn chưa có code. | Thiếu toàn bộ nghiệp vụ giai đoạn sau (giai đoạn thực hiện dự án). |

---

### 1.3. Về mặt Luồng nghiệp vụ (`main-flow.md` vs Code thực tế)

*   **Luồng 1 (Tạo Job & Khớp Expert):**
    *   *Đồng bộ:* Luồng tạo job nháp và chỉnh sửa trên form thông qua AI đã chạy tốt.
    *   *Sai lệch:* Code hoàn toàn thiếu bước **khớp nối (Matching) & Gợi ý Expert phù hợp** (bước 10-11 trong Flow 1). Cơ chế đề xuất expert (`POST /jobs/{jobId}/recommendations/generate`) chưa được lập trình, danh sách Talents trên UI hiện tại chưa có dữ liệu động tương thích.
*   **Luồng 2 (Báo giá & Tạo dự án):**
    *   *Sai lệch:* Chưa có code backend cho đấu thầu. Expert chưa thể gửi Proposal và Client chưa thể chấp nhận Proposal để sinh ra Project tự động trên hệ thống.
*   **Luồng 3 & 4 (Milestone, Escrow, Hoàn thành & Đánh giá):**
    *   *Sai lệch:* Hoàn toàn chưa có tính năng quản lý Milestone, nạp tiền vào Escrow giả lập, nộp sản phẩm bàn giao (Deliverables), giải quyết tranh chấp (Dispute) hay viết đánh giá (Review). Dự án hiện chỉ dừng lại ở việc tạo và xuất bản tin tuyển dụng nháp (Job Draft).

---

## 2. Đề Xuất Cải Tiến Đồng Bộ Toàn Diện

Kết hợp các điểm cần cải thiện cốt lõi đã đề xuất ở file [PROJECT_REFLECTION.md](file:///d:/download/chat-demo/PROJECT_REFLECTION.md) và các sai lệch spec ở trên, dưới đây là kế hoạch hành động cụ thể để đưa dự án tiệm cận chuẩn MVP:

### Bước 1: Chuẩn hóa Định dạng API & Thực thể ID (Khắc phục tức thì)
1.  **Bọc Envelope phản hồi:** Chỉnh sửa tất cả các API Handlers trong [controllers.ts](file:///d:/download/chat-demo/server/src/interface/controllers.ts) để trả về đúng cấu trúc `{ success: true, data: ..., message: "..." }`.
2.  **Đổi định dạng ID:** Cập nhật logic sinh ID của Suggestion và Job Post sang chuỗi UUIDv4 thay vì sử dụng prefix `SUG-` và `JOB-` để khớp với quy định ID Format trong [API-CONTRACT.md](file:///d:/download/chat-demo/docs/doc-spec/API-CONTRACT.md).

### Bước 2: Đồng bộ Hóa Tài liệu Đặc tả (Spec) với Tính năng Chatbot Thực tế
1.  **Cập nhật `API-CONTRACT.md`:** Bổ sung đặc tả chi tiết cho 2 API đang chạy thực tế nhưng thiếu trong Spec:
    *   `POST /ai/job-assistant/{id}/refine` (Chat tinh chỉnh gợi ý)
    *   `PATCH /ai/job-assistant/{id}` (Cập nhật thủ công các trường trên form)
2.  **Cập nhật Luồng Chat lịch sử:** Cập nhật logic `refineSuggestion` của [AiJobService.ts](file:///d:/download/chat-demo/server/src/application/services/AiJobService.ts#L190-L477) để nhận danh sách tin nhắn cũ, khắc phục lỗi mất ngữ cảnh khi người dùng chat nhiều câu liên tiếp.

### Bước 3: Triển khai Hệ thống Người dùng & Xác thực (Authentication)
1.  **Bổ sung Bảng Cơ sở dữ liệu:** Viết migration bổ sung các bảng `Users`, `ClientProfiles`, `ExpertProfiles` theo đặc tả của [db-schemas.md](file:///d:/download/chat-demo/docs/doc-spec/db-schemas.md).
2.  **Viết API Auth:** Triển khai các router và controller cho `/auth/register`, `/auth/login`, và `/auth/me`. Sử dụng thư viện JWT để tạo và xác thực token Bearer thay vì giả lập cứng `clientId`.

### Bước 4: Hoàn thiện Tính năng Đề xuất Expert (Matching)
1.  **Tạo bảng Skills và ExpertSkills:** Hỗ trợ chuẩn hóa dữ liệu kỹ năng của cả Client tuyển dụng và Expert ứng tuyển.
2.  **Xây dựng Thuật toán Matching:** Triển khai API `POST /jobs/{jobId}/recommendations/generate` tính toán điểm phù hợp (Match Score) dựa trên sự tương đồng về Skills, Budget và Availability, sau đó hiển thị động danh sách này lên Frontend cho Client lựa chọn.

### Bước 5: Phát triển Quy trình Giai đoạn sau (Proposal -> Project -> Escrow -> Review)
1.  **Nghiệp vụ Proposal:** Cho phép Expert gửi báo giá và chia chặng thanh toán (ProposalMilestones).
2.  **Nghiệp vụ Project & Escrow:** Khi Client chấp nhận proposal, tự động tạo Project và thiết lập hệ thống ví ảo (Wallets) để Client có thể nạp tiền (simulated escrow) và giải ngân cho Expert sau khi duyệt Deliverables.
