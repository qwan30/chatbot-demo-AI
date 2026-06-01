## 11.5 UI Screens — ASCII Specification

### 11.5.1 Screen 1 — Empty State

#### Purpose

Màn hình ban đầu khi Client chưa nhập requirement. Mục tiêu là giúp Client hiểu AI có thể làm gì và gợi ý cách bắt đầu.

```text
┌──────────────────────────────────────────────────────────────────────────────┐
│ AITasker AI Assistant                                      Nguyễn Anh Client │
│ Dashboard   My Jobs   Messages   Payments                    [+ Post a Job] │
└──────────────────────────────────────────────────────────────────────────────┘

┌───────────────────┬──────────────────────────────────────────────────────────┐
│ Sidebar           │ AI Requirement Assistant                                 │
│                   │                                                          │
│ ▸ Overview        │ ┌────────────────────────────┬─────────────────────────┐ │
│ ▸ AI Assistant    │ │ AI Chat                    │ Live Job Draft Preview  │ │
│ ▸ My Jobs         │ │                            │                         │ │
│ ▸ Projects        │ │   ✨ Start with an idea     │   No draft yet          │ │
│ ▸ Proposals       │ │                            │                         │ │
│                   │ │   Tell AI what you want    │   Start a conversation  │ │
│                   │ │   to build.                │   and AI will generate  │ │
│                   │ │                            │   a structured draft.   │ │
│                   │ │ Example:                   │                         │ │
│                   │ │ "Tôi muốn làm chatbot AI   │                         │ │
│                   │ │  cho shop mỹ phẩm."        │                         │ │
│                   │ │                            │                         │ │
│                   │ │ ┌────────────────────────┐ │                         │ │
│                   │ │ │ Type your idea...       │ │                         │ │
│                   │ │ └────────────────────────┘ │                         │ │
│                   │ │ [Send]                     │                         │ │
│                   │ └────────────────────────────┴─────────────────────────┘ │
└───────────────────┴──────────────────────────────────────────────────────────┘
```

#### UI Requirements

1. Chat panel hiển thị empty state rõ ràng.
2. Preview panel hiển thị “No draft yet”.
3. Có example prompt để Client biết cách nhập.
4. Input luôn sẵn sàng để Client bắt đầu.
5. `Accept Draft` và `Publish Job` chưa hiển thị hoặc đang disabled.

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
- Animate subtle floating effect
- y: [-3, 3, -3]
- Duration: 3s
- Repeat: Infinity

Example prompt:
- Fade in after page load
- Delay: 0.15s
```

---

### 11.5.2 Screen 2 — Generating Draft

#### Purpose

Màn hình khi Client đã gửi requirement và AI đang phân tích.

```text
┌──────────────────────────────────┬───────────────────────────────────────────┐
│ AI Chat                          │ Job Draft Preview                         │
├──────────────────────────────────┼───────────────────────────────────────────┤
│                                  │                                           │
│ You                              │ ┌───────────────────────────────────────┐ │
│ ┌──────────────────────────────┐ │ │ Generating draft...                   │ │
│ │ Tôi muốn làm chatbot AI cho  │ │ │                                       │ │
│ │ shop mỹ phẩm.                │ │ │ AI is analyzing:                     │ │
│ └──────────────────────────────┘ │ │ - Scope                               │ │
│                                  │ │ - Budget                              │ │
│ AI Assistant                     │ │ - Timeline                            │ │
│ ┌──────────────────────────────┐ │ │ - Skills                              │ │
│ │ ● ● ● Thinking...            │ │ │ - Milestones                          │ │
│ └──────────────────────────────┘ │ └───────────────────────────────────────┘ │
│                                  │                                           │
│ ┌──────────────────────────────┐ │                                           │
│ │ Type your message...         │ │                                           │
│ └──────────────────────────────┘ │                                           │
└──────────────────────────────────┴───────────────────────────────────────────┘
```

#### UI Requirements

1. User message được append vào chat.
2. AI thinking bubble hiển thị trong khi request pending.
3. Preview panel hiển thị skeleton hoặc generating state.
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
- Delay: 0.08s

Typing dots:
- Scale: [1, 1.25, 1]
- Opacity: [0.4, 1, 0.4]
- Stagger: 0.15s
- Repeat: Infinity

Preview skeleton:
- Use shimmer or pulse animation
```

