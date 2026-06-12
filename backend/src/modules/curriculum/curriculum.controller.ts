import { Router } from "express";
import { asyncHandler } from "../../lib/http.js";
import { requireAuth, requireModuleAccess, requireRole } from "../auth/auth.middleware.js";
import {
  contentBlockCreateSchema,
  contentBlockUpdateSchema,
  lessonCreateSchema,
  lessonUpdateSchema,
  moduleCreateSchema,
  moduleUpdateSchema
} from "./curriculum.schemas.js";
import { CurriculumService } from "./curriculum.service.js";

export const curriculumRouter = Router();
const service = new CurriculumService();

const requireCurriculumEditor = [requireAuth, requireRole("admin", "instructor"), requireModuleAccess("course")];

curriculumRouter.post(
  "/courses/:courseId/modules",
  ...requireCurriculumEditor,
  asyncHandler(async (request, response) => {
    const input = moduleCreateSchema.parse(request.body);
    response.status(201).json(await service.createModule(String(request.params.courseId), input));
  })
);

curriculumRouter.put(
  "/modules/:id",
  ...requireCurriculumEditor,
  asyncHandler(async (request, response) => {
    const input = moduleUpdateSchema.parse(request.body);
    response.json(await service.updateModule(String(request.params.id), input));
  })
);

curriculumRouter.delete(
  "/modules/:id",
  ...requireCurriculumEditor,
  asyncHandler(async (request, response) => {
    response.json(await service.deleteModule(String(request.params.id)));
  })
);

curriculumRouter.post(
  "/modules/:moduleId/lessons",
  ...requireCurriculumEditor,
  asyncHandler(async (request, response) => {
    const input = lessonCreateSchema.parse(request.body);
    response.status(201).json(await service.createLesson(String(request.params.moduleId), input));
  })
);

curriculumRouter.put(
  "/lessons/:id",
  ...requireCurriculumEditor,
  asyncHandler(async (request, response) => {
    const input = lessonUpdateSchema.parse(request.body);
    response.json(await service.updateLesson(String(request.params.id), input));
  })
);

curriculumRouter.delete(
  "/lessons/:id",
  ...requireCurriculumEditor,
  asyncHandler(async (request, response) => {
    response.json(await service.deleteLesson(String(request.params.id)));
  })
);

curriculumRouter.post(
  "/lessons/:lessonId/content-blocks",
  ...requireCurriculumEditor,
  asyncHandler(async (request, response) => {
    const input = contentBlockCreateSchema.parse(request.body);
    response.status(201).json(await service.createContentBlock(String(request.params.lessonId), input));
  })
);

curriculumRouter.put(
  "/content-blocks/:id",
  ...requireCurriculumEditor,
  asyncHandler(async (request, response) => {
    const input = contentBlockUpdateSchema.parse(request.body);
    response.json(await service.updateContentBlock(String(request.params.id), input));
  })
);

curriculumRouter.delete(
  "/content-blocks/:id",
  ...requireCurriculumEditor,
  asyncHandler(async (request, response) => {
    response.json(await service.deleteContentBlock(String(request.params.id)));
  })
);
