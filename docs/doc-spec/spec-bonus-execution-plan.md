# Detailed Implementation Plan: AI Job Suggestion Rejection & Expert Service Generator

## 1. Objective

This implementation plan defines the detailed backend and frontend work required to complete the missing AI-related modules in the current application:

1. **AI Job Suggestion Rejection Flow**

   * Endpoint: `POST /api/v1/ai/job-assistant/:id/reject`
   * Purpose: Allow a client to reject an AI-generated job suggestion with a reason.
   * Expected result: The suggestion status is persisted as `REJECTED`, and the frontend reflects the rejection clearly.

2. **AI Service Description Generator for Experts**

   * Endpoint: `POST /api/v1/ai/service-generator`
   * Purpose: Allow an expert to generate a polished service profile from raw experience, skills, base price, and delivery estimate.
   * Expected result: The expert receives an AI-generated title, description, pricing packages, and FAQs.

3. **Client / Expert Role Switching**

   * Purpose: Since the current frontend is primarily built around the client job creation flow, the app will introduce a simple role switch in the top navigation.
   * Expected result: Users can switch between the existing Client Job Assistant workspace and the new Expert Service Generator workspace.

---

# 2. Product Requirements

## 2.1 Client-Side Job Suggestion Rejection

### User Story

As a client, I want to reject an AI-generated job suggestion if it does not match my needs, so that I can either restart the job creation flow or provide feedback for future refinement.

### Expected User Flow

1. Client starts the AI Job Assistant flow.
2. AI generates a job suggestion.
3. The suggestion appears in the editable job review panel.
4. Client sees two primary actions:

   * `Accept Draft`
   * `Reject Suggestion`
5. Client clicks `Reject Suggestion`.
6. A rejection reason input is shown.
7. Client enters a reason.
8. Client confirms rejection.
9. Frontend calls:

```http
POST /api/v1/ai/job-assistant/:id/reject
```

10. Backend updates the suggestion status to `REJECTED`.
11. UI shows a rejected state.
12. Chat history receives a system message explaining that the suggestion was rejected.

---

## 2.2 Expert Service Generator

### User Story

As an expert, I want to input my raw experience and service details, so that AI can generate a polished service offering with a title, description, pricing packages, and FAQs.

### Expected User Flow

1. User switches from `Client Profile` to `Expert Profile`.
2. The app renders the Expert Service Generator workspace.
3. Expert enters:

   * Raw service / experience description
   * Skills
   * Starting price
   * Estimated delivery days
4. Expert clicks `Generate Service`.
5. Frontend calls:

```http
POST /api/v1/ai/service-generator
```

6. Backend validates the request.
7. Backend calls Gemini or fallback mock generator.
8. Frontend displays:

   * Suggested service title
   * Suggested service description
   * Basic / Standard / Premium packages
   * FAQs
9. Expert can copy generated content to clipboard or profile.

---

# 3. Backend Implementation Plan

## 3.1 Backend Task Group A: Types and Contracts

### Task A1: Define shared AI suggestion status enum

Check the existing status enums from the specification and database schema.

Expected enum values should include at least:

```ts
type AIJobSuggestionStatus =
  | "DRAFT"
  | "IN_REVIEW"
  | "ACCEPTED"
  | "REJECTED";
```

### Task A2: Define service generator response types

Create or update backend types for the service generator output.

```ts
type GeneratedServicePackage = {
  name: "Basic" | "Standard" | "Premium";
  title: string;
  description: string;
  price: number;
  deliveryDays: number;
  features: string[];
};

type GeneratedServiceFAQ = {
  question: string;
  answer: string;
};

type GeneratedServiceDescriptionResponse = {
  suggestedTitle: string;
  suggestedDescription: string;
  packages: GeneratedServicePackage[];
  faqs: GeneratedServiceFAQ[];
};
```

### Task A3: Define rejection response type

```ts
type RejectSuggestionResponse = {
  id: string;
  status: "REJECTED";
  reason: string;
  rejectedAt: string;
};
```

---

## 3.2 Backend Task Group B: Validation Layer

### File

`validation.ts`

### Task B1: Add reject suggestion schema

