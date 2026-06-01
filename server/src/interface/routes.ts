import { Router } from "express";
import {
  generateSuggestionHandler,
  getSuggestionHandler,
  refineSuggestionHandler,
  acceptSuggestionHandler,
  patchSuggestionHandler,
  rejectSuggestionHandler,
  publishJobHandler,
  getJobHandler,
  generateRecommendationsHandler,
  getRecommendationsHandler,
  generateServiceHandler,
  updateExpertProfileHandler,
  getExpertProfileHandler
} from "./controllers.js";

export const apiRouter = Router();

// AI Job Assistant routes
apiRouter.post("/ai/job-assistant", generateSuggestionHandler);
apiRouter.get("/ai/job-assistant/:id", getSuggestionHandler);
apiRouter.post("/ai/job-assistant/:id/refine", refineSuggestionHandler);
apiRouter.patch("/ai/job-assistant/:id", patchSuggestionHandler);
apiRouter.post("/ai/job-assistant/:id/accept", acceptSuggestionHandler);
apiRouter.post("/ai/job-assistant/:id/reject", rejectSuggestionHandler);

// Jobs routes
apiRouter.post("/jobs/:id/publish", publishJobHandler);
apiRouter.get("/jobs/:id", getJobHandler);

// Recommendation routes
apiRouter.post("/jobs/:id/recommendations/generate", generateRecommendationsHandler);
apiRouter.get("/jobs/:id/recommendations", getRecommendationsHandler);

// Expert AI Service Generator
apiRouter.post("/ai/service-generator", generateServiceHandler);
apiRouter.put("/expert/profile", updateExpertProfileHandler);
apiRouter.get("/expert/profile", getExpertProfileHandler);



