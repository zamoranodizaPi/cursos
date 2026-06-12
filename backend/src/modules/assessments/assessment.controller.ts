import { Router } from "express";
import { asyncHandler } from "../../lib/http.js";
import { requireAuth, requireModuleAccess, requireRole } from "../auth/auth.middleware.js";
import { AssessmentService } from "./assessment.service.js";
import {
  assessmentEditorSchema,
  assessmentEventSchema,
  attemptGrantSchema,
  attemptReopenSchema,
  attemptVoidSchema,
  groupExtensionSchema,
  saveAssessmentAnswerSchema,
  startAssessmentSchema,
  submitAssessmentSchema
} from "./assessment.schemas.js";

export const assessmentRouter = Router();
const service = new AssessmentService();

assessmentRouter.get(
  "/assessments",
  requireAuth,
  asyncHandler(async (request, response) => {
    response.json(await service.list(request.user!.role));
  })
);

assessmentRouter.post(
  "/assessments/start",
  requireAuth,
  asyncHandler(async (request, response) => {
    const input = startAssessmentSchema.parse(request.body);
    response.status(201).json(await service.start(input.assessmentId, request.user!.id, request.user!.role, {
      ipAddress: request.ip,
      userAgent: request.get("user-agent") || null
    }));
  })
);

assessmentRouter.post(
  "/assessments",
  requireAuth,
  requireRole("admin", "instructor"),
  requireModuleAccess("bank"),
  asyncHandler(async (request, response) => {
    const input = assessmentEditorSchema.parse(request.body);
    response.status(201).json(await service.create(input));
  })
);

assessmentRouter.put(
  "/assessments/:id",
  requireAuth,
  requireRole("admin", "instructor"),
  requireModuleAccess("bank"),
  asyncHandler(async (request, response) => {
    const input = assessmentEditorSchema.parse(request.body);
    response.json(await service.update(String(request.params.id), input));
  })
);

assessmentRouter.get(
  "/assessments/:id/attempts",
  requireAuth,
  requireRole("admin", "instructor"),
  requireModuleAccess("bank"),
  asyncHandler(async (request, response) => {
    response.json(await service.listAttempts(String(request.params.id)));
  })
);

assessmentRouter.post(
  "/assessments/attempts/:id/reopen",
  requireAuth,
  requireRole("admin", "instructor"),
  requireModuleAccess("bank"),
  asyncHandler(async (request, response) => {
    const input = attemptReopenSchema.parse(request.body);
    response.json(await service.reopenAttempt(String(request.params.id), request.user!.id, input));
  })
);

assessmentRouter.post(
  "/assessments/attempts/:id/void",
  requireAuth,
  requireRole("admin", "instructor"),
  requireModuleAccess("bank"),
  asyncHandler(async (request, response) => {
    const input = attemptVoidSchema.parse(request.body);
    response.json(await service.voidAttempt(String(request.params.id), request.user!.id, input));
  })
);

assessmentRouter.post(
  "/assessments/:id/grants",
  requireAuth,
  requireRole("admin", "instructor"),
  requireModuleAccess("bank"),
  asyncHandler(async (request, response) => {
    const input = attemptGrantSchema.parse(request.body);
    response.status(201).json(await service.grantAttempt(String(request.params.id), request.user!.id, input));
  })
);

assessmentRouter.post(
  "/assessments/:id/group-extension",
  requireAuth,
  requireRole("admin", "instructor"),
  requireModuleAccess("bank"),
  asyncHandler(async (request, response) => {
    const input = groupExtensionSchema.parse(request.body);
    response.json(await service.extendGroup(String(request.params.id), request.user!.id, input));
  })
);

assessmentRouter.post(
  "/assessments/answer",
  requireAuth,
  asyncHandler(async (request, response) => {
    const input = saveAssessmentAnswerSchema.parse(request.body);
    response.json(await service.saveAnswer(request.user!.id, input));
  })
);

assessmentRouter.post(
  "/assessments/event",
  requireAuth,
  asyncHandler(async (request, response) => {
    const input = assessmentEventSchema.parse(request.body);
    response.json(await service.recordEvent(request.user!.id, input));
  })
);

assessmentRouter.post(
  "/assessments/submit",
  requireAuth,
  asyncHandler(async (request, response) => {
    const input = submitAssessmentSchema.parse(request.body);
    response.json(await service.submit(request.user!.id, input));
  })
);

assessmentRouter.get(
  "/assessments/results",
  requireAuth,
  asyncHandler(async (request, response) => {
    response.json(await service.results(request.user!.id));
  })
);