```ts
export const rejectSuggestionSchema = z.object({
  reason: z
    .string()
    .trim()
    .min(3, "Rejection reason must be at least 3 characters.")
    .max(500, "Rejection reason must be less than 500 characters."),
});
```

### Task B2: Add service generator schema

```ts
export const generateServiceSchema = z.object({
  rawInput: z
    .string()
    .trim()
    .min(20, "Please describe your service in more detail.")
    .max(4000, "Service input is too long."),
  skills: z
    .array(z.string().trim().min(1))
    .min(1, "Please provide at least one skill.")
    .max(20, "Too many skills selected."),
  priceFrom: z
    .number()
    .positive("Starting price must be greater than 0.")
    .max(100000, "Starting price is too high."),
  deliveryDays: z
    .number()
    .int()
    .positive("Delivery days must be greater than 0.")
    .max(365, "Delivery days must be realistic."),
});
```

### Task B3: Normalize input before AI generation

Normalize the validated input:

* Trim whitespace.
* Deduplicate skills.
* Remove empty skill values.
* Ensure `priceFrom` and `deliveryDays` are numbers.
* Prevent negative or invalid values.

---

## 3.3 Backend Task Group C: Database Service

### File

`JobDbService.ts`

### Task C1: Implement `rejectSuggestion`

Add a method:

```ts
async rejectSuggestion(id: string, reason: string): Promise<RejectSuggestionResponse>
```

### Task C2: Verify suggestion exists before updating

Before updating the record:

1. Query suggestion by ID.
2. If not found, throw a `404 Not Found` error.
3. If already accepted, reject the update with a `409 Conflict`.
4. If already rejected, return existing rejected state or throw a controlled `409 Conflict`, depending on desired UX.

### Task C3: Update the database

Expected SQL behavior:

```sql
UPDATE AIJobSuggestions
SET Status = 'REJECTED',
    RejectionReason = ?,
    UpdatedAt = CURRENT_TIMESTAMP
WHERE Id = ?;
```

If `RejectionReason` column does not exist yet, add it through a migration or align with the existing schema.

### Task C4: Return updated suggestion

After update, return:

```ts
{
  id,
  status: "REJECTED",
  reason,
  rejectedAt
}
```

---

## 3.4 Backend Task Group D: AI Service Layer

### File

`AiJobService.ts`

### Task D1: Implement `generateServiceDescription`

Add method:

```ts
async generateServiceDescription(input: GenerateServiceInput): Promise<GeneratedServiceDescriptionResponse>
```

### Task D2: Build Gemini prompt

The prompt should instruct the model to generate:

* A premium service title.
* A clear, conversion-focused service description.
* Three packages:

  * Basic
  * Standard
  * Premium
* Package pricing based on `priceFrom`.
* Delivery days based on `deliveryDays`.
* FAQs that reduce buyer hesitation.

### Task D3: Enforce structured JSON output

The AI response should be JSON-only.

Expected structure:

```json
{
  "suggestedTitle": "string",
  "suggestedDescription": "string",
  "packages": [
    {
      "name": "Basic",
      "title": "string",
      "description": "string",
      "price": 100,
      "deliveryDays": 3,
      "features": ["string"]
    }
  ],
  "faqs": [
    {
      "question": "string",
      "answer": "string"
    }
  ]
}
```

### Task D4: Add fallback mock response

If Gemini is unavailable, invalid, or rate-limited, return a deterministic fallback response.

Fallback should still produce:

* Professional title
* Description
* Three packages
* FAQs

This keeps the frontend fully testable without relying on AI availability.

### Task D5: Validate AI output before returning

After AI generation:

1. Parse JSON.
2. Validate output shape.
3. Ensure exactly three packages exist.
4. Ensure packages include `Basic`, `Standard`, `Premium`.
5. Ensure prices and delivery days are valid numbers.
6. Ensure FAQs are non-empty.

---

## 3.5 Backend Task Group E: Controllers

### File

`controllers.ts`

### Task E1: Implement `rejectSuggestionHandler`

Responsibilities:

1. Read `id` from `req.params`.
2. Validate body with `rejectSuggestionSchema`.
3. Call `JobDbService.rejectSuggestion(id, reason)`.
4. Return success response.