---

### 11.5.3 Screen 3 — Draft Generated

#### Purpose

Màn hình sau khi AI tạo thành công structured job draft.

```text
┌──────────────────────────────────┬───────────────────────────────────────────┐
│ AI Chat                          │ Job Draft Preview     [AI Generated]      │
├──────────────────────────────────┼───────────────────────────────────────────┤
│ You                              │ ┌───────────────────┬───────────────────┐ │
│ ┌──────────────────────────────┐ │ │ Title             │ Budget            │ │
│ │ Tôi muốn làm chatbot AI cho  │ │ │ AI Chatbot cho    │ $500 - $800 USD   │ │
│ │ shop mỹ phẩm.                │ │ │ shop mỹ phẩm      │ Fixed Price       │ │
│ └──────────────────────────────┘ │ └───────────────────┴───────────────────┘ │
│                                  │                                           │
│ AI Assistant                     │ ┌───────────────────┬───────────────────┐ │
│ ┌──────────────────────────────┐ │ │ Timeline          │ Experience Level  │ │
│ │ Em đã tạo bản job draft gồm  │ │ │ 14 days           │ Intermediate      │ │
│ │ title, budget, timeline,     │ │ └───────────────────┴───────────────────┘ │
│ │ skills và milestones.        │ │                                           │
│ └──────────────────────────────┘ │ ┌───────────────────────────────────────┐ │
│                                  │ │ Description                           │ │
│ Quick actions:                   │ │ Build an MVP Vietnamese AI chatbot... │ │
│ [Giảm budget] [Chỉ làm MVP]      │ └───────────────────────────────────────┘ │
│ [Thêm ngôn ngữ] [Thêm website]   │                                           │
│                                  │ ┌───────────────────────────────────────┐ │
│ ┌──────────────────────────────┐ │ │ Required Skills                       │ │
│ │ Type your message...         │ │ │ [OpenAI API] [Chatbot] [React] [RAG]  │ │
│ └──────────────────────────────┘ │ └───────────────────────────────────────┘ │
│                                  │                                           │
│                                  │ ┌───────────────────────────────────────┐ │
│                                  │ │ Milestones                            │ │
│                                  │ │ 1. Scope clarification                │ │
│                                  │ │ 2. MVP chatbot implementation         │ │
│                                  │ └───────────────────────────────────────┘ │
│                                  │                                           │
│                                  │ [Accept Draft]              [Publish Job] │
└──────────────────────────────────┴───────────────────────────────────────────┘
```

#### UI Requirements

1. Preview hiển thị toàn bộ field từ AI output.
2. Field được group thành card để dễ scan.
3. Skill hiển thị dạng badge.
4. Milestone hiển thị dạng list có order.
5. Clarifying questions và risk warnings hiển thị ở cuối preview.
6. `Accept Draft` enabled nếu suggestion valid.
7. `Publish Job` disabled nếu chưa có `jobId`.

#### shadcn/ui Components

```text
Card
Badge
Button
Accordion
Tooltip
Separator
ScrollArea
Alert
```

#### Motion Requirements

```text
Preview cards:
- Use staggered entrance
- Initial: opacity 0, y 12
- Animate: opacity 1, y 0
- Stagger children: 0.06s

Skill badges:
- Initial: opacity 0, scale 0.92
- Animate: opacity 1, scale 1
- Stagger: 0.04s

Accept Draft button:
- Hover: scale 1.02
- Tap: scale 0.98
```

---

### 11.5.4 Screen 4 — Refine Draft by Chat

#### Purpose

Client chỉnh sửa draft bằng chat. AI cập nhật live preview.

