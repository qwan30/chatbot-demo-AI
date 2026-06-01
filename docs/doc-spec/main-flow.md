Core của hệ thống là: **Client đăng nhu cầu → Expert nhận job → Project được thực hiện → Thanh toán/review/dispute**. AI chỉ nằm bên trong System để hỗ trợ requirement và matching, không phải actor riêng. 

---

# MAIN FLOW 1: Create Job & Match Expert

## Actor chính

**Client**

## Actor phụ

**Expert**

## Mục tiêu

Client tạo bài đăng thuê expert AI. System hỗ trợ làm rõ requirement, gợi ý skill/budget/milestone và recommend expert phù hợp.

## Main flow

```text
1. Client đăng nhập vào hệ thống.

2. Client chọn Create Job.

3. Client nhập nhu cầu ban đầu.
   Ví dụ:
   "Tôi muốn làm chatbot AI cho shop mỹ phẩm."

4. Client nhập thêm thông tin cơ bản:
   - Lĩnh vực kinh doanh
   - Mục tiêu mong muốn
   - Budget dự kiến
   - Timeline dự kiến
   - Dữ liệu hiện có
   - Ngôn ngữ cần hỗ trợ

5. System hỗ trợ làm rõ requirement:
   - Viết lại job description rõ ràng hơn
   - Gợi ý required skills
   - Gợi ý budget hợp lý
   - Gợi ý timeline
   - Gợi ý milestone
   - Đưa ra câu hỏi cần làm rõ thêm

6. Client xem lại nội dung được system gợi ý.

7. Client chỉnh sửa nếu cần.

8. Client publish job.

9. System lưu job với status OPEN.

10. System tính toán expert phù hợp dựa trên:
    - Skill match
    - Portfolio
    - Rating
    - Budget fit
    - Availability
    - Completed projects

11. System hiển thị danh sách recommended experts cho Client.

12. Expert có thể xem job đang OPEN trên marketplace.
```

## Status chính

```text
Job: NULL → DRAFT / OPEN
```

## Ý nghĩa

Flow này gộp 3 phần trước đó:

```text
Create Job
+ AI-assisted Requirement
+ Expert Recommendation
```

Đây là flow đầu vào của hệ thống. Nếu không có job thì các flow sau không chạy được.

---

# MAIN FLOW 2: Proposal & Project Creation

## Actor chính

**Expert**, **Client**

## Mục tiêu

Expert gửi proposal cho job. Client xem proposal, chọn expert phù hợp và system tạo project.

## Main flow

```text
1. Expert đăng nhập vào hệ thống.

2. Expert vào trang Find Jobs.

3. Expert xem danh sách job đang OPEN.

4. Expert chọn một job phù hợp.

5. System hiển thị chi tiết job:
   - Title
   - Description
   - Required skills
   - Budget
   - Timeline
   - Suggested milestones
   - Client information

6. Expert chọn Submit Proposal.

7. Expert nhập proposal:
   - Cover letter
   - Proposed budget
   - Proposed timeline
   - Proposed milestones
   - Portfolio/demo link nếu có

8. Expert submit proposal.

9. System kiểm tra proposal hợp lệ.

10. System lưu proposal với status SUBMITTED.

11. Client nhận notification có proposal mới.

12. Client vào job của mình để xem danh sách proposal.

13. Client so sánh proposal theo:
    - Match score
    - Rating của expert
    - Proposed budget
    - Timeline
    - Portfolio
    - Nội dung proposal

14. Client có thể:
    - Reject proposal
    - Shortlist proposal
    - Message expert
    - Accept proposal

15. Client chọn Accept Proposal.

16. System kiểm tra:
    - Job còn OPEN
    - Proposal hợp lệ
    - Expert còn active
    - Client là chủ job

17. System cập nhật proposal được chọn thành ACCEPTED.

18. System cập nhật các proposal còn lại thành REJECTED.

19. System cập nhật Job thành IN_PROGRESS.

20. System tạo Project từ:
    - Job
    - Accepted proposal
    - Client
    - Expert
    - Budget
    - Timeline
    - Proposed milestones

21. Client và Expert được chuyển sang giai đoạn quản lý project.
```

