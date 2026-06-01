import { Request, Response } from "express";
import crypto from "crypto";
import { AiJobService } from "../application/services/AiJobService.js";
import { JobDbService } from "../application/services/JobDbService.js";
import { RecommendationService } from "../application/services/RecommendationService.js";
import {
  generateSuggestionSchema,
  refineSuggestionSchema,
  rejectSuggestionSchema,
  generateServiceSchema,
  updateExpertProfileSchema
} from "./validation.js";
import { db } from "../infrastructure/postgres.js";

const aiService = new AiJobService();
const dbService = new JobDbService();
const recService = new RecommendationService();

export async function generateSuggestionHandler(req: Request, res: Response): Promise<void> {
  try {
    const parseResult = generateSuggestionSchema.safeParse(req.body);
    if (!parseResult.success) {
      res.status(400).json({
        success: false,
        error: {
          code: "VALIDATION_ERROR",
          message: "Invalid request payload",
          details: parseResult.error.format()
        }
      });
      return;
    }

    const { prompt } = parseResult.data;
    const clientId = "9a6d71b3-4621-4228-a53d-d419a4e0c46b"; // Pre-seeded Client User UUID

    const suggestion = await aiService.generateSuggestion(prompt, clientId);
    await dbService.saveSuggestion(suggestion);

    res.status(201).json({
      success: true,
      data: suggestion,
      message: "AI job suggestion generated"
    });
  } catch (error: any) {
    console.error("Error in generateSuggestionHandler:", error);
    res.status(500).json({
      success: false,
      error: {
        code: "SERVER_ERROR",
        message: error.message || "An unexpected error occurred"
      }
    });
  }
}

export async function refineSuggestionHandler(req: Request, res: Response): Promise<void> {
  try {
    const { id } = req.params;
    const parseResult = refineSuggestionSchema.safeParse(req.body);
    if (!parseResult.success) {
      res.status(400).json({
        success: false,
        error: {
          code: "VALIDATION_ERROR",
          message: "Invalid request payload",
          details: parseResult.error.format()
        }
      });
      return;
    }

    const currentSuggestion = await dbService.getSuggestion(id);
    if (!currentSuggestion) {
      res.status(404).json({
        success: false,
        error: {
          code: "NOT_FOUND",
          message: `Suggestion ${id} not found`
        }
      });
      return;
    }

    const { message } = parseResult.data;
    const { suggestion: updatedSuggestion, aiResponse, changedFields } = await aiService.refineSuggestion(currentSuggestion, message);
    
    await dbService.saveSuggestion(updatedSuggestion);

    res.status(200).json({
      success: true,
      data: {
        suggestion: updatedSuggestion,
        aiResponse,
        changedFields: changedFields || []
      },
      message: "AI suggestion refined"
    });
  } catch (error: any) {
    console.error("Error in refineSuggestionHandler:", error);
    res.status(500).json({
      success: false,
      error: {
        code: "SERVER_ERROR",
        message: error.message || "An unexpected error occurred"
      }
    });
  }
}

export async function acceptSuggestionHandler(req: Request, res: Response): Promise<void> {
  try {
    const { id } = req.params;
    const { categoryId, selectedSkillIds } = req.body || {};

    const currentSuggestion = await dbService.getSuggestion(id);
    if (!currentSuggestion) {
      res.status(404).json({
        success: false,
        error: {
          code: "NOT_FOUND",
          message: `Suggestion ${id} not found`
        }
      });
      return;
    }

    const jobId = await dbService.acceptSuggestion(id, categoryId, selectedSkillIds);
    const job = await dbService.getJob(jobId);

    res.status(201).json({
      success: true,
      data: { job },
      message: "Job draft created from AI suggestion"
    });
  } catch (error: any) {
    console.error("Error in acceptSuggestionHandler:", error);
    res.status(500).json({
      success: false,
      error: {
        code: "SERVER_ERROR",
        message: error.message || "An unexpected error occurred"
      }
    });
  }
}

export async function publishJobHandler(req: Request, res: Response): Promise<void> {
  try {
    const { id } = req.params;

    const job = await dbService.getJob(id);
    if (!job) {
      res.status(404).json({
        success: false,
        error: {
          code: "NOT_FOUND",
          message: `Job post ${id} not found`
        }
      });
      return;
    }

    if (job.status !== "DRAFT") {
      res.status(400).json({
        success: false,
        error: {
          code: "BAD_REQUEST",
          message: `Job ${id} status must be DRAFT to publish (current: ${job.status})`
        }
      });
      return;
    }

    const publishedAt = await dbService.publishJob(id);
    res.status(200).json({
      success: true,
      data: {
        id,
        status: "OPEN",
        publishedAt
      },
      message: "Job published"
    });
  } catch (error: any) {
    console.error("Error in publishJobHandler:", error);
    res.status(500).json({
      success: false,
      error: {
        code: "SERVER_ERROR",
        message: error.message || "An unexpected error occurred"
      }
    });
  }
}

