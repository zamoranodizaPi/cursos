import { Router } from "express";
import { asyncHandler } from "../../lib/http.js";
import { requireAuth, requireModuleAccess, requireRole } from "../auth/auth.middleware.js";
import { z } from "zod";
import { EnrollmentService } from "./enrollment.service.js";

export const enrollmentRouter = Router();
const service = new EnrollmentService();

const enrollUserSchema = z.object({
  userId: z.string().uuid()
});

const cohortSchema = z.object({
  name: z.string().min(3).max(120).optional()
});

const enrollmentStatusSchema = z.object({
  status: z.enum(["active", "completed", "cancelled"])
});

enrollmentRouter.get(
  "/courses/:id/cohorts",
  requireAuth,
  requireRole("admin", "instructor"),
  requireModuleAccess("users"),
  asyncHandler(async (request, response) => {
    response.json(await service.listCourseCohorts(String(request.params.id)));
  })
);

enrollmentRouter.get(
  "/courses/:id/cohorts/active",
  requireAuth,
  asyncHandler(async (request, response) => {
    response.json(await service.getActiveCohort(String(request.params.id)));
  })
);

enrollmentRouter.post(
  "/courses/:id/cohorts",
  requireAuth,
  requireRole("admin", "instructor"),
  requireModuleAccess("users"),
  asyncHandler(async (request, response) => {
    const input = cohortSchema.parse(request.body);
    response.status(201).json(await service.createCourseCohort(String(request.params.id), input.name));
  })
);

enrollmentRouter.get(
  "/courses/:id/enrollments",
  requireAuth,
  requireRole("admin", "instructor"),
  requireModuleAccess("users"),
  asyncHandler(async (request, response) => {
    response.json(await service.listCourseEnrollments(String(request.params.id)));
  })
);

enrollmentRouter.post(
  "/courses/:id/enrollments",
  requireAuth,
  requireRole("admin", "instructor"),
  requireModuleAccess("users"),
  asyncHandler(async (request, response) => {
    const input = enrollUserSchema.parse(request.body);
    response.status(201).json(await service.enroll(String(request.params.id), input.userId));
  })
);

enrollmentRouter.post(
  "/courses/:id/enroll",
  requireAuth,
  asyncHandler(async (request, response) => {
    response.status(201).json(await service.enroll(String(request.params.id), request.user!.id));
  })
);

enrollmentRouter.patch(
  "/enrollments/:id",
  requireAuth,
  requireRole("admin", "instructor"),
  requireModuleAccess("users"),
  asyncHandler(async (request, response) => {
    const input = enrollmentStatusSchema.parse(request.body);
    response.json(await service.updateEnrollmentStatus(String(request.params.id), input.status));
  })
);

enrollmentRouter.get(
  "/users/me/courses",
  requireAuth,
  asyncHandler(async (request, response) => {
    response.json(await service.listMyCourses(request.user!.id));
  })
);
