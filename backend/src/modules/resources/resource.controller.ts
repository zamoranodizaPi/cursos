import { Router } from "express";
import { asyncHandler } from "../../lib/http.js";
import { requireAuth } from "../auth/auth.middleware.js";
import {
  resourceLinkSchema,
  resourceReplaceSchema,
  resourceUpdateSchema,
  resourceUploadSchema,
  scriptStepReorderSchema,
  scriptStepSchema,
  scriptStepUpdateSchema
} from "./resource.schemas.js";
import { ResourceService } from "./resource.service.js";

export const resourceRouter = Router();
const service = new ResourceService();

resourceRouter.get(
  "/resources",
  requireAuth,
  asyncHandler(async (request, response) => {
    response.json(await service.list(
      String(request.query.courseId || ""),
      request.user!.role,
      request.query.scope ? String(request.query.scope) : undefined
    ));
  })
);

resourceRouter.post(
  "/resources",
  requireAuth,
  asyncHandler(async (request, response) => {
    const input = resourceUploadSchema.parse(request.body);
    response.status(201).json(await service.upload(request.user!.id, request.user!.role, input));
  })
);

resourceRouter.patch(
  "/resources/:id",
  requireAuth,
  asyncHandler(async (request, response) => {
    const input = resourceUpdateSchema.parse(request.body);
    response.json(await service.update(request.user!.role, String(request.params.id), input));
  })
);

resourceRouter.put(
  "/resources/:id/file",
  requireAuth,
  asyncHandler(async (request, response) => {
    const input = resourceReplaceSchema.parse(request.body);
    response.json(await service.replace(request.user!.role, String(request.params.id), input));
  })
);

resourceRouter.get(
  "/resources/:id/download",
  requireAuth,
  asyncHandler(async (request, response) => {
    const file = await service.download(request.user!.id, request.user!.role, String(request.params.id));
    response.setHeader("Content-Type", file.mimeType);
    response.setHeader("Content-Disposition", `attachment; filename="${encodeURIComponent(file.fileName)}"`);
    response.send(file.buffer);
  })
);

resourceRouter.post(
  "/resources/link",
  requireAuth,
  asyncHandler(async (request, response) => {
    const input = resourceLinkSchema.parse(request.body);
    response.status(201).json(await service.linkToLesson(request.user!.role, input));
  })
);

resourceRouter.get(
  "/lessons/:lessonId/script",
  requireAuth,
  asyncHandler(async (request, response) => {
    response.json(await service.listScript(request.user!.role, String(request.params.lessonId)));
  })
);

resourceRouter.post(
  "/lessons/:lessonId/script",
  requireAuth,
  asyncHandler(async (request, response) => {
    const input = scriptStepSchema.parse({ ...request.body, lessonId: String(request.params.lessonId) });
    response.status(201).json(await service.createScriptStep(request.user!.id, request.user!.role, input));
  })
);

resourceRouter.patch(
  "/lessons/:lessonId/script/reorder",
  requireAuth,
  asyncHandler(async (request, response) => {
    const input = scriptStepReorderSchema.parse(request.body);
    response.json(await service.reorderScriptSteps(request.user!.role, String(request.params.lessonId), input.orderedIds));
  })
);

resourceRouter.patch(
  "/script-steps/:id",
  requireAuth,
  asyncHandler(async (request, response) => {
    const input = scriptStepUpdateSchema.parse(request.body);
    response.json(await service.updateScriptStep(request.user!.role, String(request.params.id), input));
  })
);

resourceRouter.delete(
  "/script-steps/:id",
  requireAuth,
  asyncHandler(async (request, response) => {
    response.json(await service.deleteScriptStep(request.user!.role, String(request.params.id)));
  })
);