Expected response:

```json
{
  "success": true,
  "data": {
    "id": "suggestion-id",
    "status": "REJECTED",
    "reason": "The suggestion does not match my required scope.",
    "rejectedAt": "2026-06-01T10:00:00.000Z"
  }
}
```

### Task E2: Implement error handling

Return appropriate status codes:

| Case                        | Status |
| --------------------------- | ------ |
| Invalid body                | `400`  |
| Suggestion not found        | `404`  |
| Suggestion already accepted | `409`  |
| Internal error              | `500`  |

### Task E3: Implement `generateServiceHandler`

Responsibilities:

1. Validate request body with `generateServiceSchema`.
2. Call `AiJobService.generateServiceDescription`.
3. Return structured generated content.

Expected response:

```json
{
  "success": true,
  "data": {
    "suggestedTitle": "I will build a custom AI chatbot with Python and Gemini",
    "suggestedDescription": "A polished service description...",
    "packages": [],
    "faqs": []
  }
}
```

---

## 3.6 Backend Task Group F: Routes

### File

`routes.ts`

### Task F1: Register rejection endpoint

```ts
router.post(
  "/ai/job-assistant/:id/reject",
  rejectSuggestionHandler
);
```

### Task F2: Register service generator endpoint

```ts
router.post(
  "/ai/service-generator",
  generateServiceHandler
);
```

### Task F3: Confirm API prefix

Ensure final resolved routes are:

```http
POST /api/v1/ai/job-assistant/:id/reject
POST /api/v1/ai/service-generator
```

---

# 4. Frontend Implementation Plan

## 4.1 Frontend Task Group A: Role Switching

### File

`TopNav.tsx`

### Task A1: Add role switch UI

Add a compact switch in the top navigation:

```tsx
Client Profile | Expert Profile
```

or:

```tsx
Switch to Expert Role
```

### Task A2: Define active role type

```ts
type ActiveRole = "CLIENT" | "EXPERT";
```

### Task A3: Pass role change handler

`TopNav` should receive:

```ts
activeRole: ActiveRole;
onRoleChange: (role: ActiveRole) => void;
```

### Task A4: UI requirements

The switch should:

* Be visually visible but not distracting.
* Fit the premium UI style.
* Clearly show active role.
* Avoid full page reload.
* Preserve existing client state if user switches back.

---

## 4.2 Frontend Task Group B: App State Management

### File

`App.tsx`

### Task B1: Add active role state

```ts
const [activeRole, setActiveRole] = useState<ActiveRole>("CLIENT");
```

### Task B2: Conditionally render workspace

```tsx
{activeRole === "CLIENT" ? (
  <ClientJobWorkspace />
) : (
  <AiServiceGeneratorPanel />
)}
```

If the app does not have a separate `ClientJobWorkspace`, keep the existing client UI and only conditionally replace the main editor area.

### Task B3: Preserve client state

When switching from Client to Expert and back:

* Current job draft should not disappear.
* Chat history should remain.
* Suggestion review state should remain.
* Form edits should remain.

### Task B4: Preserve expert state

When switching from Expert to Client and back:

* Expert raw input should remain.
* Selected skills should remain.
* Generated result should remain.
* Loading and error states should be handled safely.

---

## 4.3 Frontend Task Group C: Job Suggestion Rejection

### File

`App.tsx`

### Task C1: Implement `handleRejectSuggestion`

```ts
async function handleRejectSuggestion(suggestionId: string, reason: string) {
  // call backend
}
```

### Task C2: API call

```ts
await fetch(`/api/v1/ai/job-assistant/${suggestionId}/reject`, {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
  },
  body: JSON.stringify({ reason }),
});
```

### Task C3: Handle success

On successful rejection:

* Update suggestion status to `REJECTED`.
* Disable editing of rejected suggestion.
* Add system message to chat history.
* Optionally allow user to start a new suggestion.

Example system message:

```text
This AI suggestion was rejected. Reason: "The scope does not match my actual project requirements."
```

### Task C4: Handle failure

Display friendly error messages:

