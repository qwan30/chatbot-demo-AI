## 11.5 UI Screens — ASCII Specification V4

### 11.5.0 V4 Design Direction

V4 chuyển UI từ dạng “hiển thị tất cả field cùng lúc” sang **progressive disclosure**:

```text
Default view = simple review summary
Details = expandable on demand
DB fields = still complete, but not all visible at once
Primary action = Accept Draft
Publish action = disabled until job draft is created
```

Mục tiêu của V4 là giảm rối mắt cho Client nhưng vẫn đảm bảo đầy đủ field để backend lưu vào `AIJobSuggestions`, sau đó map sang `JobPosts` và `JobSkills` khi Client bấm `Accept Draft`.

### 11.5.0.1 Main Layout Principle

```text
┌──────────────────────────────────────────────────────────────────────────────┐
│ Top Navigation                                                               │
└──────────────────────────────────────────────────────────────────────────────┘
┌───────────────────┬──────────────────────────────┬──────────────────────────┐
│ Sidebar           │ AI Chat                      │ Job Draft Preview        │
│                   │                              │                          │
│ Navigation        │ Conversation + refine input  │ Summary-first preview    │
│                   │                              │ Expandable details       │
└───────────────────┴──────────────────────────────┴──────────────────────────┘
```

### 11.5.0.2 Right Panel Display Strategy

Right panel chỉ hiển thị 4 nhóm chính ở trạng thái mặc định:

```text
1. Job Summary
2. Scope & Delivery
3. AI Review Notes
4. Suggested Milestones
```

Các field chi tiết như `OriginalDescription`, full milestone details, full `ClarifyingQuestionsJson`, full `RiskWarningsJson`, metadata, `SuggestionId`, `CreatedAt`, `AIModel` sẽ được đưa vào accordion, drawer hoặc popover.

---

### 11.5.1 Screen 1 — Empty State

#### Purpose

Màn hình ban đầu khi Client chưa nhập requirement. Mục tiêu là giúp Client hiểu AI có thể tạo job draft từ một ý tưởng ngắn, đồng thời giữ right panel nhẹ và không gây áp lực thông tin.

```text
┌──────────────────────────────────────────────────────────────────────────────┐
│ AITasker AI Assistant                                      Nguyễn Anh Client │
│ Dashboard   My Jobs   Messages   Talents   Payments          [+ Post a Job] │
└──────────────────────────────────────────────────────────────────────────────┘

┌───────────────────┬──────────────────────────────┬──────────────────────────┐
│ Sidebar           │ AI Job Assistant             │ Job Draft Preview        │
│                   │                              │                          │
│ ▸ Overview        │ ✨ Start with an idea         │ No draft yet             │
│ ▸ AI Assistant    │                              │                          │
│ ▸ My Projects     │ Tell AI what you want to     │ Start a conversation     │
│ ▸ Proposals       │ build.                       │ and AI will generate     │
│                   │                              │ a structured job draft.  │
│                   │ Example:                     │                          │
│                   │ “Tôi muốn làm chatbot AI     │ What AI will prepare:    │
│                   │  cho shop mỹ phẩm.”          │ • Job summary            │
│                   │                              │ • Scope & delivery       │
│                   │ ┌────────────────────────┐   │ • Review notes           │
│                   │ │ Nhập yêu cầu của bạn...│   │ • Suggested milestones   │
│                   │ └────────────────────────┘   │                          │
│                   │ [Send]                       │                          │
└───────────────────┴──────────────────────────────┴──────────────────────────┘
```

#### UI Requirements

1. Chat panel hiển thị empty state rõ ràng.
2. Right panel không hiển thị nhiều card trống.
3. Chỉ giải thích 4 nhóm thông tin AI sẽ tạo.
4. Input luôn sẵn sàng để Client bắt đầu.
5. `Accept Draft` và `Publish Job` chưa hiển thị hoặc disabled.
6. Không hiển thị metadata như `suggestionId`, `aiModel`, `createdAt` ở empty state.

#### shadcn/ui Components

```text
Card
Button
Textarea
Badge
Separator
ScrollArea
```

#### Motion Requirements

```text
Page container:
- Initial: opacity 0, y 8
- Animate: opacity 1, y 0
- Duration: 0.25s

Empty icon:
- Subtle floating only
- Disable if reduced motion is enabled

Example prompt:
- Fade in after page load
- Delay: 0.15s
```

---

### 11.5.2 Screen 2 — Generating Draft

#### Purpose

Màn hình khi Client đã gửi requirement và AI đang phân tích. V4 giữ preview ở dạng skeleton 4 nhóm chính thay vì nhiều skeleton card nhỏ.

