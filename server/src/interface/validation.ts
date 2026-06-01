import { z } from "zod";

export const generateSuggestionSchema = z.object({
  prompt: z.string({
    required_error: "prompt is required"
  }).min(5, "prompt must be at least 5 characters long")
});

export const refineSuggestionSchema = z.object({
  message: z.string({
    required_error: "message is required"
  }).min(3, "message must be at least 3 characters long")
});

export const rejectSuggestionSchema = z.object({
  reason: z
    .string()
    .trim()
    .min(3, "Rejection reason must be at least 3 characters.")
    .max(500, "Rejection reason must be less than 500 characters."),
});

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
  tone: z.enum(["professional", "friendly", "premium", "technical"]).optional().default("professional"),
  targetClient: z.enum(["startup", "sme", "enterprise", "individual"]).optional().default("startup"),
  language: z.enum(["vi", "en"]).optional().default("vi"),
});

export const updateExpertProfileSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, "Title must be at least 3 characters.")
    .max(100, "Title is too long."),
  bio: z
    .string()
    .trim()
    .min(20, "Bio must be at least 20 characters.")
    .max(4000, "Bio is too long."),
  packages: z.array(z.any()).optional(),
  faqs: z.array(z.any()).optional(),
});

export type GenerateSuggestionInput = z.infer<typeof generateSuggestionSchema>;
export type RefineSuggestionInput = z.infer<typeof refineSuggestionSchema>;
export type RejectSuggestionInput = z.infer<typeof rejectSuggestionSchema>;
export type GenerateServiceInput = z.infer<typeof generateServiceSchema>;
export type UpdateExpertProfileInput = z.infer<typeof updateExpertProfileSchema>;