export async function getJobHandler(req: Request, res: Response): Promise<void> {
  try {
    const { id } = req.params;
    const job = await dbService.getJob(id);
    if (!job) {
      res.status(404).json({
        success: false,
        error: {
          code: "NOT_FOUND",
          message: `Job ${id} not found`
        }
      });
      return;
    }
    res.status(200).json({
      success: true,
      data: job,
      message: "OK"
    });
  } catch (error: any) {
    console.error("Error in getJobHandler:", error);
    res.status(500).json({
      success: false,
      error: {
        code: "SERVER_ERROR",
        message: error.message || "An unexpected error occurred"
      }
    });
  }
}

export async function getSuggestionHandler(req: Request, res: Response): Promise<void> {
  try {
    const { id } = req.params;
    const suggestion = await dbService.getSuggestion(id);
    if (!suggestion) {
      res.status(404).json({
        success: false,
        error: {
          code: "NOT_FOUND",
          message: `Suggestion ${id} not found`
        }
      });
      return;
    }
    res.status(200).json({
      success: true,
      data: suggestion,
      message: "OK"
    });
  } catch (error: any) {
    console.error("Error in getSuggestionHandler:", error);
    res.status(500).json({
      success: false,
      error: {
        code: "SERVER_ERROR",
        message: error.message || "An unexpected error occurred"
      }
    });
  }
}

export async function patchSuggestionHandler(req: Request, res: Response): Promise<void> {
  try {
    const { id } = req.params;

    const currentSuggestion = await dbService.getSuggestion(id);
    if (!currentSuggestion) {
      res.status(404).json({
        success: false,
        error: {
          code: "NOT_FOUND",
          message: `Suggestion ${id} not found`
        }
      });
      return;
    }

    const patch = req.body;
    if (!patch || typeof patch !== "object" || Object.keys(patch).length === 0) {
      res.status(400).json({
        success: false,
        error: {
          code: "BAD_REQUEST",
          message: "Request body must be a non-empty JSON object"
        }
      });
      return;
    }

    await dbService.patchSuggestion(id, patch);

    const updatedSuggestion = await dbService.getSuggestion(id);
    res.status(200).json({
      success: true,
      data: updatedSuggestion,
      message: "AI suggestion patched"
    });
  } catch (error: any) {
    console.error("Error in patchSuggestionHandler:", error);
    res.status(500).json({
      success: false,
      error: {
        code: "SERVER_ERROR",
        message: error.message || "An unexpected error occurred"
      }
    });
  }
}

export async function generateRecommendationsHandler(req: Request, res: Response): Promise<void> {
  try {
    const { id } = req.params;
    const recommendations = await recService.generateRecommendations(id);
    res.status(201).json({
      success: true,
      data: recommendations,
      message: "Recommendations generated"
    });
  } catch (error: any) {
    console.error("Error in generateRecommendationsHandler:", error);
    res.status(500).json({
      success: false,
      error: {
        code: "SERVER_ERROR",
        message: error.message || "An unexpected error occurred"
      }
    });
  }
}

export async function getRecommendationsHandler(req: Request, res: Response): Promise<void> {
  try {
    const { id } = req.params;
    const recommendations = await recService.getRecommendations(id);
    res.status(200).json({
      success: true,
      data: recommendations,
      message: "OK"
    });
  } catch (error: any) {
    console.error("Error in getRecommendationsHandler:", error);
    res.status(500).json({
      success: false,
      error: {
        code: "SERVER_ERROR",
        message: error.message || "An unexpected error occurred"
      }
    });
  }
}

export async function rejectSuggestionHandler(req: Request, res: Response): Promise<void> {
  try {
    const { id } = req.params;
    const parseResult = rejectSuggestionSchema.safeParse(req.body);
    if (!parseResult.success) {
      res.status(400).json({
        success: false,
        error: {
          code: "VALIDATION_ERROR",
          message: "Invalid rejection reason",
          details: parseResult.error.format()
        }
      });
      return;
    }

    const { reason } = parseResult.data;
    const result = await dbService.rejectSuggestion(id, reason);

    res.status(200).json({
      success: true,
      data: result,
      message: "AI suggestion rejected"
    });
  } catch (error: any) {
    console.error("Error in rejectSuggestionHandler:", error);
    if (error.code === "NOT_FOUND") {
      res.status(404).json({
        success: false,
        error: {
          code: "NOT_FOUND",
          message: error.message
        }
      });
      return;
    }
    if (error.code === "CONFLICT") {
      res.status(409).json({
        success: false,
        error: {
          code: "CONFLICT",
          message: error.message
        }
      });
      return;
    }
    res.status(500).json({
      success: false,
      error: {
        code: "SERVER_ERROR",
        message: error.message || "An unexpected error occurred"
      }
    });
  }
}