```text
┌──────────────────────────────┬───────────────────────────────────────────────┐
│ AI Chat                      │ Job Draft Preview                             │
├──────────────────────────────┼───────────────────────────────────────────────┤
│ You                          │ Generating draft...                          │
│ ┌──────────────────────────┐ │                                               │
│ │ Tôi muốn làm chatbot AI  │ │ ┌───────────────────────────────────────────┐ │
│ │ cho shop mỹ phẩm.        │ │ │ ▒ Job Summary                             │ │
│ └──────────────────────────┘ │ └───────────────────────────────────────────┘ │
│                              │ ┌───────────────────────────────────────────┐ │
│ AI Assistant                 │ │ ▒ Scope & Delivery                         │ │
│ ┌──────────────────────────┐ │ └───────────────────────────────────────────┘ │
│ │ ● ● ● Thinking...        │ │ ┌───────────────────────────────────────────┐ │
│ └──────────────────────────┘ │ │ ▒ AI Review Notes                          │ │
│                              │ └───────────────────────────────────────────┘ │
│                              │ ┌───────────────────────────────────────────┐ │
│                              │ │ ▒ Suggested Milestones                     │ │
│                              │ └───────────────────────────────────────────┘ │
└──────────────────────────────┴───────────────────────────────────────────────┘
```

#### UI Requirements

1. User message được append vào chat ngay lập tức.
2. AI thinking bubble hiển thị trong khi request pending.
3. Preview panel hiển thị skeleton theo 4 nhóm chính:
   - Job Summary
   - Scope & Delivery
   - AI Review Notes
   - Suggested Milestones
4. Input có thể disabled trong request đầu tiên để tránh spam.
5. Nếu request lỗi, thinking bubble đổi thành error bubble.

#### shadcn/ui Components

```text
Skeleton
Card
ScrollArea
Textarea
Button
Alert
```

#### Motion Requirements

```text
User bubble:
- Initial: opacity 0, x 24
- Animate: opacity 1, x 0
- Duration: 0.2s

AI thinking bubble:
- Initial: opacity 0, x -24
- Animate: opacity 1, x 0
- Duration: 0.2s

Preview skeleton:
- Pulse only
- Avoid aggressive shimmer
```

---

### 11.5.3 Screen 3 — Draft Generated V4

#### Purpose

Màn hình sau khi AI tạo thành công structured job draft. V4 chỉ hiển thị summary cần thiết để Client review nhanh; chi tiết được đưa vào accordion/drawer.

```text
┌──────────────────────────────┬───────────────────────────────────────────────┐
│ AI Chat                      │ Job Draft Preview      [AI Generated] [Draft] │
├──────────────────────────────┼───────────────────────────────────────────────┤
│ You                          │ Source: AI Suggestion • Tạo lúc 10:22 AM      │
│ ┌──────────────────────────┐ │                                               │
│ │ Tôi muốn làm chatbot AI  │ │ ┌───────────────────────────────────────────┐ │
│ │ cho shop mỹ phẩm.        │ │ │ 1  Job Summary                         ˄ │ │
│ └──────────────────────────┘ │ │                                           │ │
│                              │ │ AI Chatbot cho shop mỹ phẩm              │ │
│ AI Assistant                 │ │ Mô tả chính thức:                        │ │
│ ┌──────────────────────────┐ │ │ Phát triển chatbot AI cho shop mỹ phẩm, │ │
│ │ Em đã tạo bản job draft  │ │ │ tư vấn sản phẩm, trả lời FAQ và hỗ trợ │ │
│ │ dựa trên yêu cầu của bạn.│ │ │ khách hàng 24/7.                        │ │
│ │ Bạn có thể chỉnh sửa     │ │ │                                           │ │
│ │ bằng cách chat với mình. │ │ │ Lĩnh vực: E-commerce / Retail           │ │
│ └──────────────────────────┘ │ │ Kết quả mong đợi: Chatbot hoạt động ổn │ │
│                              │ │ định, hỗ trợ khách hàng hiệu quả.       │ │
│                              │ │ [View original input ˅]                  │ │
│                              │ └───────────────────────────────────────────┘ │
│                              │                                               │
│                              │ ┌───────────────────────────────────────────┐ │
│                              │ │ 2  Scope & Delivery                    ˅ │ │
│                              │ │ Budget: $500 - $800 USD                  │ │
│                              │ │ Timeline: 14 ngày                        │ │
│                              │ │ Experience: Intermediate                 │ │
│                              │ │ Skills: [AI Chatbot] [OpenAI API] [RAG] │ │
│                              │ │         [React / Next.js]                │ │
│                              │ └───────────────────────────────────────────┘ │
│                              │                                               │
│ Quick suggestions            │ ┌───────────────────────────────────────────┐ │
│ [Giảm budget] [Thêm ngôn ngữ]│ │ 3  AI Review Notes                    ˅ │ │
│ [Đổi timeline]               │ │ 3 questions need clarification          │ │
│                              │ │ 2 risk warnings                         │ │
│ ┌──────────────────────────┐ │ │                                      [View details] │
│ │ Nhập yêu cầu của bạn...  │ │ └───────────────────────────────────────────┘ │
│ └──────────────────────────┘ │                                               │
│                              │ ┌───────────────────────────────────────────┐ │
│                              │ │ 4  Suggested Milestones                ˅ │ │
│                              │ │ 4 milestones • total 100%               │ │
│                              │ │ [1 Khảo sát] [2 Phát triển MVP]         │ │
│                              │ │ [3 Kiểm thử] [4 Bàn giao]               │ │
│                              │ │                              [Expand milestones] │
│                              │ └───────────────────────────────────────────┘ │
│                              │                                               │
│                              │ [Save Draft] [Accept Draft] [Publish Job disabled] │
│                              │                                               │
│                              │ AI Draft ─── Review ─── Accept ─── Publish  │
└──────────────────────────────┴───────────────────────────────────────────────┘
```

