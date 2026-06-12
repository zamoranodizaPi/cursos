import { Router } from "express";
import { requireAuth, requireModuleAccess, requireRole } from "../auth/auth.middleware.js";
import { asyncHandler } from "../../lib/http.js";
import { courseUpsertSchema } from "./course.schemas.js";
import { CourseService } from "./course.service.js";

const service = new CourseService();

export const courseRouter = Router();

courseRouter.get(
  "/",
  asyncHandler(async (_request, response) => {
    response.json(await service.list());
  })
);

courseRouter.post(
  "/",
  requireAuth,
  requireRole("admin", "instructor"),
  requireModuleAccess("course"),
  asyncHandler(async (request, response) => {
    const input = courseUpsertSchema.parse(request.body);
    const course = await service.create(input, request.user!.id);
    response.status(201).json(course);
  })
);

courseRouter.get(
  "/:id",
  asyncHandler(async (request, response) => {
    response.json(await service.getById(String(request.params.id)));
  })
);

courseRouter.put(
  "/:id",
  requireAuth,
  requireRole("admin", "instructor"),
  requireModuleAccess("course"),
  asyncHandler(async (request, response) => {
    const input = courseUpsertSchema.parse(request.body);
    response.json(await service.update(String(request.params.id), input));
  })
);
