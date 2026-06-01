-- Schema migration 002 — App Tables (PostgreSQL Compatible Version)
-- Establishes tables for Users, Profiles, Categories, Skills, Job Posts, Suggestions, Recommendation, and others.

-- Drop existing tables if they exist
DROP TABLE IF EXISTS "DisputeEvidence" CASCADE;
DROP TABLE IF EXISTS "Disputes" CASCADE;
DROP TABLE IF EXISTS "Reviews" CASCADE;
DROP TABLE IF EXISTS "Messages" CASCADE;
DROP TABLE IF EXISTS "Conversations" CASCADE;
DROP TABLE IF EXISTS "WalletTransactions" CASCADE;
DROP TABLE IF EXISTS "Payments" CASCADE;
DROP TABLE IF EXISTS "Deliverables" CASCADE;
DROP TABLE IF EXISTS "Milestones" CASCADE;
DROP TABLE IF EXISTS "Projects" CASCADE;
DROP TABLE IF EXISTS "ProposalMilestones" CASCADE;
DROP TABLE IF EXISTS "Proposals" CASCADE;
DROP TABLE IF EXISTS "RecommendationResults" CASCADE;
DROP TABLE IF EXISTS "AIJobSuggestions" CASCADE;
DROP TABLE IF EXISTS "JobMilestones" CASCADE;
DROP TABLE IF EXISTS "JobSkills" CASCADE;
DROP TABLE IF EXISTS "JobPosts" CASCADE;
DROP TABLE IF EXISTS "ExpertSkills" CASCADE;
DROP TABLE IF EXISTS "Skills" CASCADE;
DROP TABLE IF EXISTS "Categories" CASCADE;
DROP TABLE IF EXISTS "Wallets" CASCADE;
DROP TABLE IF EXISTS "ExpertProfiles" CASCADE;
DROP TABLE IF EXISTS "ClientProfiles" CASCADE;
DROP TABLE IF EXISTS "Users" CASCADE;

-- 1. Users
CREATE TABLE "Users" (
    "Id" TEXT NOT NULL PRIMARY KEY,
    "Email" TEXT NOT NULL UNIQUE,
    "PasswordHash" TEXT NOT NULL,
    "FullName" TEXT NOT NULL,
    "AvatarUrl" TEXT NULL,
    "Phone" TEXT NULL,
    "Role" TEXT NOT NULL CHECK ("Role" IN ('CLIENT', 'EXPERT', 'ADMIN')),
    "Status" TEXT NOT NULL DEFAULT 'ACTIVE' CHECK ("Status" IN ('ACTIVE', 'SUSPENDED', 'DELETED')),
    "CreatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "UpdatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "LastLoginAt" TIMESTAMP WITH TIME ZONE NULL
);