#### UI Requirements

1. Preview chỉ hiển thị 4 nhóm chính ở default view.
2. `Job Summary` mở sẵn vì đây là phần quan trọng nhất.
3. `Scope & Delivery`, `AI Review Notes`, `Suggested Milestones` hiển thị dạng compact card hoặc accordion collapsed/partially expanded.
4. `OriginalDescription` ẩn trong `View original input`.
5. `ClarifyingQuestionsJson` chỉ hiển thị count ở default view.
6. `RiskWarningsJson` chỉ hiển thị count ở default view.
7. `SuggestedMilestonesJson` chỉ hiển thị summary ở default view.
8. `Publish Job` disabled cho đến khi có `jobId` sau khi Accept Draft.
9. Right panel không hiển thị toàn bộ DB field cùng lúc.
10. Metadata chỉ hiển thị ngắn: `Source`, `CreatedAt`; `AIModel` ẩn khỏi user view.

#### Default Visible Fields

| UI Area | Visible fields |
|---|---|
| Job Summary | `suggestedTitle`, `suggestedDescription`, `businessDomain`, `expectedOutcome` |
| Scope & Delivery | `budgetMin`, `budgetMax`, `currency`, `timelineDays`, `experienceLevel`, `suggestedSkills` |
| AI Review Notes | count of `clarifyingQuestions`, count of `riskWarnings` |
| Suggested Milestones | count of milestones, total percent/amount summary, milestone titles |

#### Hidden / Expandable Fields

| Field | Display pattern |
|---|---|
| `rawInput` / `OriginalDescription` | `View original input` accordion |
| Full `suggestedMilestones` | `Expand milestones` accordion/drawer |
| Full `clarifyingQuestions` | `View details` drawer |
| Full `riskWarnings` | `View details` drawer |
| `id`, `clientId`, `jobId`, `aiModel` | hidden or debug-only |
| `createdAt`, `status` | small metadata / badge |

#### shadcn/ui Components

```text
Card
Badge
Button
Accordion
Sheet
Tooltip
Separator
ScrollArea
Alert
Collapsible
```

#### Motion Requirements

```text
Preview sections:
- Use accordion expand/collapse animation
- Avoid rendering all detail cards by default

Primary cards:
- Initial: opacity 0, y 8
- Animate: opacity 1, y 0
- Stagger children: 0.04s

Detail drawer:
- Slide in from right
- Use Sheet transition

Accept Draft button:
- Hover: scale 1.02
- Tap: scale 0.98

Publish button disabled:
- No hover/tap animation
```

---

### 11.5.4 Screen 4 — Refine Draft by Chat V4

#### Purpose

Client chỉnh sửa draft bằng chat. AI cập nhật summary, đồng thời chỉ highlight những nhóm bị ảnh hưởng để tránh gây nhiễu.

```text
┌──────────────────────────────┬───────────────────────────────────────────────┐
│ AI Chat                      │ Job Draft Preview              [Updated]      │
├──────────────────────────────┼───────────────────────────────────────────────┤
│ You                          │ ┌───────────────────────────────────────────┐ │
│ ┌──────────────────────────┐ │ │ 1 Job Summary                           │ │
│ │ Budget tối đa 800 USD,   │ │ │ AI Chatbot cho shop mỹ phẩm             │ │
│ │ làm MVP trước.           │ │ │ Mô tả đã được thu gọn theo MVP.         │ │
│ └──────────────────────────┘ │ └───────────────────────────────────────────┘ │
│                              │                                               │
│ AI Assistant                 │ ┌───────────────────────────────────────────┐ │
│ ┌──────────────────────────┐ │ │ 2 Scope & Delivery        Updated        │ │
│ │ Đã cập nhật budget và    │ │ │ Budget: $500 - $800 USD                  │ │
│ │ scope thành MVP.         │ │ │ Timeline: 14 ngày                        │ │
│ │ Publish vẫn cần bạn      │ │ │ Skills giữ nguyên                        │ │
│ │ xác nhận sau khi accept. │ │ └───────────────────────────────────────────┘ │
│ └──────────────────────────┘ │                                               │
│                              │ ┌───────────────────────────────────────────┐ │
│                              │ │ 3 AI Review Notes         Updated        │ │
│                              │ │ 3 questions need clarification           │ │
│                              │ │ 2 risk warnings                          │ │
│                              │ └───────────────────────────────────────────┘ │
└──────────────────────────────┴───────────────────────────────────────────────┘
```

