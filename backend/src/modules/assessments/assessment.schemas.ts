import { z } from "zod";

export const startAssessmentSchema = z.object({
  assessmentId: z.string().uuid()
});

export const saveAssessmentAnswerSchema = z.object({
  attemptId: z.string().uuid(),
  questionId: z.string().uuid(),
  selectedOptionId: z.string().uuid().optional(),
  value: z.union([z.string(), z.number(), z.boolean()]).nullable().optional()
});

export const assessmentEventSchema = z.object({
  attemptId: z.string().uuid(),
  type: z.string().min(2).max(80),
  detail: z.record(z.any()).optional()
});

export const submitAssessmentSchema = z.object({
  attemptId: z.string().uuid(),
  answers: z.array(z.object({
    questionId: z.string().uuid(),
    selectedOptionId: z.string().uuid().optional(),
    value: z.union([z.string(), z.number(), z.boolean()]).optional()
  }))
});

export const assessmentEditorSchema = z.object({
  courseId: z.string().uuid(),
  title: z.string().min(3),
  description: z.string().optional(),
  timeLimitMinutes: z.number().int().min(1).max(600),
  attemptsLimit: z.number().int().min(1).max(20),
  passingScore: z.number().min(0).max(100),
  randomization: z.boolean().default(true),
  securityLevel: z.enum(["basic", "controlled", "certification"]).default("basic"),
  questionSelectionMode: z.enum(["fixed", "random"]).default("fixed"),
  questionCount: z.number().int().min(1).max(200).nullable().optional(),
  topicFilter: z.string().max(160).nullable().optional(),
  difficultyFilter: z.enum(["basic", "intermediate", "advanced"]).nullable().optional(),
  suspiciousEventLimit: z.number().int().min(1).max(20).default(3),
  status: z.enum(["draft", "published", "inactive"]).default("draft"),
  questionIds: z.array(z.string().uuid()).optional(),
  questionItems: z.array(z.object({
    questionId: z.string().uuid(),
    points: z.number().min(0.01).max(1000)
  })).optional()
}).refine((value) => (value.questionItems?.length || value.questionIds?.length || 0) > 0, {
  message: "Select at least one question"
});

export const attemptReopenSchema = z.object({
  reason: z.string().min(5).max(600),
  extensionMinutes: z.number().int().min(1).max(480).default(30)
});

export const attemptVoidSchema = z.object({
  reason: z.string().min(5).max(600)
});

export const attemptGrantSchema = z.object({
  userId: z.string().uuid(),
  attemptsGranted: z.number().int().min(1).max(10).default(1),
  reason: z.string().min(5).max(600)
});

export const groupExtensionSchema = z.object({
  extensionMinutes: z.number().int().min(1).max(480),
  reason: z.string().min(5).max(600),
  includeExpired: z.boolean().default(true)
});
