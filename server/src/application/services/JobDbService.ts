import { db, pool } from "../../infrastructure/postgres.js";
import { AiJobSuggestionViewModel, JobPost } from "../../types.js";
import crypto from "crypto";

export class JobDbService {
  /**
   * Saves or updates an AI suggestion in PostgreSQL
   */
  async saveSuggestion(suggestion: AiJobSuggestionViewModel): Promise<void> {
    const queryText = `
      INSERT INTO "AIJobSuggestions" (
        "Id", "JobId", "ClientId", "RawInput", "SuggestedTitle", "SuggestedDescription",
        "SuggestedBudgetMin", "SuggestedBudgetMax", "SuggestedTimelineDays",
        "SuggestedBudgetType", "SuggestedExperienceLevel", "SuggestedBusinessDomain", "SuggestedExpectedOutcome",
        "SuggestedSkillsJson", "SuggestedMilestonesJson", "ClarifyingQuestionsJson",
        "ClarifyingAnswersJson", "RiskWarningsJson", "AIModel", "Status", "RejectionReason", "CreatedAt"
      ) VALUES (
        $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22
      )
      ON CONFLICT ("Id") DO UPDATE SET
        "JobId" = EXCLUDED."JobId",
        "ClientId" = EXCLUDED."ClientId",
        "RawInput" = EXCLUDED."RawInput",
        "SuggestedTitle" = EXCLUDED."SuggestedTitle",
        "SuggestedDescription" = EXCLUDED."SuggestedDescription",
        "SuggestedBudgetMin" = EXCLUDED."SuggestedBudgetMin",
        "SuggestedBudgetMax" = EXCLUDED."SuggestedBudgetMax",
        "SuggestedTimelineDays" = EXCLUDED."SuggestedTimelineDays",
        "SuggestedBudgetType" = EXCLUDED."SuggestedBudgetType",
        "SuggestedExperienceLevel" = EXCLUDED."SuggestedExperienceLevel",
        "SuggestedBusinessDomain" = EXCLUDED."SuggestedBusinessDomain",
        "SuggestedExpectedOutcome" = EXCLUDED."SuggestedExpectedOutcome",
        "SuggestedSkillsJson" = EXCLUDED."SuggestedSkillsJson",
        "SuggestedMilestonesJson" = EXCLUDED."SuggestedMilestonesJson",
        "ClarifyingQuestionsJson" = EXCLUDED."ClarifyingQuestionsJson",
        "ClarifyingAnswersJson" = EXCLUDED."ClarifyingAnswersJson",
        "RiskWarningsJson" = EXCLUDED."RiskWarningsJson",
        "AIModel" = EXCLUDED."AIModel",
        "Status" = EXCLUDED."Status",
        "RejectionReason" = EXCLUDED."RejectionReason",
        "CreatedAt" = EXCLUDED."CreatedAt"
    `;

    await db.query(queryText, [
      suggestion.id,
      suggestion.jobId,
      suggestion.clientId,
      suggestion.rawInput,
      suggestion.suggestedTitle,
      suggestion.suggestedDescription,
      suggestion.suggestedBudgetMin,
      suggestion.suggestedBudgetMax,
      suggestion.suggestedTimelineDays,
      suggestion.budgetType || "FIXED",
      suggestion.experienceLevel || null,
      suggestion.businessDomain || null,
      suggestion.expectedOutcome || null,
      JSON.stringify(suggestion.suggestedSkills),
      JSON.stringify(suggestion.suggestedMilestones),
      JSON.stringify(suggestion.clarifyingQuestions),
      JSON.stringify(suggestion.clarifyingAnswers || []),
      JSON.stringify(suggestion.riskWarnings),
      suggestion.aiModel || null,
      suggestion.status,
      suggestion.rejectionReason || null,
      suggestion.createdAt
    ]);
  }