export async function generateServiceHandler(req: Request, res: Response): Promise<void> {
  try {
    const parseResult = generateServiceSchema.safeParse(req.body);
    if (!parseResult.success) {
      res.status(400).json({
        success: false,
        error: {
          code: "VALIDATION_ERROR",
          message: "Invalid service generator input",
          details: parseResult.error.format()
        }
      });
      return;
    }

    const { rawInput, skills, priceFrom, deliveryDays, tone, targetClient, language } = parseResult.data;

    // Normalize: deduplicate and clean skills
    const normalizedSkills = [...new Set(skills.map(s => s.trim()).filter(s => s.length > 0))];

    const result = await aiService.generateServiceDescription({
      rawInput: rawInput.trim(),
      skills: normalizedSkills,
      priceFrom,
      deliveryDays,
      tone,
      targetClient,
      language
    });

    res.status(201).json({
      success: true,
      data: result,
      message: "Service description generated"
    });
  } catch (error: any) {
    console.error("Error in generateServiceHandler:", error);
    res.status(500).json({
      success: false,
      error: {
        code: "SERVER_ERROR",
        message: error.message || "An unexpected error occurred"
      }
    });
  }
}

export async function updateExpertProfileHandler(req: Request, res: Response): Promise<void> {
  try {
    const parseResult = updateExpertProfileSchema.safeParse(req.body);
    if (!parseResult.success) {
      res.status(400).json({
        success: false,
        error: {
          code: "VALIDATION_ERROR",
          message: "Invalid expert profile input",
          details: parseResult.error.format()
        }
      });
      return;
    }

    const { title, bio, packages, faqs } = parseResult.data;
    const expertUserId = "8f4b23d9-a720-4e56-b09e-711fb45a49c2"; // Default seeded expert user ID
    const packagesJson = packages ? JSON.stringify(packages) : null;
    const faqsJson = faqs ? JSON.stringify(faqs) : null;

    // Check if Expert profile exists using Postgres
    const profileRes = await db.query(`SELECT * FROM "ExpertProfiles" WHERE "UserId" = $1`, [expertUserId]);
    const profile = profileRes.rows[0];
    
    if (!profile) {
      // Upsert/Create profile if it doesn't exist
      await db.query(`
        INSERT INTO "ExpertProfiles" ("Id", "UserId", "Title", "Bio", "ServicePackagesJson", "ServiceFaqsJson", "CreatedAt", "UpdatedAt")
        VALUES ($1, $2, $3, $4, $5, $6, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
      `, [crypto.randomUUID(), expertUserId, title, bio, packagesJson, faqsJson]);
    } else {
      // Update existing profile
      await db.query(`
        UPDATE "ExpertProfiles"
        SET "Title" = $1, "Bio" = $2, "ServicePackagesJson" = $3, "ServiceFaqsJson" = $4, "UpdatedAt" = CURRENT_TIMESTAMP
        WHERE "UserId" = $5
      `, [title, bio, packagesJson, faqsJson, expertUserId]);
    }

    res.status(200).json({
      success: true,
      message: "Expert profile updated successfully",
      data: {
        userId: expertUserId,
        title,
        bio,
        packages,
        faqs
      }
    });
  } catch (error: any) {
    console.error("Error in updateExpertProfileHandler:", error);
    res.status(500).json({
      success: false,
      error: {
        code: "SERVER_ERROR",
        message: error.message || "An unexpected error occurred"
      }
    });
  }
}

export async function getExpertProfileHandler(req: Request, res: Response): Promise<void> {
  try {
    const expertUserId = "8f4b23d9-a720-4e56-b09e-711fb45a49c2"; // Default seeded expert user ID
    const profileRes = await db.query(`SELECT * FROM "ExpertProfiles" WHERE "UserId" = $1`, [expertUserId]);
    const profile = profileRes.rows[0] as any;

    if (!profile) {
      res.status(200).json({
        success: true,
        data: null,
        message: "No expert profile found"
      });
      return;
    }

    const packages = profile.ServicePackagesJson ? JSON.parse(profile.ServicePackagesJson) : [];
    const faqs = profile.ServiceFaqsJson ? JSON.parse(profile.ServiceFaqsJson) : [];

    res.status(200).json({
      success: true,
      data: {
        userId: expertUserId,
        suggestedTitle: profile.Title || "",
        suggestedDescription: profile.Bio || "",
        packages,
        faqs
      },
      message: "Expert profile retrieved successfully"
    });
  } catch (error: any) {
    console.error("Error in getExpertProfileHandler:", error);
    res.status(500).json({
      success: false,
      error: {
        code: "SERVER_ERROR",
        message: error.message || "An unexpected error occurred"
      }
    });
  }
}
