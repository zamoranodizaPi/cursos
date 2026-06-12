import { z } from "zod";

export const courseUpsertSchema = z.object({
  title: z.string().min(3),
  slug: z.string().min(3).regex(/^[a-z0-9-]+$/),
  description: z.string().optional(),
  category: z.string().optional(),
  difficulty: z.enum(["basic", "intermediate", "advanced"]).default("intermediate"),
  durationMinutes: z.number().int().min(0).default(0),
  status: z.enum(["draft", "published", "archived"]).default("draft")
});
