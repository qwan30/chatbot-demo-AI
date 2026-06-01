import { db } from "../../infrastructure/postgres.js";
import crypto from "crypto";

export interface RecommendationResult {
  id: string;
  jobId: string;
  expertId: string;
  expertName: string;
  expertTitle: string;
  expertRating: number;
  completedProjects: number;
  totalScore: number;
  skillScore: number;
  budgetScore: number;
  ratingScore: number;
  availabilityScore: number;
  completionScore: number;
  explanation: string;
}

export class RecommendationService {
  /**
   * Generates expert recommendations for a job and saves them to the DB
   */
  async generateRecommendations(jobId: string): Promise<RecommendationResult[]> {
    // 1. Fetch Job Post
    const jobRes = await db.query(`SELECT * FROM "JobPosts" WHERE "Id" = $1`, [jobId]);
    const job = jobRes.rows[0];
    if (!job) {
      throw new Error(`Job ${jobId} not found`);
    }

    // 2. Fetch Job Required Skills
    const requiredSkillsRes = await db.query(`
      SELECT s."Name" 
      FROM "JobSkills" js 
      JOIN "Skills" s ON js."SkillId" = s."Id" 
      WHERE js."JobId" = $1
    `, [jobId]);
    
    const requiredSkills = requiredSkillsRes.rows.map(r => r.Name.toLowerCase());

    // 3. Fetch all Experts and their Profiles
    const expertsRes = await db.query(`
      SELECT 
        u."Id", 
        u."FullName", 
        u."AvatarUrl", 
        ep."Title", 
        ep."Bio", 
        ep."HourlyRate", 
        ep."ExperienceYears", 
        ep."AvailabilityStatus", 
        ep."RatingAvg", 
        ep."CompletedProjects", 
        ep."SuccessRate" 
      FROM "Users" u 
      JOIN "ExpertProfiles" ep ON u."Id" = ep."UserId" 
      WHERE u."Role" = 'EXPERT' AND u."Status" = 'ACTIVE'
    `);

    const experts = expertsRes.rows;
    const results: RecommendationResult[] = [];

    for (const expert of experts) {
      // 4. Fetch Expert Skills
      const expertSkillsRes = await db.query(`
        SELECT s."Name", es."Level", es."YearsExperience"
        FROM "ExpertSkills" es
        JOIN "Skills" s ON es."SkillId" = s."Id"
        WHERE es."ExpertId" = $1
      `, [expert.Id]);

      const expertSkillsRows = expertSkillsRes.rows;
      const expertSkillsMap = new Map<string, { Level: string; YearsExperience: number }>();
      for (const es of expertSkillsRows) {
        expertSkillsMap.set(es.Name.toLowerCase(), { Level: es.Level, YearsExperience: es.YearsExperience });
      }

      // --- CALCULATE SCORES ---

      // A. Skill Score (40% weight)
      let skillScore = 100;
      let matchedSkillsText: string[] = [];
      
      if (requiredSkills.length > 0) {
        let matchedPoints = 0;
        for (const reqSkill of requiredSkills) {
          const expSkill = expertSkillsMap.get(reqSkill);
          if (expSkill) {
            matchedSkillsText.push(reqSkill);
            // Weight based on skill level
            let levelWeight = 0.75; // INTERMEDIATE default
            if (expSkill.Level === "BEGINNER") levelWeight = 0.5;
            else if (expSkill.Level === "ADVANCED") levelWeight = 0.9;
            else if (expSkill.Level === "EXPERT") levelWeight = 1.0;
            
            matchedPoints += levelWeight;
          }
        }
        skillScore = Math.round((matchedPoints / requiredSkills.length) * 100);
      }

      // B. Budget Score (20% weight)
      let budgetScore = 100;
      const expRate = expert.HourlyRate || 25.00;
      
      const budgetMin = job.BudgetMin || 0;
      const budgetMax = job.BudgetMax || 999999;
      
      if (job.BudgetType === "HOURLY") {
        if (expRate >= budgetMin && expRate <= budgetMax) {
          budgetScore = 100;
        } else if (expRate < budgetMin) {
          budgetScore = 95; // Cheaper than requested
        } else {
          // Exceeds max budget
          const excess = expRate - budgetMax;
          budgetScore = Math.max(0, Math.round(100 - (excess / budgetMax) * 100));
        }
      } else {
        // FIXED Price - estimate cost based on timeline (nominal hours = 6 hours * timelineDays)
        const timelineDays = job.TimelineDays || 14;
        const nominalHours = timelineDays * 6;
        const estimatedCost = expRate * nominalHours;
        
        if (estimatedCost >= budgetMin && estimatedCost <= budgetMax) {
          budgetScore = 100;
        } else if (estimatedCost < budgetMin) {
          budgetScore = 95;
        } else {
          const excess = estimatedCost - budgetMax;
          budgetScore = Math.max(0, Math.round(100 - (excess / budgetMax) * 100));
        }
      }

      // C. Rating Score (20% weight)
      const ratingAvg = expert.RatingAvg || 0;
      const ratingScore = Math.round(ratingAvg * 20);

      // D. Availability Score (10% weight)
      const availabilityScore = expert.AvailabilityStatus === "AVAILABLE" ? 100 : 50;

      // E. Completion Success Score (10% weight)
      const completionScore = expert.SuccessRate || 80;

      // F. Total Weighted Score
      const totalScore = Math.round(
        (skillScore * 0.40) +
        (budgetScore * 0.20) +
        (ratingScore * 0.20) +
        (availabilityScore * 0.10) +
        (completionScore * 0.10)
      );

      // G. Explanation generation
      let explanation = "";
      if (matchedSkillsText.length > 0) {
        explanation = `Khớp ${matchedSkillsText.length}/${requiredSkills.length} kỹ năng yêu cầu (${matchedSkillsText.join(", ")}). `;
      } else {
        explanation = `Chưa có kỹ năng khớp trực tiếp nhưng có kinh nghiệm phát triển phần mềm chung. `;
      }

      if (ratingAvg >= 4.5) {
        explanation += `Đánh giá trung bình rất cao (${ratingAvg}⭐). `;
      }
      
      if (budgetScore >= 90) {
        explanation += `Chi phí đề xuất phù hợp ngân sách. `;
      } else {
        explanation += `Chi phí hơi cao so với ngân sách dự kiến. `;
      }

      if (expert.AvailabilityStatus === "AVAILABLE") {
        explanation += `Sẵn sàng nhận việc ngay.`;
      }

      // 5. Save results to DB
      const resultId = crypto.randomUUID();
      await db.query(`
        INSERT INTO "RecommendationResults" ("Id", "JobId", "ExpertId", "TotalScore", "Explanation")
        VALUES ($1, $2, $3, $4, $5)
        ON CONFLICT ("JobId", "ExpertId") DO UPDATE SET
          "TotalScore" = EXCLUDED."TotalScore",
          "Explanation" = EXCLUDED."Explanation"
      `, [resultId, jobId, expert.Id, totalScore, explanation]);

      results.push({
        id: resultId,
        jobId,
        expertId: expert.Id,
        expertName: expert.FullName,
        expertTitle: expert.Title || "AI Expert",
        expertRating: ratingAvg,
        completedProjects: expert.CompletedProjects,
        totalScore,
        skillScore,
        budgetScore,
        ratingScore,
        availabilityScore,
        completionScore,
        explanation
      });
    }

    // Sort by TotalScore descending
    return results.sort((a, b) => b.totalScore - a.totalScore);
  }

  /**
   * Retrieves saved recommendations for a job
   */
  async getRecommendations(jobId: string): Promise<RecommendationResult[]> {
    const res = await db.query(`
      SELECT 
        rr."Id" as "rrId",
        rr."JobId",
        rr."ExpertId",
        rr."TotalScore",
        rr."Explanation",
        u."FullName",
        ep."Title",
        ep."RatingAvg",
        ep."CompletedProjects"
      FROM "RecommendationResults" rr
      JOIN "Users" u ON rr."ExpertId" = u."Id"
      JOIN "ExpertProfiles" ep ON u."Id" = ep."UserId"
      WHERE rr."JobId" = $1
      ORDER BY rr."TotalScore" DESC
    `, [jobId]);

    const rows = res.rows;
    return rows.map(r => ({
      id: r.rrId,
      jobId: r.JobId,
      expertId: r.ExpertId,
      expertName: r.FullName,
      expertTitle: r.Title || "AI Expert",
      expertRating: r.RatingAvg,
      completedProjects: r.CompletedProjects,
      totalScore: r.TotalScore,
      skillScore: 0,
      budgetScore: 0,
      ratingScore: 0,
      availabilityScore: 0,
      completionScore: 0,
      explanation: r.Explanation
    }));
  }
}