```text
┌──────────────────────────────────┬───────────────────────────────────────────┐
│ AI Chat                          │ Job Draft Preview     [Updated]           │
├──────────────────────────────────┼───────────────────────────────────────────┤
│ You                              │ ┌───────────────────┬───────────────────┐ │
│ ┌──────────────────────────────┐ │ │ Budget            │ Timeline          │ │
│ │ Budget tối đa 800 USD,      │ │ │ $500 - $800 USD   │ 14 days           │ │
│ │ làm MVP trước.               │ │ │ Fixed Price       │ MVP timeline      │ │
│ └──────────────────────────────┘ │ └───────────────────┴───────────────────┘ │
│                                  │                                           │
│ AI Assistant                     │ ┌───────────────────────────────────────┐ │
│ ┌──────────────────────────────┐ │ │ Scope                                 │ │
│ │ Đã cập nhật budget, timeline │ │ │ MVP only: FAQ + product consultation  │ │
│ │ và scope thành MVP.          │ │ └───────────────────────────────────────┘ │
│ └──────────────────────────────┘ │                                           │
│                                  │ ┌───────────────────────────────────────┐ │
│                                  │ │ Risk Warnings                         │ │
│                                  │ │ ⚠ Budget phù hợp MVP, không nên thêm  │ │
│                                  │ │   tích hợp phức tạp trong phase này.  │ │
│                                  │ └───────────────────────────────────────┘ │
└──────────────────────────────────┴───────────────────────────────────────────┘
```

#### UI Requirements

1. Message refine của Client được append vào chat.
2. AI response tóm tắt những field đã thay đổi.
3. Preview cập nhật toàn bộ draft.
4. Những field vừa thay đổi nên có visual highlight tạm thời.
5. Nếu AI thay đổi budget/timeline/milestone, risk warnings nên được cập nhật theo.

#### Motion Requirements

```text
Changed field highlight:
- Background color: transparent → soft blue/green highlight → transparent
- Duration: 1.2s

Updated badge:
- Initial: opacity 0, scale 0.9
- Animate: opacity 1, scale 1
- Duration: 0.2s

Preview update:
- Changed cards use layout animation
- Use motion layout prop
```

---

### 11.5.5 Screen 5 — Accept Draft Success

#### Purpose

Client bấm Accept Draft, backend tạo JobPosts với status DRAFT.

```text
┌──────────────────────────────────┬───────────────────────────────────────────┐
│ AI Chat                          │ Job Draft Preview     [Draft Created]     │
├──────────────────────────────────┼───────────────────────────────────────────┤
│ AI Assistant                     │ ┌───────────────────────────────────────┐ │
│ ┌──────────────────────────────┐ │ │ Job draft created successfully         │ │
│ │ Job draft đã được tạo. Bạn   │ │ │ Status: DRAFT                         │ │
│ │ có thể kiểm tra lại rồi      │ │ │ Job ID: #JOB-xxxx                     │ │
│ │ publish khi sẵn sàng.        │ │ └───────────────────────────────────────┘ │
│ └──────────────────────────────┘ │                                           │
│                                  │ ┌───────────────────────────────────────┐ │
│                                  │ │ Build an MVP AI Chatbot for Cosmetic  │ │
│                                  │ │ Shop                                  │ │
│                                  │ └───────────────────────────────────────┘ │
│                                  │                                           │
│                                  │ [View Draft]                [Publish Job] │
└──────────────────────────────────┴───────────────────────────────────────────┘
```

#### UI Requirements

1. Sau khi accept thành công, frontend nhận `jobId`.
2. Badge chuyển từ `AI Generated` sang `Draft Created`.
3. `Accept Draft` disabled hoặc đổi thành `Accepted`.
4. `Publish Job` enabled.
5. Chat hiển thị AI confirmation message.
6. Không tự động publish.

#### Motion Requirements

```text
Success state:
- Show check icon with scale animation
- Initial: scale 0.6, opacity 0
- Animate: scale 1, opacity 1
- Duration: 0.25s

Draft Created badge:
- Slide in from top
- Duration: 0.2s
```

---

### 11.5.6 Screen 6 — Publish Success

#### Purpose

Client bấm Publish Job, backend chuyển job status từ DRAFT sang OPEN.

