import { Router } from "express";
import { asyncHandler } from "../../lib/http.js";
import { AuthService } from "./auth.service.js";
import { loginSchema, registerSchema } from "./auth.schemas.js";

const service = new AuthService();

export const authRouter = Router();

authRouter.post(
  "/register",
  asyncHandler(async (request, response) => {
    const input = registerSchema.parse(request.body);
    const session = await service.register(input);
    response.status(201).json(session);
  })
);

authRouter.post(
  "/login",
  asyncHandler(async (request, response) => {
    const input = loginSchema.parse(request.body);
    const session = await service.login(input);
    response.json(session);
  })
);

authRouter.post(
  "/refresh",
  asyncHandler(async (_request, response) => {
    response.status(501).json({ message: "Refresh tokens will be implemented in the next security phase" });
  })
);
