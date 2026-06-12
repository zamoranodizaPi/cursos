import { Router } from "express";
import { asyncHandler, HttpError } from "../../lib/http.js";
import { requireAuth } from "../auth/auth.middleware.js";
import { CertificateService } from "./certificate.service.js";

export const certificateRouter = Router();
const service = new CertificateService();

certificateRouter.get(
  "/certificates/me",
  requireAuth,
  asyncHandler(async (request, response) => {
    response.json(await service.listForUser(request.user!.id));
  })
);

certificateRouter.get(
  "/certificates/verify/:verificationId",
  asyncHandler(async (request, response) => {
    const certificate = await service.verify(String(request.params.verificationId));
    if (!certificate) throw new HttpError(404, "Certificate not found");
    response.json(certificate);
  })
);