```text
┌──────────────────────────────────┬───────────────────────────────────────────┐
│ AI Chat                          │ Published Job                             │
├──────────────────────────────────┼───────────────────────────────────────────┤
│ AI Assistant                     │ ┌───────────────────────────────────────┐ │
│ ┌──────────────────────────────┐ │ │ 🎉 Job published successfully          │ │
│ │ Job đã được publish. Expert  │ │ │ Status: OPEN                          │ │
│ │ có thể nhìn thấy job này.    │ │ │ PublishedAt: current timestamp        │ │
│ └──────────────────────────────┘ │ └───────────────────────────────────────┘ │
│                                  │                                           │
│                                  │ ┌───────────────────────────────────────┐ │
│                                  │ │ Next steps                            │ │
│                                  │ │ - View job detail                     │ │
│                                  │ │ - Wait for proposals                  │ │
│                                  │ │ - Edit job if needed                  │ │
│                                  │ └───────────────────────────────────────┘ │
│                                  │                                           │
│                                  │ [View Job Detail]          [Go to My Jobs]│
└──────────────────────────────────┴───────────────────────────────────────────┘
```

#### UI Requirements

1. Status hiển thị `OPEN`.
2. Publish button disabled hoặc chuyển thành `Published`.
3. Hiển thị CTA tiếp theo:

   * View Job Detail
   * Go to My Jobs
4. Không gọi AI matching trong phase này.

#### Motion Requirements

```text
Publish success:
- Success card fades in
- Confetti optional but should be subtle
- CTA buttons slide up with stagger
```

---

## 11.6 UI State Machine

### 11.6.1 Main States

```text
EMPTY
GENERATING
GENERATED
REFINING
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
  ├── user clicks Accept Draft
  │   → ACCEPTING
  └── user edits input
      → GENERATED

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

---

## 11.7 Frontend Data Shape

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
  | "ACCEPTING"
  | "DRAFT_CREATED"
  | "PUBLISHING"
  | "PUBLISHED"
  | "ERROR";
```

---

## 11.8 shadcn/ui Component Mapping

### 11.8.1 Layout Components

| UI Area         | shadcn/ui Components                       |
| --------------- | ------------------------------------------ |
| Page shell      | `Card`, `Separator`                        |
| Sidebar         | `Button`, `Badge`                          |
| Chat panel      | `Card`, `ScrollArea`, `Textarea`, `Button` |
| Chat bubbles    | `Card`, `Avatar`, `Badge`                  |
| Preview panel   | `Card`, `Badge`, `Accordion`, `Separator`  |
| Loading state   | `Skeleton`                                 |
| Error state     | `Alert`                                    |
| Actions         | `Button`, `DropdownMenu`, `Tooltip`        |
| Skill tags      | `Badge`                                    |
| Milestones      | `Accordion`, `Card`                        |
| Questions/Risks | `Alert`, `Card`                            |

### 11.8.2 Suggested Component Structure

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
│           ├── DraftSummaryCards
│           ├── DescriptionCard
│           ├── SkillsCard
│           ├── MilestonesCard
│           ├── ClarifyingQuestionsCard
│           ├── RiskWarningsCard
│           └── DraftActions
```

---

## 11.9 Motion Design Specification

### 11.9.1 Motion Library

Use:

```text
motion
```

Recommended imports:

```ts
import { motion, AnimatePresence } from "motion/react";
```

### 11.9.2 Global Motion Principles

1. Animation phải nhẹ, nhanh, không gây mất tập trung.
2. Motion dùng để làm rõ state transition.
3. Không dùng animation quá dài cho nghiệp vụ chính.
4. Loading state phải rõ ràng.
5. Field vừa được AI cập nhật nên có highlight ngắn.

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

### 11.9.5 Preview Card Animation

```ts
const previewContainerVariants = {
  initial: {},
  animate: {
    transition: {
      staggerChildren: 0.06
    }
  }
};