| Error | UI Message                                 |
| ----- | ------------------------------------------ |
| `400` | Please provide a valid rejection reason.   |
| `404` | This suggestion could not be found.        |
| `409` | This suggestion can no longer be rejected. |
| `500` | Something went wrong. Please try again.    |

---

## 4.4 Frontend Task Group D: Job Edit Form Panel

### File

`JobEditFormPanel.tsx`

### Task D1: Add reject button

Add button next to `Accept Draft`:

```tsx
<button>Reject Suggestion</button>
```

### Task D2: Show rejection reason input

Possible UI approaches:

1. Inline expanding input.
2. Modal dialog.
3. Small confirmation popover.

Recommended: Inline expanding rejection box to keep the flow lightweight.

### Task D3: Validate rejection reason on frontend

Rules:

* Required.
* Minimum 3 characters.
* Maximum 500 characters.
* Trim whitespace before submitting.

### Task D4: Add loading state

When rejection is being submitted:

* Disable `Accept Draft`.
* Disable `Reject Suggestion`.
* Show loading text such as `Rejecting...`.

### Task D5: Add rejected visual state

After rejection:

* Show badge: `Rejected`
* Disable draft editing.
* Hide or disable `Accept Draft`.
* Show rejection reason if available.
* Offer a secondary action: `Start Over` or `Generate Another Suggestion`.

---

# 5. New Expert Service Generator Panel

## 5.1 File

`AiServiceGeneratorPanel.tsx`

## 5.2 Component Responsibilities

This component is responsible for:

* Rendering expert input fields.
* Managing expert service generator form state.
* Calling the backend service generator API.
* Rendering generated AI output.
* Providing copy actions.
* Providing loading, empty, success, and error states.

---

## 5.3 Form State

```ts
type ServiceGeneratorFormState = {
  rawInput: string;
  skills: string[];
  priceFrom: number;
  deliveryDays: number;
};
```

---

## 5.4 Output State

```ts
type GeneratedServiceResult = {
  suggestedTitle: string;
  suggestedDescription: string;
  packages: {
    name: "Basic" | "Standard" | "Premium";
    title: string;
    description: string;
    price: number;
    deliveryDays: number;
    features: string[];
  }[];
  faqs: {
    question: string;
    answer: string;
  }[];
};
```

---

## 5.5 UI Sections

### Section 1: Header

Purpose: Make the expert workspace feel intentional and premium.

Suggested copy:

```text
AI Service Generator
Turn your expertise into a polished, high-converting service profile.
```

### Section 2: Raw Experience Input

Field:

```text
Describe your experience, service, or offer
```

Placeholder:

```text
Example: I build AI chatbots using Python, Gemini, and custom business workflows...
```

### Section 3: Skills Tag Manager

Features:

* Add skill manually.
* Remove skill.
* Show selected skills as tags.
* Prevent duplicate skills.
* Limit to 20 skills.

Example tags:

```text
Python, Gemini, Chatbot Development, Automation, API Integration
```

### Section 4: Pricing and Delivery Inputs

Fields:

```text
Starting price
Estimated delivery days
```

Validation:

* Price must be positive.
* Delivery days must be positive integer.

### Section 5: Generate Button

Button states:

| State   | Label              |
| ------- | ------------------ |
| Default | `Generate Service` |
| Loading | `Generating...`    |
| Success | `Regenerate`       |
| Invalid | Disabled           |

---

## 5.6 Generated Output UI

### Output Block 1: Suggested Title

Show title in a premium card.

Actions:

* Copy title
* Copy title + description

### Output Block 2: Suggested Description

Show formatted paragraph text.

Actions:

* Copy description
* Copy full service profile

### Output Block 3: Package Table

Render three columns:

| Basic | Standard | Premium |
| ----- | -------- | ------- |

Each package should show:

* Package name
* Package title
* Price
* Delivery days
* Description
* Feature list

### Output Block 4: FAQ Section

Render as accordion or clean list.

Each FAQ includes:

* Question
* Answer

### Output Block 5: Copy Actions

Add actions:

* `Copy Title`
* `Copy Description`
* `Copy Packages`
* `Copy Full Profile`
* `Copy to Profile`

If profile persistence does not exist yet, `Copy to Profile` can be a placeholder or disabled with tooltip.

---

# 6. UX States and Edge Cases