#### UI Requirements

1. Message refine của Client được append vào chat.
2. AI response tóm tắt những nhóm đã thay đổi, không cần liệt kê toàn bộ field.
3. Preview cập nhật toàn bộ underlying data.
4. UI chỉ highlight section bị thay đổi:
   - `Job Summary`
   - `Scope & Delivery`
   - `AI Review Notes`
   - `Suggested Milestones`
5. Không mở toàn bộ accordion sau khi refine.
6. Nếu user refine budget/timeline/scope, `Scope & Delivery` và `AI Review Notes` được highlight.

#### Motion Requirements

```text
Changed section highlight:
- Highlight section container only
- Duration: 1.2s
- Do not flash individual text fields

Updated badge:
- Initial: opacity 0, scale 0.9
- Animate: opacity 1, scale 1
- Duration: 0.2s

Preview layout:
- Use motion layout for changed section
```

---

### 11.5.5 Screen 5 — AI Review Notes Detail Drawer

#### Purpose

User muốn xem chi tiết câu hỏi cần làm rõ và rủi ro. V4 đưa chi tiết vào drawer thay vì hiển thị toàn bộ trên right panel.

```text
┌──────────────────────────────┬───────────────────────────────────────────────┐
│ Job Draft Preview            │ AI Review Details                             │
├──────────────────────────────┼───────────────────────────────────────────────┤
│ 3 AI Review Notes            │ Questions need clarification                  │
│ 3 questions                  │ 1. Shop có website hoặc nền tảng hiện tại?    │
│ 2 risk warnings              │ 2. Chatbot cần hỗ trợ ngôn ngữ nào?           │
│ [View details]               │ 3. Có tích hợp CRM hoặc công cụ khác không?   │
│                              │                                               │
│                              │ Risk warnings                                 │
│                              │ 1. Budget phù hợp MVP, hạn chế mở rộng.       │
│                              │ 2. Timeline có thể thay đổi nếu scope phát sinh. │
│                              │                                               │
│                              │ [Ask AI to clarify] [Close]                   │
└──────────────────────────────┴───────────────────────────────────────────────┘
```

#### UI Requirements

1. Drawer mở khi user click `View details` ở `AI Review Notes`.
2. Drawer hiển thị full `ClarifyingQuestionsJson` và `RiskWarningsJson`.
3. Có action `Ask AI to clarify` để đưa câu hỏi vào chat input.
4. Drawer không thay đổi dữ liệu nếu user chỉ xem.
5. Nếu user gửi clarification qua chat, flow quay về `REFINING`.

#### shadcn/ui Components

```text
Sheet
Alert
Button
Separator
Badge
ScrollArea
```

---

### 11.5.6 Screen 6 — Milestones Expanded

#### Purpose

User muốn xem hoặc chỉnh chi tiết milestones. V4 chỉ mở milestones khi user chủ động expand.

```text
┌──────────────────────────────────────────────────────────────────────────────┐
│ Suggested Milestones                                      [Collapse]         │
├──────────────────────────────────────────────────────────────────────────────┤
│ 1. Khảo sát & lên kế hoạch                       20%       2 ngày            │
│    Description: Làm rõ yêu cầu, dữ liệu, phạm vi MVP.                        │
│    Acceptance: Scope và luồng hội thoại được xác nhận.                       │
│                                                                              │
│ 2. Phát triển MVP Chatbot                         50%       8 ngày            │
│    Description: Xây chatbot MVP trả lời FAQ và tư vấn cơ bản.                │
│    Acceptance: Client test được chatbot qua demo URL.                        │
│                                                                              │
│ 3. Kiểm thử & tối ưu                              20%       3 ngày            │
│ 4. Bàn giao & hướng dẫn                           10%       1 ngày            │
│                                                                              │
│ [Ask AI to adjust milestones]                                             │
└──────────────────────────────────────────────────────────────────────────────┘
```

#### UI Requirements

1. Default view chỉ hiển thị milestone summary.
2. Expanded view hiển thị:
   - title
   - description
   - amount hoặc percent
   - dueDays
   - acceptanceCriteria
   - orderIndex
3. Có action `Ask AI to adjust milestones` để đưa prompt refine vào chat.
4. Không auto-create `Milestones` ở phase này; đây vẫn là `SuggestedMilestonesJson` trong AI suggestion.

#### shadcn/ui Components

```text
Accordion
Card
Button
Badge
Separator
```

---

### 11.5.7 Screen 7 — Accept Draft Success V4

#### Purpose

Client bấm Accept Draft, backend tạo `JobPosts` với status `DRAFT`. Lúc này `Publish Job` mới enabled.

