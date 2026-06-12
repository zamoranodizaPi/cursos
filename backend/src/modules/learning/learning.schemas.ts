import { z } from "zod";

export const lessonNoteSchema = z.object({
  visibility: z.enum(["participant", "instructor"]).default("participant"),
  body: z.string().max(12000).default("")
});

export const lessonCheckResultSchema = z.object({
  prompt: z.string().min(3),
  selectedIndex: z.number().int().min(0),
  correct: z.boolean(),
  feedback: z.string().optional()
});