## 6.1 Client Rejection Flow States

| State          | Description                                                 |
| -------------- | ----------------------------------------------------------- |
| `IN_REVIEW`    | AI suggestion is visible and can be accepted or rejected.   |
| `REJECTING`    | User submitted rejection reason and request is in progress. |
| `REJECTED`     | Suggestion has been rejected.                               |
| `REJECT_ERROR` | Rejection request failed.                                   |

## 6.2 Expert Generator States

| State        | Description                          |
| ------------ | ------------------------------------ |
| `EMPTY`      | No input or generated result yet.    |
| `READY`      | Form is valid and ready to generate. |
| `GENERATING` | API call is in progress.             |
| `GENERATED`  | AI output is available.              |
| `ERROR`      | Generation failed.                   |

## 6.3 Edge Cases

### Rejection Edge Cases

* User clicks reject without reason.
* User rejects already accepted suggestion.
* Suggestion ID does not exist.
* Backend returns validation error.
* User switches role while rejection is loading.
* Network fails during rejection.

### Service Generator Edge Cases

* Raw input is too short.
* No skills selected.
* Invalid price.
* Invalid delivery days.
* AI returns malformed JSON.
* Gemini is unavailable.
* User switches role during generation.
* Copy-to-clipboard fails.
* Generated packages are missing one of Basic, Standard, Premium.

---

# 7. Visual Design Requirements

## 7.1 Overall Style

The new UI should remain consistent with the current application style:

* Premium
* Clean
* Glassmorphic
* Minimal but informative
* Smooth transitions
* Clear hierarchy
* Strong empty states

## 7.2 Rejection UI Design

The rejection UI should feel controlled and professional.

Recommended elements:

* Subtle warning tone
* `Rejected` badge
* Rejection reason shown in a small muted card
* Disabled accepted state
* Option to generate another suggestion

## 7.3 Expert Workspace Design

The expert workspace should feel like a high-value AI assistant.

Recommended layout:

* Left side: input form
* Right side: generated preview
* Sticky generate button if form is long
* Package table with clear visual separation
* FAQ section below packages
* Copy actions close to generated content

---

# 8. Testing Plan

## 8.1 Backend Unit Tests

### Test reject suggestion validation

Cases:

* Valid reason.
* Empty reason.
* Reason too short.
* Reason too long.

### Test database rejection

Cases:

* Reject existing suggestion.
* Reject missing suggestion.
* Reject already accepted suggestion.
* Reject already rejected suggestion.

### Test service generator validation

Cases:

* Valid service input.
* Missing raw input.
* Empty skills.
* Invalid price.
* Invalid delivery days.

### Test AI output validation

Cases:

* Valid Gemini JSON output.
* Malformed Gemini output.
* Missing packages.
* Missing FAQs.
* Fallback mock response.

---

## 8.2 Backend Integration Tests

### Rejection endpoint

```http
POST /api/v1/ai/job-assistant/:id/reject
```

Verify:

* Returns `200` for valid rejection.
* Returns `400` for invalid body.
* Returns `404` for missing suggestion.
* Returns `409` for invalid suggestion state.
* Updates database correctly.

### Service generator endpoint

```http
POST /api/v1/ai/service-generator
```

Verify:

* Returns `200` for valid input.
* Returns structured generated output.
* Returns `400` for invalid input.
* Uses fallback when AI provider fails.

---

## 8.3 Frontend Manual Tests

### Client rejection flow

1. Generate AI job suggestion.
2. Confirm suggestion appears in review panel.
3. Click `Reject Suggestion`.
4. Try submitting empty reason.
5. Verify validation message.
6. Enter valid reason.
7. Confirm rejection.
8. Verify rejected badge appears.
9. Verify accept button is disabled or hidden.
10. Verify chat system message appears.
11. Refresh app if persistence exists.
12. Verify rejected state remains.

### Expert service generator flow

1. Switch to Expert Profile.
2. Verify Expert workspace appears.
3. Enter raw experience text.
4. Add skills.
5. Enter price.
6. Enter delivery days.
7. Click `Generate Service`.
8. Verify loading state.
9. Verify generated title appears.
10. Verify description appears.
11. Verify Basic / Standard / Premium packages appear.
12. Verify FAQs appear.
13. Test copy buttons.
14. Switch back to Client Profile.
15. Switch again to Expert Profile.
16. Verify generated state is preserved.

