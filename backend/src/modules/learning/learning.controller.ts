import { Router } from "express";
import { asyncHandler } from "../../lib/http.js";
import { requireAuth } from "../auth/auth.middleware.js";
import { lessonCheckResultSchema, lessonNoteSchema } from "./learning.schemas.js";
import { LearningService } from "./learning.service.js";

export const learningRouter = Router();
const service = new LearningService();

learningRouter.get(
  "/learning/lessons/:lessonId/state",
  requireAuth,
  asyncHandler(async (request, response) => {
    response.json(await service.state(String(request.params.lessonId), request.user!.id, request.user!.role));
  })
);

learningRouter.put(
  "/learning/lessons/:lessonId/notes",
  requireAuth,
  asyncHandler(async (request, response) => {
    const input = lessonNoteSchema.parse(request.body);
    response.json(await service.saveNote(String(request.params.lessonId), request.user!.id, request.user!.role, input));
  })
);

learningRouter.post(
  "/learning/lessons/:lessonId/checks",
  requireAuth,
  asyncHandler(async (request, response) => {
    const input = lessonCheckResultSchema.parse(request.body);
    response.status(201).json(await service.saveCheckResult(String(request.params.lessonId), request.user!.id, input));
  })
);
