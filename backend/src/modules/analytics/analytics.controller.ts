import { Router } from "express";
import { asyncHandler } from "../../lib/http.js";
import { requireAuth, requireModuleAccess } from "../auth/auth.middleware.js";
import { AnalyticsService } from "./analytics.service.js";

export const analyticsRouter = Router();
const service = new AnalyticsService();

analyticsRouter.get(
  "/analytics/courses/:courseId",
  requireAuth,
  requireModuleAccess("analytics"),
  asyncHandler(async (request, response) => {
    response.json(await service.course(String(request.params.courseId)));
  })
);