-- 2. Client Profiles
CREATE TABLE "ClientProfiles" (
    "Id" TEXT NOT NULL PRIMARY KEY,
    "UserId" TEXT NOT NULL UNIQUE REFERENCES "Users"("Id") ON DELETE CASCADE,
    "CompanyName" TEXT NULL,
    "Industry" TEXT NULL,
    "CompanySize" TEXT NULL,
    "Website" TEXT NULL,
    "Description" TEXT NULL,
    "CreatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "UpdatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 3. Expert Profiles
CREATE TABLE "ExpertProfiles" (
    "Id" TEXT NOT NULL PRIMARY KEY,
    "UserId" TEXT NOT NULL UNIQUE REFERENCES "Users"("Id") ON DELETE CASCADE,
    "Title" TEXT NULL,
    "Bio" TEXT NULL,
    "HourlyRate" DOUBLE PRECISION NULL CHECK ("HourlyRate" IS NULL OR "HourlyRate" >= 0),
    "ExperienceYears" INTEGER NOT NULL DEFAULT 0 CHECK ("ExperienceYears" >= 0),
    "AvailabilityStatus" TEXT NULL,
    "RatingAvg" DOUBLE PRECISION NOT NULL DEFAULT 0 CHECK ("RatingAvg" >= 0 AND "RatingAvg" <= 5),
    "CompletedProjects" INTEGER NOT NULL DEFAULT 0 CHECK ("CompletedProjects" >= 0),
    "SuccessRate" DOUBLE PRECISION NOT NULL DEFAULT 0 CHECK ("SuccessRate" >= 0 AND "SuccessRate" <= 100),
    "ResponseTimeMinutes" INTEGER NULL,
    "ServicePackagesJson" TEXT NULL,
    "ServiceFaqsJson" TEXT NULL,
    "CreatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "UpdatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 4. Categories
CREATE TABLE "Categories" (
    "Id" TEXT NOT NULL PRIMARY KEY,
    "Name" TEXT NOT NULL UNIQUE,
    "Description" TEXT NULL,
    "ParentId" TEXT NULL REFERENCES "Categories"("Id") ON DELETE SET NULL,
    "CreatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 5. Skills
CREATE TABLE "Skills" (
    "Id" TEXT NOT NULL PRIMARY KEY,
    "Name" TEXT NOT NULL UNIQUE,
    "CategoryId" TEXT NULL REFERENCES "Categories"("Id") ON DELETE SET NULL,
    "CreatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 6. Expert Skills mapping
CREATE TABLE "ExpertSkills" (
    "Id" TEXT NOT NULL PRIMARY KEY,
    "ExpertId" TEXT NOT NULL REFERENCES "Users"("Id") ON DELETE CASCADE,
    "SkillId" TEXT NOT NULL REFERENCES "Skills"("Id") ON DELETE CASCADE,
    "Level" TEXT NOT NULL DEFAULT 'INTERMEDIATE' CHECK ("Level" IN ('BEGINNER', 'INTERMEDIATE', 'ADVANCED', 'EXPERT')),
    "YearsExperience" INTEGER NOT NULL DEFAULT 0 CHECK ("YearsExperience" >= 0),
    "CreatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE ("ExpertId", "SkillId")
);

-- 7. Job Posts
CREATE TABLE "JobPosts" (
    "Id" TEXT NOT NULL PRIMARY KEY,
    "ClientId" TEXT NOT NULL REFERENCES "Users"("Id") ON DELETE CASCADE,
    "CategoryId" TEXT NULL REFERENCES "Categories"("Id") ON DELETE SET NULL,
    "Title" TEXT NOT NULL,
    "OriginalDescription" TEXT NOT NULL,
    "OfficialDescription" TEXT NULL,
    "BusinessDomain" TEXT NULL,
    "ExpectedOutcome" TEXT NULL,
    "BudgetType" TEXT NOT NULL DEFAULT 'FIXED' CHECK ("BudgetType" IN ('FIXED', 'HOURLY')),
    "BudgetMin" DOUBLE PRECISION NULL,
    "BudgetMax" DOUBLE PRECISION NULL,
    "Currency" TEXT NOT NULL DEFAULT 'USD',
    "TimelineDays" INTEGER NULL,
    "Deadline" TEXT NULL,
    "ExperienceLevel" TEXT NULL,
    "Status" TEXT NOT NULL DEFAULT 'DRAFT' CHECK ("Status" IN ('DRAFT', 'OPEN', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED', 'CLOSED')),
    "Visibility" TEXT NOT NULL DEFAULT 'PUBLIC',
    "PublishedAt" TEXT NULL,
    "CreatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "UpdatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CHECK ("BudgetMin" IS NULL OR "BudgetMax" IS NULL OR "BudgetMin" <= "BudgetMax")
);

-- 8. Job Skills mapping
CREATE TABLE "JobSkills" (
    "Id" TEXT NOT NULL PRIMARY KEY,
    "JobId" TEXT NOT NULL REFERENCES "JobPosts"("Id") ON DELETE CASCADE,
    "SkillId" TEXT NOT NULL REFERENCES "Skills"("Id") ON DELETE CASCADE,
    "IsRequired" INTEGER NOT NULL DEFAULT 1 CHECK ("IsRequired" IN (0, 1)),
    UNIQUE ("JobId", "SkillId")
);

-- 8b. Job Milestones helper table
CREATE TABLE "JobMilestones" (
    "Id" TEXT NOT NULL PRIMARY KEY,
    "JobId" TEXT NOT NULL REFERENCES "JobPosts"("Id") ON DELETE CASCADE,
    "Title" TEXT NOT NULL,
    "Description" TEXT NULL,
    "Amount" DOUBLE PRECISION NULL,
    "DueDays" INTEGER NULL,
    "AcceptanceCriteria" TEXT NULL,
    "OrderIndex" INTEGER NOT NULL
);

-- 9. AI Job Suggestions
CREATE TABLE "AIJobSuggestions" (
    "Id" TEXT NOT NULL PRIMARY KEY,
    "JobId" TEXT NULL REFERENCES "JobPosts"("Id") ON DELETE SET NULL,
    "ClientId" TEXT NOT NULL REFERENCES "Users"("Id") ON DELETE CASCADE,
    "RawInput" TEXT NOT NULL,
    "SuggestedTitle" TEXT NULL,
    "SuggestedDescription" TEXT NULL,
    "SuggestedBudgetMin" DOUBLE PRECISION NULL,
    "SuggestedBudgetMax" DOUBLE PRECISION NULL,
    "SuggestedTimelineDays" INTEGER NULL,
    "SuggestedBudgetType" TEXT NOT NULL DEFAULT 'FIXED' CHECK ("SuggestedBudgetType" IN ('FIXED', 'HOURLY')),
    "SuggestedExperienceLevel" TEXT NULL,
    "SuggestedBusinessDomain" TEXT NULL,
    "SuggestedExpectedOutcome" TEXT NULL,
    "SuggestedSkillsJson" TEXT NULL,
    "SuggestedMilestonesJson" TEXT NULL,
    "ClarifyingQuestionsJson" TEXT NULL,
    "ClarifyingAnswersJson" TEXT NULL,
    "RiskWarningsJson" TEXT NULL,
    "AIModel" TEXT NULL,
    "Status" TEXT NOT NULL DEFAULT 'GENERATED' CHECK ("Status" IN ('GENERATED', 'ACCEPTED', 'REJECTED', 'FAILED')),
    "RejectionReason" TEXT NULL,
    "CreatedAt" TEXT NOT NULL
);

-- 10. Recommendation Results
CREATE TABLE "RecommendationResults" (
    "Id" TEXT NOT NULL PRIMARY KEY,
    "JobId" TEXT NOT NULL REFERENCES "JobPosts"("Id") ON DELETE CASCADE,
    "ExpertId" TEXT NOT NULL REFERENCES "Users"("Id") ON DELETE CASCADE,
    "TotalScore" DOUBLE PRECISION NOT NULL DEFAULT 0 CHECK ("TotalScore" >= 0 AND "TotalScore" <= 100),
    "Explanation" TEXT NULL,
    "CreatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE ("JobId", "ExpertId")
);

-- 11. Proposals
CREATE TABLE "Proposals" (
    "Id" TEXT NOT NULL PRIMARY KEY,
    "JobId" TEXT NOT NULL REFERENCES "JobPosts"("Id") ON DELETE CASCADE,
    "ExpertId" TEXT NOT NULL REFERENCES "Users"("Id") ON DELETE CASCADE,
    "CoverLetter" TEXT NOT NULL,
    "ProposedBudget" DOUBLE PRECISION NOT NULL CHECK ("ProposedBudget" >= 0),
    "ProposedTimelineDays" INTEGER NULL,
    "Currency" TEXT NOT NULL DEFAULT 'USD',
    "Status" TEXT NOT NULL DEFAULT 'SUBMITTED' CHECK ("Status" IN ('SUBMITTED', 'SHORTLISTED', 'ACCEPTED', 'REJECTED', 'WITHDRAWN')),
    "SubmittedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "UpdatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "WithdrawnAt" TIMESTAMP WITH TIME ZONE NULL,
    UNIQUE ("JobId", "ExpertId")
);

-- 12. Proposal Milestones
CREATE TABLE "ProposalMilestones" (
    "Id" TEXT NOT NULL PRIMARY KEY,
    "ProposalId" TEXT NOT NULL REFERENCES "Proposals"("Id") ON DELETE CASCADE,
    "Title" TEXT NOT NULL,
    "Description" TEXT NULL,
    "Amount" DOUBLE PRECISION NULL CHECK ("Amount" IS NULL OR "Amount" >= 0),
    "DueDays" INTEGER NULL,
    "AcceptanceCriteria" TEXT NULL,
    "OrderIndex" INTEGER NOT NULL DEFAULT 0,
    "CreatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 13. Projects
CREATE TABLE "Projects" (
    "Id" TEXT NOT NULL PRIMARY KEY,
    "JobId" TEXT NOT NULL UNIQUE REFERENCES "JobPosts"("Id") ON DELETE RESTRICT,
    "AcceptedProposalId" TEXT NOT NULL UNIQUE REFERENCES "Proposals"("Id") ON DELETE RESTRICT,
    "ClientId" TEXT NOT NULL REFERENCES "Users"("Id") ON DELETE RESTRICT,
    "ExpertId" TEXT NOT NULL REFERENCES "Users"("Id") ON DELETE RESTRICT,
    "Title" TEXT NOT NULL,
    "Description" TEXT NULL,
    "TotalBudget" DOUBLE PRECISION NULL CHECK ("TotalBudget" IS NULL OR "TotalBudget" >= 0),
    "Currency" TEXT NOT NULL DEFAULT 'USD',
    "Status" TEXT NOT NULL DEFAULT 'PENDING_PAYMENT' CHECK ("Status" IN ('PENDING_PAYMENT', 'ACTIVE', 'IN_REVIEW', 'DISPUTED', 'COMPLETED', 'CANCELLED')),
    "StartDate" TEXT NULL,
    "EndDate" TEXT NULL,
    "CompletedAt" TEXT NULL,
    "CancelledAt" TEXT NULL,
    "CreatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "UpdatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 14. Milestones
CREATE TABLE "Milestones" (
    "Id" TEXT NOT NULL PRIMARY KEY,
    "ProjectId" TEXT NOT NULL REFERENCES "Projects"("Id") ON DELETE CASCADE,
    "Title" TEXT NOT NULL,
    "Description" TEXT NULL,
    "AcceptanceCriteria" TEXT NULL,
    "Amount" DOUBLE PRECISION NOT NULL CHECK ("Amount" >= 0),
    "Currency" TEXT NOT NULL DEFAULT 'USD',
    "DueDate" TEXT NULL,
    "OrderIndex" INTEGER NOT NULL DEFAULT 0,
    "Status" TEXT NOT NULL DEFAULT 'CREATED' CHECK ("Status" IN ('CREATED', 'FUNDED', 'IN_PROGRESS', 'SUBMITTED', 'REVISION_REQUESTED', 'APPROVED', 'DISPUTED', 'PAID', 'REFUNDED')),
    "FundedAt" TEXT NULL,
    "SubmittedAt" TEXT NULL,
    "ApprovedAt" TEXT NULL,
    "PaidAt" TEXT NULL,
    "CreatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "UpdatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 15. Deliverables
CREATE TABLE "Deliverables" (
    "Id" TEXT NOT NULL PRIMARY KEY,
    "MilestoneId" TEXT NOT NULL REFERENCES "Milestones"("Id") ON DELETE CASCADE,
    "ExpertId" TEXT NOT NULL REFERENCES "Users"("Id") ON DELETE CASCADE,
    "Description" TEXT NULL,
    "FileUrl" TEXT NULL,
    "DemoUrl" TEXT NULL,
    "SourceCodeUrl" TEXT NULL,
    "Note" TEXT NULL,
    "RevisionNumber" INTEGER NOT NULL DEFAULT 1 CHECK ("RevisionNumber" >= 1),
    "Status" TEXT NOT NULL DEFAULT 'SUBMITTED' CHECK ("Status" IN ('SUBMITTED', 'APPROVED', 'REVISION_REQUESTED', 'REJECTED')),
    "SubmittedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "ReviewedAt" TIMESTAMP WITH TIME ZONE NULL,
    "CreatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "UpdatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 16. Wallets
CREATE TABLE "Wallets" (
    "Id" TEXT NOT NULL PRIMARY KEY,
    "UserId" TEXT NOT NULL UNIQUE REFERENCES "Users"("Id") ON DELETE CASCADE,
    "AvailableBalance" DOUBLE PRECISION NOT NULL DEFAULT 0 CHECK ("AvailableBalance" >= 0),
    "HeldBalance" DOUBLE PRECISION NOT NULL DEFAULT 0 CHECK ("HeldBalance" >= 0),
    "TotalEarned" DOUBLE PRECISION NOT NULL DEFAULT 0 CHECK ("TotalEarned" >= 0),
    "Currency" TEXT NOT NULL DEFAULT 'USD',
    "CreatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "UpdatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 17. Payments
CREATE TABLE "Payments" (
    "Id" TEXT NOT NULL PRIMARY KEY,
    "ProjectId" TEXT NOT NULL REFERENCES "Projects"("Id") ON DELETE CASCADE,
    "MilestoneId" TEXT NOT NULL UNIQUE REFERENCES "Milestones"("Id") ON DELETE CASCADE,
    "PayerId" TEXT NOT NULL REFERENCES "Users"("Id") ON DELETE CASCADE,
    "PayeeId" TEXT NOT NULL REFERENCES "Users"("Id") ON DELETE CASCADE,
    "Amount" DOUBLE PRECISION NOT NULL CHECK ("Amount" >= 0),
    "Currency" TEXT NOT NULL DEFAULT 'USD',
    "Status" TEXT NOT NULL DEFAULT 'PENDING' CHECK ("Status" IN ('PENDING', 'HELD', 'RELEASED', 'REFUNDED', 'FROZEN', 'FAILED', 'PARTIALLY_RELEASED')),
    "HeldAt" TEXT NULL,
    "ReleasedAt" TEXT NULL,
    "RefundedAt" TEXT NULL,
    "FrozenAt" TEXT NULL,
    "CreatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "UpdatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 18. Wallet Transactions
CREATE TABLE "WalletTransactions" (
    "Id" TEXT NOT NULL PRIMARY KEY,
    "WalletId" TEXT NOT NULL REFERENCES "Wallets"("Id") ON DELETE CASCADE,
    "PaymentId" TEXT NULL REFERENCES "Payments"("Id") ON DELETE SET NULL,
    "UserId" TEXT NOT NULL REFERENCES "Users"("Id") ON DELETE CASCADE,
    "Type" TEXT NOT NULL CHECK ("Type" IN ('DEMO_DEPOSIT', 'ESCROW_HOLD', 'PAYMENT_RELEASE', 'REFUND', 'WITHDRAWAL_REQUEST', 'WITHDRAWAL_COMPLETED')),
    "Direction" TEXT NOT NULL CHECK ("Direction" IN ('CREDIT', 'DEBIT')),
    "Amount" DOUBLE PRECISION NOT NULL CHECK ("Amount" >= 0),
    "BalanceBefore" DOUBLE PRECISION NULL,
    "BalanceAfter" DOUBLE PRECISION NULL,
    "Description" TEXT NULL,
    "CreatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 19. Conversations
CREATE TABLE "Conversations" (
    "Id" TEXT NOT NULL PRIMARY KEY,
    "ProjectId" TEXT NULL REFERENCES "Projects"("Id") ON DELETE CASCADE,
    "JobId" TEXT NULL REFERENCES "JobPosts"("Id") ON DELETE CASCADE,
    "ClientId" TEXT NOT NULL REFERENCES "Users"("Id") ON DELETE CASCADE,
    "ExpertId" TEXT NOT NULL REFERENCES "Users"("Id") ON DELETE CASCADE,
    "CreatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "UpdatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 20. Messages
CREATE TABLE "Messages" (
    "Id" TEXT NOT NULL PRIMARY KEY,
    "ConversationId" TEXT NOT NULL REFERENCES "Conversations"("Id") ON DELETE CASCADE,
    "SenderId" TEXT NOT NULL REFERENCES "Users"("Id") ON DELETE CASCADE,
    "Content" TEXT NULL,
    "AttachmentUrl" TEXT NULL,
    "IsRead" INTEGER NOT NULL DEFAULT 0 CHECK ("IsRead" IN (0, 1)),
    "CreatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "ReadAt" TIMESTAMP WITH TIME ZONE NULL
);

-- 21. Reviews
CREATE TABLE "Reviews" (
    "Id" TEXT NOT NULL PRIMARY KEY,
    "ProjectId" TEXT NOT NULL REFERENCES "Projects"("Id") ON DELETE CASCADE,
    "ReviewerId" TEXT NOT NULL REFERENCES "Users"("Id") ON DELETE CASCADE,
    "RevieweeId" TEXT NOT NULL REFERENCES "Users"("Id") ON DELETE CASCADE,
    "Rating" INTEGER NOT NULL CHECK ("Rating" BETWEEN 1 AND 5),
    "Comment" TEXT NULL,
    "CommunicationRating" INTEGER NULL CHECK ("CommunicationRating" BETWEEN 1 AND 5),
    "QualityRating" INTEGER NULL CHECK ("QualityRating" BETWEEN 1 AND 5),
    "DeadlineRating" INTEGER NULL CHECK ("DeadlineRating" BETWEEN 1 AND 5),
    "RequirementClarityRating" INTEGER NULL CHECK ("RequirementClarityRating" BETWEEN 1 AND 5),
    "CreatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "UpdatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE ("ProjectId", "ReviewerId", "RevieweeId"),
    CHECK ("ReviewerId" <> "RevieweeId")
);

-- 22. Disputes
CREATE TABLE "Disputes" (
    "Id" TEXT NOT NULL PRIMARY KEY,
    "ProjectId" TEXT NOT NULL REFERENCES "Projects"("Id") ON DELETE CASCADE,
    "MilestoneId" TEXT NOT NULL REFERENCES "Milestones"("Id") ON DELETE CASCADE,
    "PaymentId" TEXT NOT NULL REFERENCES "Payments"("Id") ON DELETE CASCADE,
    "OpenedBy" TEXT NOT NULL REFERENCES "Users"("Id") ON DELETE CASCADE,
    "AgainstUserId" TEXT NULL REFERENCES "Users"("Id") ON DELETE CASCADE,
    "Reason" TEXT NOT NULL,
    "Description" TEXT NULL,
    "Status" TEXT NOT NULL DEFAULT 'OPEN' CHECK ("Status" IN ('OPEN', 'UNDER_REVIEW', 'RESOLVED', 'CLOSED')),
    "AdminId" TEXT NULL REFERENCES "Users"("Id") ON DELETE SET NULL,
    "ResolutionType" TEXT NULL CHECK ("ResolutionType" IS NULL OR "ResolutionType" IN ('RELEASE_TO_EXPERT', 'REFUND_TO_CLIENT', 'SPLIT_PAYMENT', 'REQUEST_REVISION')),
    "ResolutionNote" TEXT NULL,
    "ResolvedAt" TIMESTAMP WITH TIME ZONE NULL,
    "CreatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "UpdatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 23. Dispute Evidence
CREATE TABLE "DisputeEvidence" (
    "Id" TEXT NOT NULL PRIMARY KEY,
    "DisputeId" TEXT NOT NULL REFERENCES "Disputes"("Id") ON DELETE CASCADE,
    "SubmittedBy" TEXT NOT NULL REFERENCES "Users"("Id") ON DELETE CASCADE,
    "Content" TEXT NULL,
    "FileUrl" TEXT NULL,
    "CreatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Create Indexes for performance
CREATE INDEX "IX_Users_Role" ON "Users"("Role");
CREATE INDEX "IX_Users_Status" ON "Users"("Status");

CREATE INDEX "IX_JobPosts_ClientId" ON "JobPosts"("ClientId");
CREATE INDEX "IX_JobPosts_Status" ON "JobPosts"("Status");
CREATE INDEX "IX_JobPosts_CategoryId" ON "JobPosts"("CategoryId");

CREATE INDEX "IX_Proposals_JobId" ON "Proposals"("JobId");
CREATE INDEX "IX_Proposals_ExpertId" ON "Proposals"("ExpertId");
CREATE INDEX "IX_Proposals_Status" ON "Proposals"("Status");

CREATE INDEX "IX_Projects_ClientId" ON "Projects"("ClientId");
CREATE INDEX "IX_Projects_ExpertId" ON "Projects"("ExpertId");
CREATE INDEX "IX_Projects_Status" ON "Projects"("Status");

CREATE INDEX "IX_Milestones_ProjectId" ON "Milestones"("ProjectId");
CREATE INDEX "IX_Milestones_Status" ON "Milestones"("Status");

CREATE INDEX "IX_Payments_ProjectId" ON "Payments"("ProjectId");
CREATE INDEX "IX_Payments_Status" ON "Payments"("Status");

CREATE INDEX "IX_Deliverables_MilestoneId" ON "Deliverables"("MilestoneId");

CREATE INDEX "IX_Reviews_RevieweeId" ON "Reviews"("RevieweeId");

CREATE INDEX "IX_Disputes_Status" ON "Disputes"("Status");
CREATE INDEX "IX_Disputes_ProjectId" ON "Disputes"("ProjectId");

CREATE INDEX "IX_Messages_ConversationId" ON "Messages"("ConversationId");

CREATE INDEX "IX_RecommendationResults_JobId" ON "RecommendationResults"("JobId");
CREATE INDEX "IX_RecommendationResults_ExpertId" ON "RecommendationResults"("ExpertId");
CREATE INDEX "IX_RecommendationResults_TotalScore" ON "RecommendationResults"("TotalScore");


-- =========================================================
-- SEED DATA
-- =========================================================

-- Seed Categories
INSERT INTO "Categories" ("Id", "Name", "Description") VALUES
('c0000000-0000-0000-0000-000000000001', 'Chatbot', 'AI chatbot development and integration'),
('c0000000-0000-0000-0000-000000000002', 'RAG', 'Retrieval-Augmented Generation applications'),
('c0000000-0000-0000-0000-000000000003', 'OCR', 'Document extraction and recognition'),
('c0000000-0000-0000-0000-000000000004', 'AI Automation', 'AI workflow automation'),
('c0000000-0000-0000-0000-000000000005', 'Data Analysis', 'AI-powered data analysis'),
('c0000000-0000-0000-0000-000000000006', 'AI Agent', 'Autonomous AI agent systems')
ON CONFLICT ("Id") DO NOTHING;

-- Seed Skills
INSERT INTO "Skills" ("Id", "Name", "CategoryId") VALUES
('s0000000-0000-0000-0000-000000000001', 'Python', 'c0000000-0000-0000-0000-000000000004'),
('s0000000-0000-0000-0000-000000000002', 'OpenAI API', 'c0000000-0000-0000-0000-000000000001'),
('s0000000-0000-0000-0000-000000000003', 'Gemini API', 'c0000000-0000-0000-0000-000000000001'),
('s0000000-0000-0000-0000-000000000004', 'RAG', 'c0000000-0000-0000-0000-000000000002'),
('s0000000-0000-0000-0000-000000000005', 'Vector Database', 'c0000000-0000-0000-0000-000000000002'),
('s0000000-0000-0000-0000-000000000006', 'LangChain', 'c0000000-0000-0000-0000-000000000004'),
('s0000000-0000-0000-0000-000000000007', 'Chatbot', 'c0000000-0000-0000-0000-000000000001'),
('s0000000-0000-0000-0000-000000000008', 'OCR', 'c0000000-0000-0000-0000-000000000003'),
('s0000000-0000-0000-0000-000000000009', 'FastAPI', 'c0000000-0000-0000-0000-000000000004'),
('s0000000-0000-0000-0000-000000000010', 'React', 'c0000000-0000-0000-0000-000000000004'),
('s0000000-0000-0000-0000-000000000011', 'Node.js', 'c0000000-0000-0000-0000-000000000004'),
('s0000000-0000-0000-0000-000000000012', 'SQL Server', 'c0000000-0000-0000-0000-000000000005'),
('s0000000-0000-0000-0000-000000000013', 'Prompt Engineering', 'c0000000-0000-0000-0000-000000000006'),
('s0000000-0000-0000-0000-000000000014', 'Automation Workflow', 'c0000000-0000-0000-0000-000000000004')
ON CONFLICT ("Id") DO NOTHING;

-- Seed Users
INSERT INTO "Users" ("Id", "Email", "PasswordHash", "FullName", "Role") VALUES
('9a6d71b3-4621-4228-a53d-d419a4e0c46b', 'client@test.com', '$2b$10$demo_hash_client_123', 'Demo Client', 'CLIENT'),
('8f4b23d9-a720-4e56-b09e-711fb45a49c2', 'expert@test.com', '$2b$10$demo_hash_expert_123', 'Demo Expert', 'EXPERT'),
('c03b1234-5678-4321-abcd-ef0123456789', 'admin@test.com', '$2b$10$demo_hash_admin_123', 'Demo Admin', 'ADMIN')
ON CONFLICT ("Id") DO NOTHING;

-- Seed Client Profile
INSERT INTO "ClientProfiles" ("Id", "UserId", "CompanyName", "Industry", "CompanySize", "Website", "Description") VALUES
('cp000000-0000-0000-0000-000000000001', '9a6d71b3-4621-4228-a53d-d419a4e0c46b', 'Beauty Shop Demo', 'E-commerce', '1-10', 'https://example.com', 'Small e-commerce shop selling cosmetic products')
ON CONFLICT ("Id") DO NOTHING;

-- Seed Expert Profile
INSERT INTO "ExpertProfiles" ("Id", "UserId", "Title", "Bio", "HourlyRate", "ExperienceYears", "AvailabilityStatus", "RatingAvg", "CompletedProjects", "SuccessRate", "ResponseTimeMinutes") VALUES
('ep000000-0000-0000-0000-000000000001', '8f4b23d9-a720-4e56-b09e-711fb45a49c2', 'AI Chatbot & RAG Developer', 'I build AI chatbots, RAG systems, and automation workflows.', 25.00, 3, 'AVAILABLE', 4.8, 12, 95.0, 120)
ON CONFLICT ("Id") DO NOTHING;

-- Seed Extra Expert Profiles for richer matching experience
INSERT INTO "Users" ("Id", "Email", "PasswordHash", "FullName", "Role") VALUES
('d2222222-2222-2222-2222-222222222222', 'ocr_expert@test.com', 'ocr_hash', 'Nguyễn Văn OCR', 'EXPERT')
ON CONFLICT ("Id") DO NOTHING;

INSERT INTO "ExpertProfiles" ("Id", "UserId", "Title", "Bio", "HourlyRate", "ExperienceYears", "AvailabilityStatus", "RatingAvg", "CompletedProjects", "SuccessRate") VALUES
('ep000000-0000-0000-0000-000000000002', 'd2222222-2222-2222-2222-222222222222', 'OCR & Deep Learning Expert', 'Specialized in document understanding, Tesseract, OCR systems.', 40.00, 5, 'AVAILABLE', 4.9, 18, 98.0)
ON CONFLICT ("Id") DO NOTHING;

INSERT INTO "Users" ("Id", "Email", "PasswordHash", "FullName", "Role") VALUES
('d3333333-3333-3333-3333-333333333333', 'junior@test.com', 'junior_hash', 'Trần Học Việc', 'EXPERT')
ON CONFLICT ("Id") DO NOTHING;

INSERT INTO "ExpertProfiles" ("Id", "UserId", "Title", "Bio", "HourlyRate", "ExperienceYears", "AvailabilityStatus", "RatingAvg", "CompletedProjects", "SuccessRate") VALUES
('ep000000-0000-0000-0000-000000000003', 'd3333333-3333-3333-3333-333333333333', 'Junior Node.js/Python Developer', 'Fresh developer eager to build chatbots and automate simple things.', 15.00, 1, 'AVAILABLE', 4.2, 2, 80.0)
ON CONFLICT ("Id") DO NOTHING;

-- Seed Expert Skills
INSERT INTO "ExpertSkills" ("Id", "ExpertId", "SkillId", "Level", "YearsExperience") VALUES
('es000000-0000-0000-0000-000000000001', '8f4b23d9-a720-4e56-b09e-711fb45a49c2', 's0000000-0000-0000-0000-000000000002', 'EXPERT', 3),
('es000000-0000-0000-0000-000000000003', '8f4b23d9-a720-4e56-b09e-711fb45a49c2', 's0000000-0000-0000-0000-000000000003', 'ADVANCED', 2),
('es000000-0000-0000-0000-000000000004', '8f4b23d9-a720-4e56-b09e-711fb45a49c2', 's0000000-0000-0000-0000-000000000004', 'EXPERT', 3),
('es000000-0000-0000-0000-000000000005', '8f4b23d9-a720-4e56-b09e-711fb45a49c2', 's0000000-0000-0000-0000-000000000005', 'ADVANCED', 2),
('es000000-0000-0000-0000-000000000007', '8f4b23d9-a720-4e56-b09e-711fb45a49c2', 's0000000-0000-0000-0000-000000000007', 'EXPERT', 3),
('es000000-0000-0000-0000-000000000001_py', '8f4b23d9-a720-4e56-b09e-711fb45a49c2', 's0000000-0000-0000-0000-000000000001', 'ADVANCED', 3)
ON CONFLICT ("Id") DO NOTHING;

INSERT INTO "ExpertSkills" ("Id", "ExpertId", "SkillId", "Level", "YearsExperience") VALUES
('es000000-0000-0000-0000-000000000008', 'd2222222-2222-2222-2222-222222222222', 's0000000-0000-0000-0000-000000000008', 'EXPERT', 5),
('es000000-0000-0000-0000-000000000001_ocr', 'd2222222-2222-2222-2222-222222222222', 's0000000-0000-0000-0000-000000000001', 'EXPERT', 5)
ON CONFLICT ("Id") DO NOTHING;

INSERT INTO "ExpertSkills" ("Id", "ExpertId", "SkillId", "Level", "YearsExperience") VALUES
('es000000-0000-0000-0000-000000000007_jr', 'd3333333-3333-3333-3333-333333333333', 's0000000-0000-0000-0000-000000000007', 'INTERMEDIATE', 1),
('es000000-0000-0000-0000-000000000001_jr', 'd3333333-3333-3333-3333-333333333333', 's0000000-0000-0000-0000-000000000001', 'BEGINNER', 1)
ON CONFLICT ("Id") DO NOTHING;

-- Seed Wallets
INSERT INTO "Wallets" ("Id", "UserId", "AvailableBalance", "Currency") VALUES
('w0000000-0000-0000-0000-000000000001', '9a6d71b3-4621-4228-a53d-d419a4e0c46b', 2000.00, 'USD'),
('w0000000-0000-0000-0000-000000000002', '8f4b23d9-a720-4e56-b09e-711fb45a49c2', 0.00, 'USD'),
('w0000000-0000-0000-0000-000000000003', 'd2222222-2222-2222-2222-222222222222', 0.00, 'USD'),
('w0000000-0000-0000-0000-000000000004', 'd3333333-3333-3333-3333-333333333333', 0.00, 'USD')
ON CONFLICT ("Id") DO NOTHING;