  /**
   * Retrieves an AI suggestion by ID
   */
  async getSuggestion(id: string): Promise<AiJobSuggestionViewModel | null> {
    const res = await db.query(`SELECT * FROM "AIJobSuggestions" WHERE "Id" = $1`, [id]);
    const row = res.rows[0];
    if (!row) return null;

    const questions = JSON.parse(row.ClarifyingQuestionsJson || "[]");
    return {
      id: row.Id,
      jobId: row.JobId,
      clientId: row.ClientId,
      rawInput: row.RawInput,
      suggestedTitle: row.SuggestedTitle,
      suggestedDescription: row.SuggestedDescription,
      businessDomain: row.SuggestedBusinessDomain,
      expectedOutcome: row.SuggestedExpectedOutcome,
      categoryId: "cat_default",
      categoryName: null,
      budgetType: (row.SuggestedBudgetType || "FIXED") as "FIXED" | "HOURLY",
      suggestedBudgetMin: row.SuggestedBudgetMin,
      suggestedBudgetMax: row.SuggestedBudgetMax,
      currency: "USD",
      suggestedTimelineDays: row.SuggestedTimelineDays,
      deadline: "Không bắt buộc",
      experienceLevel: row.SuggestedExperienceLevel,
      suggestedSkills: JSON.parse(row.SuggestedSkillsJson || "[]"),
      suggestedMilestones: JSON.parse(row.SuggestedMilestonesJson || "[]"),
      clarifyingQuestions: questions,
      clarifyingAnswers: row.ClarifyingAnswersJson ? JSON.parse(row.ClarifyingAnswersJson) : new Array(questions.length).fill(""),
      riskWarnings: JSON.parse(row.RiskWarningsJson || "[]"),
      aiModel: row.AIModel,
      status: row.Status as "GENERATED" | "ACCEPTED" | "REJECTED" | "FAILED",
      rejectionReason: row.RejectionReason || null,
      createdAt: row.CreatedAt
    };
  }