```text
┌──────────────────────────────┬───────────────────────────────────────────────┐
│ AI Chat                      │ Job Draft Preview             [Draft Created] │
├──────────────────────────────┼───────────────────────────────────────────────┤
│ AI Assistant                 │ ┌───────────────────────────────────────────┐ │
│ ┌──────────────────────────┐ │ │ Job draft created successfully            │ │
│ │ Job draft đã được tạo.   │ │ │ Status: DRAFT                            │ │
│ │ Bạn có thể publish khi   │ │ │ Job ID: #JOB-xxxx                        │ │
│ │ đã sẵn sàng.             │ │ └───────────────────────────────────────────┘ │
│ └──────────────────────────┘ │                                               │
│                              │ [Save Draft disabled] [Accepted] [Publish Job]│
│                              │                                               │
│                              │ AI Draft ─── Review ─── Accept ─── Publish   │
│                              │                         current step          │
└──────────────────────────────┴───────────────────────────────────────────────┘
```

#### UI Requirements

1. Sau khi accept thành công, frontend nhận `jobId`.
2. Badge chuyển từ `AI Generated` sang `Draft Created`.
3. `Accept Draft` disabled hoặc đổi thành `Accepted`.
4. `Publish Job` enabled.
5. Chat hiển thị AI confirmation message.
6. Không tự động publish.
7. Stepper chuyển current step sang `Accept`.

#### Motion Requirements

```text
Success state:
- Check icon scale animation
- Success card fades in
- Publish button becomes enabled with subtle highlight
```

---

### 11.5.8 Screen 8 — Publish Success V4

#### Purpose

Client bấm Publish Job, backend chuyển `JobPosts.Status` từ `DRAFT` sang `OPEN`.

```text
┌──────────────────────────────┬───────────────────────────────────────────────┐
│ AI Chat                      │ Published Job                                  │
├──────────────────────────────┼───────────────────────────────────────────────┤
│ AI Assistant                 │ ┌───────────────────────────────────────────┐ │
│ ┌──────────────────────────┐ │ │ Job published successfully                │ │
│ │ Job đã được publish.     │ │ │ Status: OPEN                             │ │
│ │ Expert có thể nhìn thấy  │ │ │ PublishedAt: current timestamp           │ │
│ │ job này.                 │ │ └───────────────────────────────────────────┘ │
│ └──────────────────────────┘ │                                               │
│                              │ Next steps                                    │
│                              │ • View job detail                            │
│                              │ • Wait for proposals                         │
│                              │ • Edit job if still allowed                  │
│                              │                                               │
│                              │ [View Job Detail] [Go to My Jobs]            │
│                              │                                               │
│                              │ AI Draft ─── Review ─── Accept ─── Publish   │
│                              │                                      complete  │
└──────────────────────────────┴───────────────────────────────────────────────┘
```

#### UI Requirements

1. Status hiển thị `OPEN`.
2. Publish button disabled hoặc chuyển thành `Published`.
3. Hiển thị CTA tiếp theo:
   - View Job Detail
   - Go to My Jobs
4. Không gọi AI matching trong phase này.
5. Stepper chuyển sang `Publish complete`.

#### Motion Requirements

```text
Publish success:
- Success card fades in
- CTA buttons slide up with stagger
- Confetti optional, subtle only
```

---

## 11.6 UI State Machine V4

### 11.6.1 Main States

```text
EMPTY
GENERATING
GENERATED
REFINING
DETAIL_VIEWING
ACCEPTING
DRAFT_CREATED
PUBLISHING
PUBLISHED
ERROR
```

### 11.6.2 State Transitions

```text
EMPTY
  └── user sends first message
      → GENERATING

GENERATING
  ├── AI success
  │   → GENERATED
  └── AI error
      → ERROR

GENERATED
  ├── user sends refine message
  │   → REFINING
  ├── user opens details drawer / accordion
  │   → DETAIL_VIEWING
  ├── user clicks Accept Draft
  │   → ACCEPTING
  └── user edits input
      → GENERATED

DETAIL_VIEWING
  ├── user closes drawer / accordion
  │   → GENERATED
  └── user asks AI to clarify / adjust
      → REFINING

REFINING
  ├── AI refine success
  │   → GENERATED
  └── AI refine error
      → ERROR

ACCEPTING
  ├── accept success
  │   → DRAFT_CREATED
  └── accept error
      → ERROR

DRAFT_CREATED
  └── user clicks Publish Job
      → PUBLISHING

PUBLISHING
  ├── publish success
  │   → PUBLISHED
  └── publish error
      → ERROR

ERROR
  ├── retry previous action
  │   → previous loading state
  └── user edits input
      → GENERATED or EMPTY
```

### 11.6.3 Stepper Mapping

| Stepper item | UI state |
|---|---|
| AI Draft | `GENERATED`, `REFINING` |
| Review | `GENERATED`, `DETAIL_VIEWING` |
| Accept | `ACCEPTING`, `DRAFT_CREATED` |
| Publish | `PUBLISHING`, `PUBLISHED` |

