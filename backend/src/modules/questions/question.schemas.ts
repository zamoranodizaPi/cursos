import { z } from "zod";

export const questionCreateSchema = z.object({
  bankId: z.string().uuid().optional(),
  bank: z.object({
    courseId: z.string().uuid().optional(),
    name: z.string().min(3),
    category: z.string().optional(),
    topic: z.string().optional()
  }).optional(),
  type: z.enum(["multiple_choice", "true_false", "numeric"]),
  prompt: z.string().min(5),
  explanation: z.string().optional(),
  difficulty: z.enum(["basic", "intermediate", "advanced"]).default("intermediate"),
  weight: z.number().positive().default(1),
  options: z.array(z.object({
    labelText: z.string().min(1),
    isCorrect: z.boolean().default(false)
  })).min(1)
});

export const questionUpdateSchema = questionCreateSchema.omit({ bankId: true, bank: true }).extend({
  bank: z.object({
    courseId: z.string().uuid().optional(),
    name: z.string().min(3),
    category: z.string().optional(),
    topic: z.string().optional()
  }).optional()
});