  /**
   * Accepts a suggestion and creates a new DRAFT job in PostgreSQL (uses transaction pool connection)
   */
  async acceptSuggestion(suggestionId: string, categoryId?: string, selectedSkillIds?: string[]): Promise<string> {
    const suggestion = await this.getSuggestion(suggestionId);
    if (!suggestion) {
      throw new Error(`Suggestion ${suggestionId} not found.`);
    }

    const jobId = crypto.randomUUID();
    const nowIso = new Date().toISOString();
    const catId = categoryId || "c0000000-0000-0000-0000-000000000001"; // Default Chatbot

    const client = await pool.connect();
    try {
      await client.query("BEGIN");

      // 1. Create Job Post
      const insertJobText = `
        INSERT INTO "JobPosts" (
          "Id", "ClientId", "CategoryId", "Title", "OriginalDescription", "OfficialDescription",
          "BusinessDomain", "ExpectedOutcome", "BudgetType", "BudgetMin", "BudgetMax", "Currency",
          "TimelineDays", "ExperienceLevel", "Status", "CreatedAt", "UpdatedAt"
        ) VALUES (
          $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, 'DRAFT', $15, $16
        )
      `;

      await client.query(insertJobText, [
        jobId,
        suggestion.clientId,
        catId,
        suggestion.suggestedTitle,
        suggestion.rawInput,
        suggestion.suggestedDescription,
        suggestion.businessDomain || null,
        suggestion.expectedOutcome || null,
        suggestion.budgetType,
        suggestion.suggestedBudgetMin,
        suggestion.suggestedBudgetMax,
        suggestion.currency,
        suggestion.suggestedTimelineDays,
        suggestion.experienceLevel || null,
        nowIso,
        nowIso
      ]);

      // 2. Insert Skills mappings (JobSkills)
      const skillIds = selectedSkillIds || [];
      if (skillIds.length === 0) {
        for (const skillName of suggestion.suggestedSkills) {
          const res = await client.query(`SELECT "Id" FROM "Skills" WHERE "Name" ILIKE $1`, [skillName]);
          const row = res.rows[0];
          if (row) {
            skillIds.push(row.Id);
          } else {
            const newSkillId = crypto.randomUUID();
            await client.query(`INSERT INTO "Skills" ("Id", "Name", "CategoryId") VALUES ($1, $2, $3)`, [newSkillId, skillName, catId]);
            skillIds.push(newSkillId);
          }
        }
      }

      const insertSkillText = `
        INSERT INTO "JobSkills" ("Id", "JobId", "SkillId", "IsRequired") VALUES ($1, $2, $3, 1)
      `;
      for (const skillId of skillIds) {
        await client.query(insertSkillText, [crypto.randomUUID(), jobId, skillId]);
      }

      // 3. Insert Milestones deliverables into JobMilestones helper table
      const insertMilestoneText = `
        INSERT INTO "JobMilestones" (
          "Id", "JobId", "Title", "Description", "Amount", "DueDays", "AcceptanceCriteria", "OrderIndex"
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      `;
      for (const milestone of suggestion.suggestedMilestones) {
        await client.query(insertMilestoneText, [
          crypto.randomUUID(),
          jobId,
          milestone.title,
          milestone.description || null,
          milestone.amount || null,
          milestone.dueDays || null,
          milestone.acceptanceCriteria || null,
          milestone.orderIndex
        ]);
      }

      // 4. Link suggestion to job and mark ACCEPTED
      await client.query(`
        UPDATE "AIJobSuggestions"
        SET "JobId" = $1, "Status" = 'ACCEPTED'
        WHERE "Id" = $2
      `, [jobId, suggestionId]);

      await client.query("COMMIT");
      return jobId;
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  }

  /**
   * Publishes a draft job (DRAFT -> OPEN)
   */
  async publishJob(jobId: string): Promise<string> {
    const res = await db.query(`SELECT * FROM "JobPosts" WHERE "Id" = $1`, [jobId]);
    const job = res.rows[0];
    if (!job) {
      throw new Error(`Job ${jobId} not found.`);
    }
    if (job.Status !== "DRAFT") {
      throw new Error(`Job ${jobId} status is not DRAFT (current status: ${job.Status}).`);
    }

    const nowIso = new Date().toISOString();
    await db.query(`
      UPDATE "JobPosts"
      SET "Status" = 'OPEN', "PublishedAt" = $1
      WHERE "Id" = $2
    `, [nowIso, jobId]);

    return nowIso;
  }

  /**
   * Rejects an AI suggestion
   */
  async rejectSuggestion(id: string, reason: string): Promise<{ id: string; status: "REJECTED"; reason: string; rejectedAt: string }> {
    const res = await db.query(`SELECT * FROM "AIJobSuggestions" WHERE "Id" = $1`, [id]);
    const suggestion = res.rows[0];
    if (!suggestion) {
      const err: any = new Error(`Suggestion ${id} not found.`);
      err.code = "NOT_FOUND";
      throw err;
    }
    if (suggestion.Status === "ACCEPTED") {
      const err: any = new Error(`Suggestion ${id} has already been accepted and cannot be rejected.`);
      err.code = "CONFLICT";
      throw err;
    }

    await db.query(`
      UPDATE "AIJobSuggestions"
      SET "Status" = 'REJECTED', "RejectionReason" = $1
      WHERE "Id" = $2
    `, [reason, id]);

    return {
      id,
      status: "REJECTED",
      reason,
      rejectedAt: new Date().toISOString()
    };
  }

  /**
   * Retrieves a Job Post by ID
   */
  async getJob(jobId: string): Promise<JobPost | null> {
    const res = await db.query(`SELECT * FROM "JobPosts" WHERE "Id" = $1`, [jobId]);
    const row = res.rows[0];
    if (!row) return null;

    return {
      id: row.Id,
      clientId: row.ClientId,
      title: row.Title,
      description: row.OfficialDescription || row.OriginalDescription,
      businessDomain: row.BusinessDomain,
      expectedOutcome: row.ExpectedOutcome,
      budgetType: row.BudgetType as "FIXED" | "HOURLY",
      budgetMin: row.BudgetMin,
      budgetMax: row.BudgetMax,
      currency: row.Currency,
      timelineDays: row.TimelineDays,
      experienceLevel: row.ExperienceLevel,
      status: row.Status as "DRAFT" | "OPEN" | "CLOSED",
      createdAt: row.CreatedAt,
      publishedAt: row.PublishedAt
    };
  }

  /**
   * Patches specific fields of a suggestion (partial update from form edits)
   */
  async patchSuggestion(id: string, patch: Record<string, any>): Promise<void> {
    const fieldMap: Record<string, string> = {
      suggestedTitle: "SuggestedTitle",
      suggestedDescription: "SuggestedDescription",
      businessDomain: "SuggestedBusinessDomain",
      expectedOutcome: "SuggestedExpectedOutcome",
      budgetType: "SuggestedBudgetType",
      experienceLevel: "SuggestedExperienceLevel",
      suggestedBudgetMin: "SuggestedBudgetMin",
      suggestedBudgetMax: "SuggestedBudgetMax",
      suggestedTimelineDays: "SuggestedTimelineDays",
      suggestedSkills: "SuggestedSkillsJson",
      suggestedMilestones: "SuggestedMilestonesJson",
      clarifyingAnswers: "ClarifyingAnswersJson",
    };

    const setClauses: string[] = [];
    const values: any[] = [];
    let idx = 1;

    for (const [key, value] of Object.entries(patch)) {
      const column = fieldMap[key];
      if (!column) continue;

      setClauses.push(`"${column}" = $${idx++}`);
      if (key === "suggestedSkills" || key === "suggestedMilestones" || key === "clarifyingAnswers") {
        values.push(JSON.stringify(value));
      } else {
        values.push(value);
      }
    }

    if (setClauses.length === 0) return;

    values.push(id);
    const sql = `UPDATE "AIJobSuggestions" SET ${setClauses.join(", ")} WHERE "Id" = $${idx}`;
    await db.query(sql, values);
  }
}
