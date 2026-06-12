import type { Role } from "@prisma/client";
import { Router } from "express";
import { asyncHandler } from "../../lib/http.js";
import { requireAuth, requireModuleAccess, requireRole } from "../auth/auth.middleware.js";
import { userCreateSchema, userUpdateSchema } from "./user.schemas.js";
import { UserService } from "./user.service.js";

export const userRouter = Router();
const service = new UserService();

userRouter.get(
  "/users",
  requireAuth,
  requireRole("admin", "instructor"),
  requireModuleAccess("users"),
  asyncHandler(async (request, response) => {
    response.json(await service.list(request.query.role as Role | undefined));
  })
);

userRouter.post(
  "/users",
  requireAuth,
  requireRole("admin", "instructor"),
  requireModuleAccess("users"),
  asyncHandler(async (request, response) => {
    const input = userCreateSchema.parse(request.body);
    response.status(201).json(await service.create(input));
  })
);

userRouter.put(
  "/users/:id",
  requireAuth,
  requireRole("admin", "instructor"),
  requireModuleAccess("users"),
  asyncHandler(async (request, response) => {
    const input = userUpdateSchema.parse(request.body);
    response.json(await service.update(String(request.params.id), input));
  })
);
