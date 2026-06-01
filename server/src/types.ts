export interface ChatMessage {
  id: string;
  role: "user" | "assistant" | "system";
  content: string;
  createdAt: string;
  status?: "sending" | "sent" | "failed";
}

export interface SuggestedMilestone {
  title: string;
  description?: string | null;
  amount?: number | null;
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

export interface JobPost {
  id: string;
  clientId: string;
  title: string;
  description: string;
  businessDomain: string | null;
  expectedOutcome: string | null;
  budgetType: "FIXED" | "HOURLY";
  budgetMin: number | null;
  budgetMax: number | null;
  currency: string;
  timelineDays: number | null;
  experienceLevel: string | null;
  status: "DRAFT" | "OPEN" | "CLOSED";
  createdAt: string;
  publishedAt: string | null;
}
