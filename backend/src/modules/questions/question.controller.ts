import { Router } from "express";
import { asyncHandler } from "../../lib/http.js";
import { requireAuth, requireModuleAccess, requireRole } from "../auth/auth.middleware.js";
import { questionCreateSchema, questionUpdateSchema } from "./question.schemas.js";
import { QuestionService } from "./question.service.js";

export const questionRouter = Router();
const service = new QuestionService();

questionRouter.get(
  "/questions",
  requireAuth,
  requireModuleAccess("bank"),
  asyncHandler(async (request, response) => {
    response.json(await service.list(request.query.courseId ? String(request.query.courseId) : undefined));
  })
);

questionRouter.post(
  "/questions",
  requireAuth,
  requireRole("admin", "instructor"),
  requireModuleAccess("bank"),
  asyncHandler(async (request, response) => {
    const input = questionCreateSchema.parse(request.body);
    response.status(201).json(await service.create(input));
  })
);

questionRouter.put(
  "/questions/:id",
  requireAuth,
  requireRole("admin", "instructor"),
  requireModuleAccess("bank"),
  asyncHandler(async (request, response) => {
    const input = questionUpdateSchema.parse(request.body);
    response.json(await service.update(String(request.params.id), input));
  })
);