const previewCardVariants = {
  initial: { opacity: 0, y: 12 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: 8 }
};
```

### 11.9.6 Typing Dots Animation

```ts
const typingDotTransition = {
  duration: 0.8,
  repeat: Infinity,
  repeatType: "loop" as const
};
```

Behavior:

```text
Dot 1 delay: 0s
Dot 2 delay: 0.15s
Dot 3 delay: 0.3s
Scale: 1 → 1.25 → 1
Opacity: 0.4 → 1 → 0.4
```

### 11.9.7 Changed Field Highlight

When AI updates a field after refine:

```text
- Highlight only changed field cards.
- Do not highlight the whole preview.
- Highlight duration: 1.2s.
- Use soft background tint.
```

Example behavior:

```ts
const changedFieldAnimation = {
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
```

---

## 11.10 UI Flow Events

### 11.10.1 Event: Send First Requirement

```text
User action:
- Type requirement
- Click Send or press Enter

Frontend:
- Append user message
- Set state = GENERATING
- Call POST /api/v1/ai/job-assistant

Backend:
- Generate AI suggestion
- Save AIJobSuggestions
- Return structured suggestion

Frontend:
- Append AI summary message
- Render live preview
- Set state = GENERATED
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
- Update preview
- Highlight changed cards
- Set state = GENERATED
```

### 11.10.3 Event: Accept Draft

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
- Enable Publish Job
- Set state = DRAFT_CREATED
```

### 11.10.4 Event: Publish Job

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
```

---

## 11.11 Frontend Error States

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
- Highlight missing fields
```

---

## 11.12 UI Acceptance Criteria

```text
1. Empty state explains what AI Requirement Assistant does.
2. Client can type requirement in chat input.
3. User message appears immediately after sending.
4. AI thinking state appears while backend is processing.
5. Preview panel shows skeleton while generating.
6. Generated draft renders all required sections.
7. Client can refine draft by sending another chat message.
8. Changed preview fields are visually highlighted after refine.
9. Accept Draft button is disabled until valid suggestion exists.
10. Publish Job button is disabled until job draft exists.
11. Accept Draft success shows job status DRAFT.
12. Publish success shows job status OPEN.
13. Loading, error, empty, success states are all handled.
14. Motion animations are subtle and do not block user actions.
15. UI works with shadcn/ui components and motion animations.
```

---

## 16.4 Additional Frontend Backlog — UI & Motion

1. Build empty state screen for AI Job Assistant.
2. Build generating state with chat thinking bubble.
3. Build preview skeleton loading state.
4. Build generated draft preview cards.
5. Build refine interaction and changed-field highlight.
6. Build accept draft success state.
7. Build publish success state.
8. Implement frontend page state machine.
9. Implement chat message animation.
10. Implement preview card stagger animation.
11. Implement typing dots animation.
12. Implement button hover/tap animation.
13. Implement success check animation.
14. Implement error states for AI generation, refine, accept and publish.
15. Implement disabled states for Accept Draft and Publish Job.
16. Ensure all UI components use shadcn/ui.
17. Ensure all motion behavior uses motion.
18. Ensure UI remains usable without animation if reduced motion is enabled.

---

## 16.5 Suggested Implementation Order

```text
1. Build static page layout
2. Build empty state
3. Build chat input and local message state
4. Connect initial generation API
5. Render live preview from API response
6. Add loading and error states
7. Add refine API integration
8. Add changed-field highlight
9. Add Accept Draft integration
10. Add Publish Job integration
11. Add success states
12. Polish motion and UI transitions
```

---

## 16.6 Reduced Motion Requirement

For accessibility, if user prefers reduced motion:

```text
- Disable floating animation
- Disable repeated typing dot scale animation
- Keep basic opacity transition only
- Do not use large slide animations
- Keep state changes instant or near-instant
```

Implementation note:

```ts
import { useReducedMotion } from "motion/react";
```

If `useReducedMotion()` returns true, use simplified transitions.

---

## 19. Updated Frontend Completion Definition

Frontend được xem là hoàn thành khi:

```text
1. Có đầy đủ 6 UI screens:
   - Empty State
   - Generating Draft
   - Draft Generated
   - Refine Draft
   - Accept Draft Success
   - Publish Success

2. Có đầy đủ state machine:
   - EMPTY
   - GENERATING
   - GENERATED
   - REFINING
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

4. Có đầy đủ motion:
   - Page fade in
   - Chat bubble animation
   - Typing dots
   - Preview card stagger
   - Changed field highlight
   - Success animation

5. Có đầy đủ UX control:
   - Disabled button states
   - Loading states
   - Error states
   - Retry action
   - Success CTA

6. Không có AI auto-publish.
7. Publish chỉ xảy ra khi Client bấm Publish Job.
```
