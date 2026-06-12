import { z } from "zod";

export const moduleCreateSchema = z.object({
  title: z.string().min(3),
  summary: z.string().optional(),
  position: z.number().int().min(0).optional()
});

export const moduleUpdateSchema = moduleCreateSchema.partial();

export const lessonCreateSchema = z.object({
  title: z.string().min(3),
  summary: z.string().optional(),
  durationMinutes: z.number().int().min(0).default(0),
  position: z.number().int().min(0).optional(),
  status: z.enum(["draft", "published", "archived"]).default("draft")
});

export const lessonUpdateSchema = lessonCreateSchema.partial();

export const contentBlockCreateSchema = z.object({
  type: z.enum(["video", "image", "pdf", "link", "live_demo", "quiz", "assignment", "note"]),
  title: z.string().optional(),
  body: z.string().optional(),
  assetUrl: z.string().url().optional(),
  metadataJson: z.record(z.unknown()).optional(),
  position: z.number().int().min(0).optional()
});

export const contentBlockUpdateSchema = contentBlockCreateSchema.partial();