---

## 11.7 Frontend Data Shape V4

### 11.7.1 Chat Message State

```ts
type ChatMessage = {
  id: string;
  role: "user" | "assistant" | "system";
  content: string;
  createdAt: string;
  status?: "sending" | "sent" | "failed";
};
```

### 11.7.2 AI Suggestion View Model

```ts
type AiJobSuggestionViewModel = {
  id: string;
  jobId: string | null;
  clientId: string;
  rawInput: string;

  suggestedTitle: string;
  suggestedDescription: string;

  businessDomain?: string | null;
  expectedOutcome?: string | null;
  categoryId?: string | null;
  categoryName?: string | null;

  budgetType: "FIXED" | "HOURLY";
  suggestedBudgetMin: number | null;
  suggestedBudgetMax: number | null;
  currency: string;

  suggestedTimelineDays: number | null;
  deadline?: string | null;
  experienceLevel?: string | null;

  suggestedSkills: string[];

  suggestedMilestones: {
    title: string;
    description?: string | null;
    amount?: number | null;
    dueDays?: number | null;
    acceptanceCriteria?: string | null;
    orderIndex: number;
  }[];

  clarifyingQuestions: string[];
  riskWarnings: string[];

  aiModel?: string | null;
  status: "GENERATED" | "ACCEPTED" | "REJECTED" | "FAILED";
  createdAt: string;
};
```

### 11.7.3 Page State

```ts
type AiJobAssistantPageState =
  | "EMPTY"
  | "GENERATING"
  | "GENERATED"
  | "REFINING"
  | "DETAIL_VIEWING"
  | "ACCEPTING"
  | "DRAFT_CREATED"
  | "PUBLISHING"
  | "PUBLISHED"
  | "ERROR";
```

### 11.7.4 Progressive Disclosure UI State

```ts
type PreviewSectionKey =
  | "jobSummary"
  | "scopeDelivery"
  | "aiReviewNotes"
  | "suggestedMilestones";

type AiJobAssistantUiState = {
  expandedSections: PreviewSectionKey[];
  activeDrawer: null | "originalInput" | "aiReviewNotes" | "milestones";
  changedSections: PreviewSectionKey[];
  currentStep: "AI_DRAFT" | "REVIEW" | "ACCEPT" | "PUBLISH";
};
```

---

## 11.8 shadcn/ui Component Mapping V4

### 11.8.1 Layout Components

| UI Area | shadcn/ui Components |
|---|---|
| Page shell | `Card`, `Separator` |
| Sidebar | `Button`, `Badge` |
| Chat panel | `Card`, `ScrollArea`, `Textarea`, `Button` |
| Chat bubbles | `Card`, `Avatar`, `Badge` |
| Preview header | `Badge`, `Button`, `DropdownMenu` |
| Summary sections | `Card`, `Collapsible`, `Accordion` |
| Detail panels | `Sheet`, `ScrollArea`, `Separator` |
| Loading state | `Skeleton` |
| Error state | `Alert` |
| Action bar | `Button`, `Tooltip` |
| Skill tags | `Badge` |
| Stepper | custom component using `Button`, `Badge`, `Separator` |

### 11.8.2 Suggested Component Structure V4

```text
AiJobAssistantPage
├── AppShell
│   ├── TopNav
│   ├── Sidebar
│   └── MainContent
│       ├── AiChatPanel
│       │   ├── ChatHeader
│       │   ├── ChatMessageList
│       │   ├── QuickActionChips
│       │   └── ChatInput
│       └── JobDraftPreviewPanel
│           ├── DraftHeader
│           ├── DraftMetaBar
│           ├── PreviewSectionList
│           │   ├── JobSummarySection
│           │   ├── ScopeDeliverySection
│           │   ├── AiReviewNotesSection
│           │   └── SuggestedMilestonesSection
│           ├── DraftActionBar
│           ├── DraftProgressStepper
│           └── DetailDrawer
│               ├── OriginalInputDetail
│               ├── AiReviewNotesDetail
│               └── MilestonesDetail
```

---

## 11.9 Motion Design Specification V4

### 11.9.1 Motion Library

Use:

```text
motion
```

Recommended imports:

```ts
import { motion, AnimatePresence, useReducedMotion } from "motion/react";
```

### 11.9.2 Global Motion Principles

1. Animation phải nhẹ, nhanh, không gây mất tập trung.
2. Motion dùng để làm rõ state transition.
3. Không dùng animation quá dài cho nghiệp vụ chính.
4. Loading state phải rõ ràng.
5. Section vừa được AI cập nhật nên có highlight ngắn.
6. Không animate quá nhiều field nhỏ trong right panel.
7. Ưu tiên section-level animation thay vì field-level animation.

### 11.9.3 Standard Transitions