## Status chính

```text
Proposal: NULL → SUBMITTED → ACCEPTED / REJECTED

Job: OPEN → IN_PROGRESS

Project: NULL → CREATED
```

## Ý nghĩa

Flow này gộp 2 phần:

```text
Submit Proposal
+ Client Accept Proposal
+ Create Project
```

Đây là điểm chuyển từ **marketplace phase** sang **project execution phase**.

Trước flow này, hệ thống chỉ là nơi đăng job và tìm expert.
Sau flow này, hệ thống bắt đầu quản lý project thật.

---

# MAIN FLOW 3: Milestone, Escrow & Deliverable

## Actor chính

**Client**, **Expert**

## Mục tiêu

Client và Expert xác nhận milestone. Client fund tiền vào escrow giả lập. Expert làm việc và submit deliverable. Client review kết quả.

## Main flow

```text
1. Sau khi project được tạo, Client mở Project Detail.

2. System hiển thị milestone plan ban đầu.
   Milestone có thể lấy từ:
   - Milestone do system gợi ý khi tạo job
   - Milestone do Expert đề xuất trong proposal
   - Milestone do Client chỉnh sửa lại

3. Client và Expert xem milestone plan.

4. Mỗi milestone gồm:
   - Title
   - Description
   - Amount
   - Due date
   - Acceptance criteria
   - Deliverable type

5. Client xác nhận milestone plan.

6. System tạo các milestone với status CREATED.

7. Project chuyển sang PENDING_PAYMENT.

8. Client chọn milestone đầu tiên để fund.

9. Client bấm Fund Milestone.

10. System kiểm tra balance của Client.

11. Nếu đủ tiền:
    - System trừ tiền khỏi Client balance
    - System giữ tiền trong escrow
    - Payment chuyển sang HELD
    - Milestone chuyển sang FUNDED
    - Project chuyển sang ACTIVE

12. Expert nhận thông báo milestone đã được fund.

13. Expert bắt đầu thực hiện công việc.

14. Khi hoàn thành, Expert submit deliverable:
    - Description
    - Demo URL
    - GitHub link
    - File/document link
    - Setup instruction
    - Note cho Client

15. System lưu deliverable.

16. Milestone chuyển sang SUBMITTED.

17. Client nhận thông báo có deliverable cần review.

18. Client mở deliverable và so sánh với acceptance criteria.

19. Client chọn một trong ba hướng:
    A. Approve
    B. Request Revision
    C. Open Dispute
```

## Case A: Approve

```text
1. Client chọn Approve.

2. System release tiền từ escrow cho Expert.

3. Payment chuyển sang RELEASED.

4. Milestone chuyển sang PAID.

5. Expert earning tăng.

6. Nếu còn milestone khác, Client tiếp tục fund milestone tiếp theo.

7. Nếu tất cả milestone đã PAID, Project chuyển sang COMPLETED.
```

## Case B: Request Revision

```text
1. Client chọn Request Revision.

2. Client nhập lý do cần sửa.

3. System lưu revision request.

4. Milestone chuyển sang REVISION_REQUESTED.

5. Payment vẫn giữ HELD.

6. Expert sửa deliverable.

7. Expert submit lại.

8. Milestone quay lại SUBMITTED.

9. Client review lại.
```

## Case C: Open Dispute

```text
1. Client hoặc Expert chọn Open Dispute.

2. User nhập lý do tranh chấp và bằng chứng nếu có.

3. System tạo dispute.

4. Milestone chuyển sang DISPUTED.

5. Payment chuyển sang FROZEN.

6. Admin được thông báo để xử lý.
```

## Status chính

```text
Project: CREATED → PENDING_PAYMENT → ACTIVE → COMPLETED

Milestone:
CREATED → FUNDED → SUBMITTED → PAID
hoặc
SUBMITTED → REVISION_REQUESTED → SUBMITTED
hoặc
SUBMITTED → DISPUTED

Payment:
NULL → HELD → RELEASED
hoặc
HELD → FROZEN
```

## Ý nghĩa

Flow này là phần nghiệp vụ quan trọng nhất của project.

Nó gộp:

