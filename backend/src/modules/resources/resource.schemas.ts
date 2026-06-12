import { z } from "zod";

export const resourceUploadSchema = z.object({
  courseId: z.string().uuid(),
  title: z.string().min(2).max(180),
  description: z.string().max(1000).optional(),
  type: z.enum(["image", "video", "pdf", "document", "spreadsheet", "link", "demo"]),
  scope: z.enum(["course_material", "preparation"]).default("course_material"),
  fileName: z.string().min(1).max(220),
  mimeType: z.string().min(3).max(120),
  dataBase64: z.string().min(8)
});

export const resourceUpdateSchema = z.object({
  title: z.string().min(2).max(180).optional(),
  description: z.string().max(1000).optional(),
  type: z.enum(["image", "video", "pdf", "document", "spreadsheet", "link", "demo"]).optional(),
  scope: z.enum(["course_material", "preparation"]).optional()
});

export const resourceReplaceSchema = z.object({
  fileName: z.string().min(1).max(220),
  mimeType: z.string().min(3).max(120),
  dataBase64: z.string().min(8)
});

export const resourceLinkSchema = z.object({
  lessonId: z.string().uuid(),
  resourceId: z.string().uuid(),
  title: z.string().min(2).max(180).optional(),
  body: z.string().max(2000).optional()
});

export const scriptStepSchema = z.object({
  lessonId: z.string().uuid(),
  title: z.string().min(2).max(180),
  body: z.string().max(3000).optional(),
  stepType: z.enum(["explain", "demo", "question", "exercise", "review"]).default("explain"),
  durationMin: z.number().int().min(1).max(90).default(3),
  position: z.number().int().min(0).optional()
});

export const scriptStepUpdateSchema = z.object({
  title: z.string().min(2).max(180).optional(),
  body: z.string().max(3000).optional(),
  stepType: z.enum(["explain", "demo", "question", "exercise", "review"]).optional(),
  durationMin: z.number().int().min(1).max(90).optional(),
  position: z.number().int().min(0).optional()
});

export const scriptStepReorderSchema = z.object({
  orderedIds: z.array(z.string().uuid()).min(1)
});