```ts
const defaultTransition = {
  duration: 0.22,
  ease: "easeOut"
};

const springTransition = {
  type: "spring",
  stiffness: 260,
  damping: 24
};
```

### 11.9.4 Chat Bubble Animation

```ts
const userBubbleVariants = {
  initial: { opacity: 0, x: 24, scale: 0.98 },
  animate: { opacity: 1, x: 0, scale: 1 },
  exit: { opacity: 0, x: 12, scale: 0.98 }
};

const assistantBubbleVariants = {
  initial: { opacity: 0, x: -24, scale: 0.98 },
  animate: { opacity: 1, x: 0, scale: 1 },
  exit: { opacity: 0, x: -12, scale: 0.98 }
};
```

### 11.9.5 Preview Section Animation

```ts
const previewContainerVariants = {
  initial: {},
  animate: {
    transition: {
      staggerChildren: 0.04
    }
  }
};

const previewSectionVariants = {
  initial: { opacity: 0, y: 8 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: 8 }
};
```

### 11.9.6 Accordion / Drawer Animation

```text
Accordion:
- Height auto animation
- Opacity 0 → 1
- Duration: 0.18s

Drawer:
- Use Sheet default slide transition
- Avoid nested heavy animations inside drawer
```

### 11.9.7 Changed Section Highlight

When AI updates a draft after refine:

```text
- Highlight changed section container only.
- Do not highlight every text field.
- Highlight duration: 1.2s.
- Use soft background tint.
```

Example:

```ts
const changedSectionAnimation = {
  initial: { backgroundColor: "rgba(59, 130, 246, 0.10)" },
  animate: { backgroundColor: "rgba(255, 255, 255, 0)" },
  transition: { duration: 1.2 }
};
```

### 11.9.8 Button Interaction

```text
Hover:
- scale: 1.02

Tap:
- scale: 0.98

Disabled:
- no scale animation
```

### 11.9.9 Success Animation

For Accept Draft and Publish Job success:

```ts
const successIconVariants = {
  initial: { opacity: 0, scale: 0.6 },
  animate: { opacity: 1, scale: 1 }
};
```

Behavior:

```text
- Show check icon.
- Show success card.
- Enable next CTA.
- Move stepper to next step.
```

---

## 11.10 UI Flow Events V4

### 11.10.1 Event: Send First Requirement

```text
User action:
- Type requirement
- Click Send or press Enter

Frontend:
- Append user message
- Set state = GENERATING
- Show 4-section preview skeleton
- Call POST /api/v1/ai/job-assistant

Backend:
- Generate AI suggestion
- Save AIJobSuggestions
- Return structured suggestion

Frontend:
- Append AI summary message
- Render 4-section preview
- Open Job Summary section by default
- Set state = GENERATED
- Set current step = REVIEW
```

### 11.10.2 Event: Refine Draft

```text
User action:
- Type refinement message
- Click Send

Frontend:
- Append user message
- Set state = REFINING
- Call POST /api/v1/ai/job-assistant/{suggestionId}/refine

Backend:
- Load current suggestion
- Call AI with current suggestion + user message
- Validate updated output
- Update suggestion
- Return updated suggestion

Frontend:
- Append AI summary message
- Update preview data
- Highlight changed sections only
- Keep current expanded/collapsed layout
- Set state = GENERATED
```

### 11.10.3 Event: View Details

```text
User action:
- Click View original input / View details / Expand milestones

Frontend:
- Set state = DETAIL_VIEWING
- Open accordion or drawer
- Do not call backend unless user asks AI to clarify or adjust
```

### 11.10.4 Event: Accept Draft

```text
User action:
- Click Accept Draft

Frontend:
- Set state = ACCEPTING
- Call POST /api/v1/ai/job-assistant/{suggestionId}/accept

Backend:
- Validate ownership
- Create JobPosts with status DRAFT
- Create JobSkills
- Update AIJobSuggestions.Status = ACCEPTED
- Return job

Frontend:
- Save jobId
- Show success message
- Disable Accept Draft
- Enable Publish Job
- Set state = DRAFT_CREATED
- Set current step = ACCEPT
```

### 11.10.5 Event: Publish Job

```text
User action:
- Click Publish Job

Frontend:
- Set state = PUBLISHING
- Call POST /api/v1/jobs/{jobId}/publish

Backend:
- Validate ownership
- Validate job status DRAFT
- Validate required fields
- Update status OPEN
- Set PublishedAt

Frontend:
- Show published success state
- Set state = PUBLISHED
- Set current step = PUBLISH
```

---

## 11.11 Frontend Error States V4

### 11.11.1 AI Provider Error

```text
Display:
"AI failed to generate the draft. Please try again."

Actions:
- Retry
- Edit message
```

### 11.11.2 Invalid AI Output

```text
Display:
"AI response is incomplete. Please retry or provide more details."

Actions:
- Retry generation
- Continue editing prompt
```

### 11.11.3 Accept Draft Error

