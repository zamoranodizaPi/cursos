import { z } from "zod";

const moduleAccessSchema = z.array(z.enum([
  "dashboard",
  "course",
  "player",
  "bank",
  "users",
  "analytics",
  "certificates"
])).optional();

export const userCreateSchema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  password: z.string().min(8).optional(),
  role: z.enum(["admin", "instructor", "student"]).default("student"),
  moduleAccess: moduleAccessSchema
});

export const userUpdateSchema = z.object({
  name: z.string().min(2).optional(),
  email: z.string().email().optional(),
  role: z.enum(["admin", "instructor", "student"]).optional(),
  moduleAccess: moduleAccessSchema
});
