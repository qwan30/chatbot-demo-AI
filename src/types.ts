export interface ChatMessage {
  id: string;
  role: "user" | "assistant" | "system";
  content: string;
  createdAt: string;
  status?: "sending" | "sent" | "failed";
  isUpdateBadge?: boolean;
}

export interface SuggestedMilestone {
  id?: string;
  title: string;
  description?: string | null;
  amount?: number | null; // percentage e.g. 20, 50, etc.
  dueDays?: number | null;
  acceptanceCriteria?: string | null;
  orderIndex: number;
}

export interface ClarifyingQuestionOption {
  value: string;
  label: string;
}

export interface ClarifyingQuestion {
  question: string;
  options: ClarifyingQuestionOption[];
}

export interface AiJobSuggestionViewModel {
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
  suggestedMilestones: SuggestedMilestone[];
  clarifyingQuestions: (string | ClarifyingQuestion)[];
  clarifyingAnswers: string[];
  riskWarnings: string[];
  aiModel?: string | null;
  status: "GENERATED" | "ACCEPTED" | "REJECTED" | "FAILED";
  rejectionReason?: string | null;
  createdAt: string;
}

export type AiJobAssistantPageState =
  | "EMPTY"
  | "GENERATING"
  | "GENERATED"
  | "REFINING"
  | "DETAIL_VIEWING"
  | "ACCEPTING"
  | "DRAFT_CREATED"
  | "PUBLISHING"
  | "PUBLISHED"
  | "REJECTED"
  | "ERROR";

export type PreviewSectionKey =
  | "jobSummary"
  | "scopeDelivery"
  | "aiReviewNotes"
  | "suggestedMilestones";

export interface AiJobAssistantUiState {
  expandedSections: PreviewSectionKey[];
  activeDrawer: null | "originalInput" | "aiReviewNotes" | "milestones";
  changedSections: PreviewSectionKey[];
  currentStep: "AI_DRAFT" | "REVIEW" | "ACCEPT" | "PUBLISH";
}

export interface ChatSession {
  id: string;
  title: string;
  status: "active" | "draft_created" | "published";
  lastMessageAt: string;
  messageCount: number;
  suggestionId: string | null;
  isPinned?: boolean;
}