---

## 8.4 Build Verification

Run:

```bash
npm run build
```

If the project has separate server and root workspaces:

```bash
cd server
npm run build

cd ..
npm run build
```

Also run linting if available:

```bash
npm run lint
```

---

# 9. Suggested Implementation Order

## Phase 1: Backend Foundation

1. Add validation schemas.
2. Add backend types.
3. Implement `JobDbService.rejectSuggestion`.
4. Implement `AiJobService.generateServiceDescription`.
5. Add fallback mock generator.
6. Implement controllers.
7. Register routes.
8. Test endpoints with manual requests.

## Phase 2: Client Rejection UI

1. Add `handleRejectSuggestion` in `App.tsx`.
2. Add reject button in `JobEditFormPanel.tsx`.
3. Add rejection reason input.
4. Add loading and error states.
5. Add rejected visual state.
6. Add chat system message.
7. Test full rejection flow.

## Phase 3: Role Switching

1. Add `ActiveRole` state in `App.tsx`.
2. Add role switch UI in `TopNav.tsx`.
3. Conditionally render client or expert workspace.
4. Preserve state when switching roles.
5. Test role switching behavior.

## Phase 4: Expert Service Generator UI

1. Create `AiServiceGeneratorPanel.tsx`.
2. Build input form.
3. Build skills tag manager.
4. Build API integration.
5. Build output preview.
6. Build package table.
7. Build FAQ list.
8. Add copy buttons.
9. Add error and empty states.
10. Test complete expert flow.

## Phase 5: Polish and Hardening

1. Improve responsive layout.
2. Add subtle animations.
3. Improve empty states.
4. Improve error messages.
5. Ensure all TypeScript types are strict.
6. Confirm API response shapes match frontend expectations.
7. Run full build verification.
8. Run manual QA checklist.

---

# 10. Acceptance Criteria

## 10.1 AI Job Suggestion Rejection

The feature is complete when:

* Client can reject an AI-generated job suggestion.
* Rejection requires a valid reason.
* Backend persists status as `REJECTED`.
* UI reflects rejected state.
* Chat history shows a system message.
* Accepted suggestions cannot be rejected.
* Invalid suggestion IDs are handled gracefully.
* Build passes without TypeScript errors.

---

## 10.2 AI Service Generator

The feature is complete when:

* User can switch to Expert Profile.
* Expert workspace is rendered.
* Expert can enter raw service information.
* Expert can add skills.
* Expert can set price and delivery days.
* Frontend calls the service generator API.
* Backend returns structured AI-generated content.
* UI displays title, description, packages, and FAQs.
* Copy-to-clipboard actions work.
* Fallback mock works when AI provider fails.
* Build passes without TypeScript errors.

---

## 10.3 Role Switching

The feature is complete when:

* TopNav includes a clear role switch.
* Client Profile shows the existing job assistant workspace.
* Expert Profile shows the new service generator workspace.
* Switching roles does not destroy existing state.
* UI remains visually consistent across both modes.

---

# 11. Quality Bar

The implementation should not only satisfy the API specification. It should also feel like a polished product feature.

A high-quality implementation should have:

* Clear state transitions.
* Strong validation.
* Helpful error messages.
* Consistent UI language.
* Premium visual hierarchy.
* Reliable fallback behavior.
* Type-safe contracts.
* Database state integrity.
* No broken flows when users switch roles.
* No dependency on AI availability for basic testing.

---

# 12. Final Deliverable

The final deliverable should include:

1. Backend endpoint for rejecting AI job suggestions.
2. Backend endpoint for generating expert service descriptions.
3. Database update logic for rejected suggestions.
4. AI service generation logic with Gemini and fallback mock.
5. Frontend rejection button and rejected-state UI.
6. Expert role switch in TopNav.
7. New `AiServiceGeneratorPanel.tsx`.
8. Generated service output preview.
9. Copy-to-clipboard support.
10. Passing build checks.
11. Manual QA verification for both client and expert flows.
