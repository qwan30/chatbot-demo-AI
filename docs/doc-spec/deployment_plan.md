# Detailed Full-Stack Deployment Plan: Vercel & Supabase

This document outlines a highly detailed, step-by-step deployment plan for hosting the **Front-end on Vercel** and migrating/hosting the **Database on Supabase** (PostgreSQL). It covers schema translation, Vercel deployments, environment configurations, and Backend Express hosting options.

---

## 🏗️ Architecture Overview

The system consists of three main components:
1. **Front-end**: React 19 + Tailwind v4 + Vite, compiled to a static bundle (`dist/`) and deployed on **Vercel** as a Single Page Application (SPA).
2. **Back-end**: Node.js Express server, deployed on a server hosting platform (e.g., **Railway**, **Render**, or **Fly.io**).
3. **Database**: Hosted on **Supabase** (Postgres).

```
[ Client Browser ] --- (HTTPS) ---> [ Vercel Front-end ]
       |
       +-------------- (API HTTPS Calls) ---> [ Express Back-end (Railway) ]
                                                        |
                                                     (Postgres)
                                                        |
                                                        v
                                             [ Supabase Database ]
```

---

## 📋 Detailed Step-by-Step Deployment Steps

### Phase 1: Database Migration to Supabase Postgres (via Supabase MCP)

Since the current local database is built using **SQLite** (`better-sqlite3`), we must translate the SQLite schema definitions into **PostgreSQL** compatible syntax for Supabase.

#### Step 1.1: Translate Schema Blueprint to PostgreSQL
Here is the PostgreSQL translation of your core schema (`002-app-tables.sql`):

```sql
-- Create custom enums/types or use checks (Postgres matches CHECK constraints cleanly)

-- 1. Users Table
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

-- 2. Client Profiles Table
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

-- 3. Expert Profiles Table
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

-- 4. Categories Table
CREATE TABLE "Categories" (
    "Id" TEXT NOT NULL PRIMARY KEY,
    "Name" TEXT NOT NULL UNIQUE,
    "Description" TEXT NULL,
    "ParentId" TEXT NULL REFERENCES "Categories"("Id") ON DELETE SET NULL,
    "CreatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 5. Skills Table
CREATE TABLE "Skills" (
    "Id" TEXT NOT NULL PRIMARY KEY,
    "Name" TEXT NOT NULL UNIQUE,
    "CategoryId" TEXT NULL REFERENCES "Categories"("Id") ON DELETE SET NULL,
    "CreatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 6. Expert Skills Table
CREATE TABLE "ExpertSkills" (
    "Id" TEXT NOT NULL PRIMARY KEY,
    "ExpertId" TEXT NOT NULL REFERENCES "Users"("Id") ON DELETE CASCADE,
    "SkillId" TEXT NOT NULL REFERENCES "Skills"("Id") ON DELETE CASCADE,
    "Level" TEXT NOT NULL DEFAULT 'INTERMEDIATE' CHECK ("Level" IN ('BEGINNER', 'INTERMEDIATE', 'ADVANCED', 'EXPERT')),
    "YearsExperience" INTEGER NOT NULL DEFAULT 0 CHECK ("YearsExperience" >= 0),
    "CreatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE ("ExpertId", "SkillId")
);

-- 7. Job Posts Table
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

-- 8. Job Skills Table
CREATE TABLE "JobSkills" (
    "Id" TEXT NOT NULL PRIMARY KEY,
    "JobId" TEXT NOT NULL REFERENCES "JobPosts"("Id") ON DELETE CASCADE,
    "SkillId" TEXT NOT NULL REFERENCES "Skills"("Id") ON DELETE CASCADE,
    "IsRequired" INTEGER NOT NULL DEFAULT 1 CHECK ("IsRequired" IN (0, 1)),
    UNIQUE ("JobId", "SkillId")
);

-- 9. AI Job Suggestions Table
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
    "CreatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 10. Recommendation Results Table
CREATE TABLE "RecommendationResults" (
    "Id" TEXT NOT NULL PRIMARY KEY,
    "JobId" TEXT NOT NULL REFERENCES "JobPosts"("Id") ON DELETE CASCADE,
    "ExpertId" TEXT NOT NULL REFERENCES "Users"("Id") ON DELETE CASCADE,
    "TotalScore" DOUBLE PRECISION NOT NULL DEFAULT 0 CHECK ("TotalScore" >= 0 AND "TotalScore" <= 100),
    "Explanation" TEXT NULL,
    "CreatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE ("JobId", "ExpertId")
);
```

