import { z } from "zod";

export const updateProgressSchema = z.object({
  courseId: z.string().uuid(),
  lessonId: z.string().uuid(),
  progressPercent: z.number().min(0).max(100),
  timeSpentSeconds: z.number().int().min(0).default(0),
  status: z.enum(["not_started", "in_progress", "completed"]).default("in_progress")
});