```text
Confirm Milestones
+ Fund Escrow
+ Submit Deliverable
+ Review Deliverable
+ Approve / Revision / Dispute
```

Đây là flow chứng minh AITasker không chỉ là nơi đăng job, mà còn quản lý toàn bộ quá trình làm việc và thanh toán.

---

# MAIN FLOW 4: Completion, Payment, and Review
Below is **1 end-to-end business flow test** for your requirement. I wrote it so the whole team can use it, but I made **section 4: Completion, Payment, and Review** more detailed because that is your part.

---

# E2E Business Flow Test: AI Tasker Project Completion

## Scenario

A client wants to hire an AI expert to build a chatbot for a beauty shop website. The client creates a job, an expert applies, the project is managed through milestones, then the work is submitted, approved, paid, and reviewed.

---

## Actors

| Role                        | Person in team | System actor             |
| --------------------------- | -------------: | ------------------------ |
| Client Create Job           |          Khang | Client                   |
| Expert Applies              |           QAnh | Expert                   |
| Project Management          |           Khoa | Client + Expert          |
| Completion, Payment, Review |           Quân | Client + Expert + System |

---

# 1. Client Create Job — Khang

## Test objective

Verify that the client can create and publish a job.

## Test steps

1. Client logs in.
2. Client creates a job post:

   * Title: `Build AI Chatbot for Beauty Shop`
   * Description: `Need chatbot to answer product questions and recommend skincare products`
   * Budget type: `FIXED`
   * Budget min: `800`
   * Budget max: `1000`
   * Currency: Coin`
   * Skills: `OpenAI API`, `Chatbot`, `React`
3. Client publishes the job.

## Expected result

| Table             | Expected data                 |
| ----------------- | ----------------------------- |
| `JobPosts`        | New job created               |
| `JobPosts.Status` | `OPEN`                        |
| `JobSkills`       | Required skills linked to job |

---

# 2. Expert Applies for Job — QAnh

## Test objective

Verify that an expert can submit a proposal.

## Test steps

1. Expert views open jobs.
2. Expert opens `Build AI Chatbot for Beauty Shop`.
3. Expert submits proposal:

   * Proposed budget: `900 Coin`
   * Timeline: `14 days`
   * Cover letter: `I can build this chatbot using OpenAI API and React.`
4. Client accepts the proposal.

## Expected result

| Table              | Expected data        |
| ------------------ | -------------------- |
| `Proposals`        | New proposal created |
| `Proposals.Status` | `ACCEPTED`           |
| `Projects`         | New project created  |
| `Projects.Status`  | `PENDING_PAYMENT`    |

---

# 3. Project Management — Khoa

## Test objective

Verify that the accepted proposal becomes an active project with funded milestone.

## Test steps

1. System creates project from accepted proposal.
2. System creates milestone:

   * Title: `Chatbot MVP Delivery`
   * Amount: `900 USD`
   * Acceptance criteria: `Chatbot can answer FAQ, recommend products, and provide demo URL`
3. Client funds milestone.
4. System holds payment in escrow.
5. Project becomes active.

## Expected result

| Table               | Expected data                                              |
| ------------------- | ---------------------------------------------------------- |
| `Projects.Status`   | `ACTIVE`                                                   |
| `Milestones.Status` | `IN_PROGRESS` or `FUNDED`                                  |
| `Payments.Status`   | `HELD`                                                     |
| `Wallets`           | Client available balance decreases, held balance increases |

---

# 4. Completion, Payment, and Review — Quân

## Main test objective

Verify that when the expert completes the work, the client can approve it, the system releases payment, the project becomes completed, and both sides can review each other.

---

## Preconditions

Before your part starts, the system should already have:

| Item          | Required status                |
| ------------- | ------------------------------ |
| Job           | `IN_PROGRESS`                  |
| Project       | `ACTIVE`                       |
| Milestone     | `IN_PROGRESS` or `FUNDED`      |
| Payment       | `HELD`                         |
| Client wallet | Has enough funded/held balance |
| Expert wallet | Can receive released payment   |

---

## Step 4.1 — Expert submits deliverable

### Action

Expert submits final work for milestone.

Example deliverable:

```text
Demo URL: https://demo.beauty-chatbot.com
Source Code URL: https://github.com/demo/beauty-chatbot
Note: Chatbot MVP completed with FAQ, product recommendation, and admin prompt config.
```

### Expected database result

| Table          | Field            | Expected value |
| -------------- | ---------------- | -------------- |
| `Deliverables` | `Status`         | `SUBMITTED`    |
| `Deliverables` | `RevisionNumber` | `1`            |
| `Milestones`   | `Status`         | `SUBMITTED`    |
| `Milestones`   | `SubmittedAt`    | Not null       |
| `Projects`     | `Status`         | `IN_REVIEW`    |

---

## Step 4.2 — Client reviews submitted work

### Action

Client opens the submitted deliverable and checks:

```text
1. Chatbot answers beauty product questions.
2. Chatbot can recommend skincare products.
3. Demo URL works.
4. Source code is provided.
5. Work matches acceptance criteria.
```

### Expected result

Client sees the deliverable details and can choose:

```text
Approve
Request Revision
Open Dispute
```

For this happy path test, client chooses **Approve**.

---

## Step 4.3 — Client approves deliverable

### Action

Client clicks **Approve Deliverable**.

### Expected database result

| Table          | Field        | Expected value |
| -------------- | ------------ | -------------- |
| `Deliverables` | `Status`     | `APPROVED`     |
| `Deliverables` | `ReviewedAt` | Not null       |
| `Milestones`   | `Status`     | `APPROVED`     |
| `Milestones`   | `ApprovedAt` | Not null       |

---

## Step 4.4 — System releases payment

### Action

After deliverable is approved, system releases escrow payment to expert.

### Expected database result

| Table                | Field        | Expected value      |
| -------------------- | ------------ | ------------------- |
| `Payments`           | `Status`     | `RELEASED`          |
| `Payments`           | `ReleasedAt` | Not null            |
| `Milestones`         | `Status`     | `PAID`              |
| `Milestones`         | `PaidAt`     | Not null            |
| `WalletTransactions` | `Type`       | `PAYMENT_RELEASE`   |
| `WalletTransactions` | `Direction`  | `CREDIT` for expert |

### Wallet expected result

Assume:

```text
Client initial available balance = 2000 USD
Project amount = 900 USD
Expert initial available balance = 0 USD
```

After payment release:

| Wallet | Available balance | Held balance | Total earned |
| ------ | ----------------: | -----------: | -----------: |
| Client |            `1100` |          `0` |    unchanged |
| Expert |             `900` |          `0` |        `900` |

---

## Step 4.5 — System completes project

### Action

System checks that all milestones are paid.

If all milestones are paid, project is marked as completed.

### Expected database result

| Table      | Field         | Expected value |
| ---------- | ------------- | -------------- |
| `Projects` | `Status`      | `COMPLETED`    |
| `Projects` | `CompletedAt` | Not null       |
| `JobPosts` | `Status`      | `COMPLETED`    |

---

## Step 4.6 — Client reviews expert

### Action

Client leaves review for expert.

Example review:

```text
Rating: 5
Comment: Expert delivered a working chatbot on time with good quality.
Communication rating: 5
Quality rating: 5
Deadline rating: 5
```

### Expected database result

| Table     | Field            | Expected value |
| --------- | ---------------- | -------------- |
| `Reviews` | `ReviewerId`     | Client user id |
| `Reviews` | `RevieweeId`     | Expert user id |
| `Reviews` | `Rating`         | `5`            |
| `Reviews` | `QualityRating`  | `5`            |
| `Reviews` | `DeadlineRating` | `5`            |

---

## Step 4.7 — Expert reviews client

### Action

Expert leaves review for client.

Example review:

```text
Rating: 5
Comment: Client provided clear requirements and fast feedback.
Requirement clarity rating: 5
Communication rating: 5
```

### Expected database result

| Table     | Field                      | Expected value |
| --------- | -------------------------- | -------------- |
| `Reviews` | `ReviewerId`               | Expert user id |
| `Reviews` | `RevieweeId`               | Client user id |
| `Reviews` | `Rating`                   | `5`            |
| `Reviews` | `RequirementClarityRating` | `5`            |

---

# Final Expected System State

| Entity                | Final status                      |
| --------------------- | --------------------------------- |
| `JobPosts.Status`     | `COMPLETED`                       |
| `Projects.Status`     | `COMPLETED`                       |
| `Milestones.Status`   | `PAID`                            |
| `Deliverables.Status` | `APPROVED`                        |
| `Payments.Status`     | `RELEASED`                        |
| `Reviews`             | 2 reviews created                 |
| Expert wallet         | Received payment                  |
| Expert profile        | Completed project count increased |

---

# Acceptance Criteria for Quân’s Part

Your part is passed if all of these are true:

```text
1. Expert can submit deliverable.
2. Client can approve deliverable.
3. Payment is released only after approval.
4. Milestone changes to PAID after payment release.
5. Project changes to COMPLETED after all milestones are paid.
6. Client can review expert.
7. Expert can review client.
8. Review rating must be between 1 and 5.
9. User cannot review themselves.
10. Same reviewer cannot review the same reviewee twice for the same project.
```

---

# Important Negative Test Cases for Your Part

| Test case                                           | Expected result                                                  |
| --------------------------------------------------- | ---------------------------------------------------------------- |
| Release payment before deliverable approval         | Should fail                                                      |
| Review before project completed                     | Should not be allowed                                            |
| Rating = 0 or 6                                     | Should fail                                                      |
| ReviewerId = RevieweeId                             | Should fail                                                      |
| Duplicate review for same project/reviewer/reviewee | Should fail                                                      |
| Client requests revision                            | Payment should stay `HELD`                                       |
| Client opens dispute                                | Payment should become `FROZEN`, project should become `DISPUTED` |

---

# Simple End-to-End Flow Summary

```text
Client creates job
→ Expert submits proposal
→ Client accepts proposal
→ Project is created
→ Client funds milestone
→ Payment is held in escrow
→ Expert submits deliverable
→ Client approves deliverable
→ System releases payment
→ Milestone becomes PAID
→ Project becomes COMPLETED
→ Client reviews expert
→ Expert reviews client
```

This is a clean happy-path business flow you can present as the full E2E test, with your section covering the most important final state transitions: **submitted → approved → released → paid → completed → reviewed**.


# Bản 4 main flow cuối cùng nên dùng

| STT | Main Flow                                   | Actor chính           | Mục đích                                                           |
| --: | ------------------------------------------- | --------------------- | ------------------------------------------------------------------ |
|   1 | **Create Job & Match Expert**               | Client                | Client tạo job, system hỗ trợ làm rõ yêu cầu và gợi ý expert       |
|   2 | **Proposal & Project Creation**             | Expert, Client        | Expert gửi proposal, Client chọn expert, system tạo project        |
|   3 | **Milestone, Escrow & Deliverable**         | Client, Expert        | Chia milestone, fund escrow, expert nộp deliverable, client review |
|   4 | **Completion, Payment, and Review**         | Client + Expert +System | Admin xử lý tranh chấp, project hoàn thành, hai bên review         |

---

# Bản flow tổng hợp ngắn gọn

```text
1. Client creates a job and the system helps refine the requirement, suggest skills, budget, timeline, milestones, and recommend suitable experts.

2. Expert views the job, submits a proposal, and Client reviews proposals to select the most suitable expert. The system then creates a project from the accepted proposal.

3. Client and Expert confirm milestones. Client funds each milestone using simulated escrow. Expert completes the work and submits deliverables. Client reviews the deliverable and either approves, requests revision, or opens a dispute.

4. If a dispute occurs, Admin reviews evidence and resolves payment. After all milestones are completed, the project is marked as completed and both Client and Expert can review each other.
```

# Câu chốt cho tài liệu

```text
AITasker has four main business flows: job creation and expert matching, proposal and project creation, milestone-based delivery with simulated escrow, and dispute resolution with project completion and review.
```

Cách gộp này là hợp lý nhất: **không quá vụn như 10–15 flow**, nhưng cũng **không quá ngắn đến mức mất nghiệp vụ chính**.
