import { Router } from "express";
import { asyncHandler } from "../../lib/http.js";
import { requireAuth, requireRole } from "../auth/auth.middleware.js";
import {
  createLiveSessionEventSchema,
  startLiveSessionSchema,
  updateAttendanceSchema,
  updateLiveSessionProgressSchema
} from "./live-session.schemas.js";
import { LiveSessionService } from "./live-session.service.js";

export const liveSessionRouter = Router();
const service = new LiveSessionService();

liveSessionRouter.get(
  "/live-sessions",
  requireAuth,
  requireRole("instructor", "admin"),
  asyncHandler(async (request, response) => {
    response.json(await service.list(String(request.query.courseId || "")));
  })
);

liveSessionRouter.get(
  "/live-sessions/active",
  requireAuth,
  requireRole("instructor", "admin"),
  asyncHandler(async (request, response) => {
    response.json(await service.getActive(String(request.query.courseId)));
  })
);

liveSessionRouter.get(
  "/live-sessions/:id",
  requireAuth,
  requireRole("instructor", "admin"),
  asyncHandler(async (request, response) => {
    response.json(await service.getById(String(request.params.id)));
  })
);

liveSessionRouter.get(
  "/live-sessions/:id/export.csv",
  requireAuth,
  requireRole("instructor", "admin"),
  asyncHandler(async (request, response) => {
    const csv = await service.exportCsv(String(request.params.id));
    response
      .setHeader("Content-Type", "text/csv; charset=utf-8")
      .setHeader("Content-Disposition", `attachment; filename="sesion-${request.params.id}.csv"`)
      .send(`\uFEFF${csv}`);
  })
);

liveSessionRouter.get(
  "/live-sessions/:id/report.html",
  requireAuth,
  requireRole("instructor", "admin"),
  asyncHandler(async (request, response) => {
    response
      .setHeader("Content-Type", "text/html; charset=utf-8")
      .send(await service.exportHtml(String(request.params.id)));
  })
);

liveSessionRouter.post(
  "/live-sessions",
  requireAuth,
  requireRole("instructor", "admin"),
  asyncHandler(async (request, response) => {
    const input = startLiveSessionSchema.parse(request.body);
    response.status(201).json(await service.start(input, request.user!.id));
  })
);

liveSessionRouter.post(
  "/live-sessions/:id/close",
  requireAuth,
  requireRole("instructor", "admin"),
  asyncHandler(async (request, response) => {
    response.json(await service.close(String(request.params.id), request.user!.id));
  })
);

liveSessionRouter.post(
  "/live-sessions/:id/progress",
  requireAuth,
  requireRole("instructor", "admin"),
  asyncHandler(async (request, response) => {
    const input = updateLiveSessionProgressSchema.parse(request.body);
    response.json(await service.updateProgress(String(request.params.id), request.user!.id, input));
  })
);

liveSessionRouter.post(
  "/live-sessions/:id/attendance",
  requireAuth,
  requireRole("instructor", "admin"),
  asyncHandler(async (request, response) => {
    const input = updateAttendanceSchema.parse(request.body);
    response.json(await service.updateAttendance(String(request.params.id), request.user!.id, input));
  })
);

liveSessionRouter.post(
  "/live-sessions/:id/events",
  requireAuth,
  requireRole("instructor", "admin"),
  asyncHandler(async (request, response) => {
    const input = createLiveSessionEventSchema.parse(request.body);
    response.status(201).json(await service.createEvent(String(request.params.id), request.user!.id, input));
  })
);