```text
Display:
"Could not create job draft. Please check required fields."

Actions:
- Review missing fields
- Retry Accept Draft
```

### 11.11.4 Publish Error

```text
Display:
"Could not publish job. Some required fields are missing."

Actions:
- Go back to preview
- Highlight missing sections
```

---

## 11.12 UI Acceptance Criteria V4

```text
1. Empty state explains what AI Requirement Assistant does.
2. Client can type requirement in chat input.
3. User message appears immediately after sending.
4. AI thinking state appears while backend is processing.
5. Preview panel shows 4-section skeleton while generating.
6. Generated draft renders only 4 main preview sections by default.
7. Full DB/API details remain available through accordion/drawer.
8. Client can refine draft by sending another chat message.
9. Changed preview sections are visually highlighted after refine.
10. Accept Draft button is disabled until valid suggestion exists.
11. Publish Job button is disabled until job draft exists.
12. Accept Draft success shows job status DRAFT.
13. Publish success shows job status OPEN.
14. Loading, error, empty, success, drawer and expanded states are handled.
15. Motion animations are subtle and do not block user actions.
16. UI works with shadcn/ui components and motion animations.
17. Right panel does not display all DB fields at once.
18. AI does not auto-publish job.
```

---

## 16.4 Additional Frontend Backlog — UI & Motion V4

1. Build empty state screen for AI Job Assistant.
2. Build generating state with chat thinking bubble.
3. Build 4-section preview skeleton loading state.
4. Build simplified generated draft preview:
   - Job Summary
   - Scope & Delivery
   - AI Review Notes
   - Suggested Milestones
5. Build accordion/drawer for hidden details.
6. Build original input detail view.
7. Build AI review notes detail drawer.
8. Build milestones expanded view.
9. Build refine interaction and changed-section highlight.
10. Build accept draft success state.
11. Build publish success state.
12. Implement frontend page state machine.
13. Implement progressive disclosure UI state.
14. Implement chat message animation.
15. Implement preview section entrance animation.
16. Implement typing dots animation.
17. Implement button hover/tap animation.
18. Implement success check animation.
19. Implement error states for AI generation, refine, accept and publish.
20. Implement disabled states for Accept Draft and Publish Job.
21. Ensure all UI components use shadcn/ui.
22. Ensure all motion behavior uses motion.
23. Ensure UI remains usable without animation if reduced motion is enabled.

---

## 16.5 Suggested Implementation Order V4

```text
1. Build static V4 page layout
2. Build empty state
3. Build chat input and local message state
4. Build 4-section right preview layout
5. Connect initial generation API
6. Render simplified preview from API response
7. Add loading and error states
8. Add detail drawer / accordion
9. Add refine API integration
10. Add changed-section highlight
11. Add Accept Draft integration
12. Add Publish Job integration
13. Add progress stepper
14. Add success states
15. Polish motion and UI transitions
```

---

## 16.6 Reduced Motion Requirement V4

For accessibility, if user prefers reduced motion:

```text
- Disable floating animation.
- Disable repeated typing dot scale animation.
- Keep basic opacity transition only.
- Do not use large slide animations.
- Drawer can open instantly or with minimal opacity transition.
- Keep state changes instant or near-instant.
```

Implementation note:

```ts
import { useReducedMotion } from "motion/react";
```

If `useReducedMotion()` returns true, use simplified transitions.

---

## 19. Updated Frontend Completion Definition V4

Frontend được xem là hoàn thành khi:

```text
1. Có đầy đủ V4 UI screens:
   - Empty State
   - Generating Draft
   - Draft Generated with simplified preview
   - Refine Draft
   - AI Review Notes Detail Drawer
   - Milestones Expanded
   - Accept Draft Success
   - Publish Success

2. Có đầy đủ state machine:
   - EMPTY
   - GENERATING
   - GENERATED
   - REFINING
   - DETAIL_VIEWING
   - ACCEPTING
   - DRAFT_CREATED
   - PUBLISHING
   - PUBLISHED
   - ERROR

3. Có đầy đủ API integration:
   - Generate AI suggestion
   - Refine AI suggestion
   - Accept draft
   - Publish job

4. Có progressive disclosure:
   - Default right panel chỉ hiển thị 4 nhóm chính
   - Details nằm trong accordion/drawer
   - Không show toàn bộ DB fields cùng lúc

5. Có đầy đủ motion:
   - Page fade in
   - Chat bubble animation
   - Typing dots
   - Preview section animation
   - Changed-section highlight
   - Drawer/accordion transition
   - Success animation

6. Có đầy đủ UX control:
   - Disabled button states
   - Loading states
   - Error states
   - Retry action
   - Detail actions
   - Success CTA
   - Progress stepper

7. Không có AI auto-publish.
8. Publish chỉ xảy ra khi Client bấm Publish Job.
9. UI vẫn đảm bảo đầy đủ data mapping cho DB/API dù không hiển thị toàn bộ field cùng lúc.
```
