import { z } from "zod";

export const startLiveSessionSchema = z.object({
  courseId: z.string().uuid(),
  title: z.string().min(3).optional()
});

export const updateLiveSessionProgressSchema = z.object({
  lessonId: z.string().uuid().optional().nullable(),
  lessonIndex: z.number().int().min(0),
  lessonTotal: z.number().int().min(0),
  progressPercent: z.number().min(0).max(100),
  lessonTitle: z.string().optional(),
  moduleTitle: z.string().optional()
});

export const updateAttendanceSchema = z.object({
  userId: z.string().uuid(),
  status: z.enum(["present", "absent", "excused"]),
  notes: z.string().optional()
});

export const createLiveSessionEventSchema = z.object({
  type: z.string().min(2),
  title: z.string().min(3),
  detail: z.string().optional(),
  detailJson: z.record(z.unknown()).optional()
});