#### Step 1.2: Execute Schema on Supabase Database
1. Access your **Supabase Dashboard** (https://database.supabase.com) or use your **Supabase MCP server**.
2. Navigate to the **SQL Editor** tab on the left sidebar.
3. Paste the translated PostgreSQL schema script above and click **Run**.
4. To initialize seed data (Client, Expert Users, Skills, Categories) from `002-app-tables.sql`, run the following script:

```sql
-- Seed Categories
INSERT INTO "Categories" ("Id", "Name", "Description") VALUES
('c0000000-0000-0000-0000-000000000001', 'Chatbot', 'AI chatbot development and integration'),
('c0000000-0000-0000-0000-000000000002', 'RAG', 'Retrieval-Augmented Generation applications'),
('c0000000-0000-0000-0000-000000000003', 'OCR', 'Document extraction and recognition'),
('c0000000-0000-0000-0000-000000000004', 'AI Automation', 'AI workflow automation'),
('c0000000-0000-0000-0000-000000000005', 'Data Analysis', 'AI-powered data analysis'),
('c0000000-0000-0000-0000-000000000006', 'AI Agent', 'Autonomous AI agent systems');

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
('s0000000-0000-0000-0000-000000000009', 'FastAPI', 'c0000000-0000-0000-0000-000000000004');

-- Seed Users
INSERT INTO "Users" ("Id", "Email", "PasswordHash", "FullName", "Role") VALUES
('9a6d71b3-4621-4228-a53d-d419a4e0c46b', 'client@test.com', '$2b$10$demo_hash_client_123', 'Demo Client', 'CLIENT'),
('8f4b23d9-a720-4e56-b09e-711fb45a49c2', 'expert@test.com', '$2b$10$demo_hash_expert_123', 'Demo Expert', 'EXPERT');

-- Seed Profiles
INSERT INTO "ClientProfiles" ("Id", "UserId", "CompanyName", "Industry") VALUES
('cp000000-0000-0000-0000-000000000001', '9a6d71b3-4621-4228-a53d-d419a4e0c46b', 'Beauty Shop Demo', 'E-commerce');

INSERT INTO "ExpertProfiles" ("Id", "UserId", "Title", "Bio", "HourlyRate", "ExperienceYears", "AvailabilityStatus", "RatingAvg", "CompletedProjects", "SuccessRate") VALUES
('ep000000-0000-0000-0000-000000000001', '8f4b23d9-a720-4e56-b09e-711fb45a49c2', 'AI Chatbot & RAG Developer', 'I build AI chatbots, RAG systems, and automation workflows.', 25.00, 3, 'AVAILABLE', 4.8, 12, 95.0);
```

---

### Phase 2: Host & Deploy the Back-end Express Server

Since the back-end runs as an Express REST API, Vercel is not recommended for running persistent stateful servers. The easiest platforms to host it are **Railway.app** or **Render.com**.

We will detail deployment on **Railway.app** (connected to your GitHub repository):

#### Step 2.1: Adapt Backend code for Postgres Connection
If you decide to shift database drivers from SQLite to Supabase Postgres, you must replace `better-sqlite3` with `pg` on the backend:
1. Run `npm install pg` and `npm install --save-dev @types/pg` inside the `server/` directory.
2. Modify `server/src/infrastructure/sqlite.ts` (rename to `database.ts`) to initialize a Postgres Connection Pool instead:
```typescript
import pg from 'pg';
import dotenv from 'dotenv';
dotenv.config();

export const db = new pg.Pool({
  connectionString: process.env.DATABASE_URL, // Supabase Connection URI
  ssl: { rejectUnauthorized: false }
});
```
3. Update the SQLite prepared statement calls (`stmt.run`, `stmt.get`, `stmt.all`) in `JobDbService.ts` and `controllers.ts` to standard async Postgres query parameters (e.g. `await db.query('SELECT ...')`).
*(Alternative MVP shortcut: If you want to deploy quickly without rewriting queries, you can host Express on Railway and attach a persistent SQLite Volume instead, letting the backend keep using SQLite).*

#### Step 2.2: Deploy Server on Railway
1. Sign up on **Railway.app** and click **New Project** -> **Deploy from GitHub repository**.
2. Select your repository.
3. In **Settings**, set the **Root Directory** to `server`.
4. Add the following **Environment Variables**:
   - `PORT`: `5000` (Railway will assign this automatically)
   - `GEMINI_API_KEY`: Your Gemini API key.
   - `DATABASE_URL`: Your Supabase **Transaction Connection String** (found in Supabase Dashboard -> Project Settings -> Database).
5. Railway will automatically build (`npm run build`) and start (`npm start`) the Express backend. Copy the public **Backend API URL** generated by Railway (e.g. `https://my-backend-production.up.railway.app`).

---

### Phase 3: Deploy Frontend on Vercel

Since you do not have Vercel MCP, you will deploy the React SPA via Vercel's standard web dashboard connected to GitHub.

#### Step 3.1: Configure Environment Variables
Inside your React front-end, configure Vite to point to the live Railway backend.
1. Check that your API fetch calls use `import.meta.env.VITE_API_URL` or are absolute.
2. In the root of your frontend project, ensure you use `/api/v1` locally, but configure environment variables for production.

#### Step 3.2: Create Vercel Project
1. Log into your **Vercel Dashboard** (https://vercel.com) using your GitHub account.
2. Click **Add New** -> **Project**.
3. Select your repository.
4. Configure Project settings:
   - **Framework Preset**: `Vite`
   - **Root Directory**: `./` (Root directory of the repo, since your frontend `package.json` is at the root level).
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
5. Click **Environment Variables** and add:
   - `VITE_API_URL`: Set this to your Railway Backend API URL (e.g., `https://my-backend-production.up.railway.app`).
6. Click **Deploy**. Vercel will build the Vite SPA and deploy it.

#### Step 3.3: Handle client routing redirects in Vercel
Because it is a Single Page Application (SPA), direct reloads on inner pages (like `/expert`) will result in a 404 error on Vercel unless you add a rewrite rule.
1. Create a `vercel.json` file in the root of your workspace:
```json
{
  "rewrites": [
    {
      "source": "/(.*)",
      "destination": "/index.html"
    }
  ]
}
```
2. Commit and push `vercel.json` to GitHub. Vercel will redeploy automatically, enabling smooth client-side routing redirects!

---

## 🚀 Verification & Live Test

Once both are deployed, check the following:
1. Open your Vercel deployment URL.
2. Verify that the login/profile switcher works.
3. In **Expert** role, generate a service and click **Save to Profile**.
4. Verify using **Supabase Dashboard Table Editor** that the `ExpertProfiles` table successfully reflects the custom `Title`, `Bio`, `ServicePackagesJson`, and `ServiceFaqsJson` records!
