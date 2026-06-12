import { Router } from "express";
import { asyncHandler } from "../../lib/http.js";
import { requireAuth } from "../auth/auth.middleware.js";
import { updateProgressSchema } from "./progress.schemas.js";
import { ProgressService } from "./progress.service.js";

export const progressRouter = Router();
const service = new ProgressService();

progressRouter.post(
  "/progress/update",
  requireAuth,
  asyncHandler(async (request, response) => {
    const input = updateProgressSchema.parse(request.body);
    response.json(await service.update(request.user!.id, input));
  })
);

progressRouter.get(
  "/progress/:courseId",
  requireAuth,
  asyncHandler(async (request, response) => {
    response.json(await service.getCourseProgress(request.user!.id, String(request.params.courseId)));
  })
);
