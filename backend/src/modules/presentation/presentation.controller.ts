import { Router } from "express";
import { requireAuth, requireRole } from "../auth/auth.middleware.js";

type PresentationBlock = {
  title: string;
  body: string;
};

type PresentationState = {
  courseTitle: string;
  moduleTitle: string;
  lessonTitle: string;
  lessonSummary: string;
  primaryBlockTitle: string;
  primaryBlockBody: string;
  lessonIndex: number;
  lessonTotal: number;
  progressPercent: number;
  blocks: PresentationBlock[];
  presenterName: string;
  updatedAt: string;
};

const defaultState: PresentationState = {
  courseTitle: "Módulo Ofertas",
  moduleTitle: "Training Hub",
  lessonTitle: "Esperando contenido",
  lessonSummary: "El instructor publicará la siguiente sección cuando esté lista.",
  primaryBlockTitle: "Sesión presencial",
  primaryBlockBody: "La pantalla de audiencia se actualizará automáticamente.",
  lessonIndex: 0,
  lessonTotal: 0,
  progressPercent: 0,
  blocks: [],
  presenterName: "Instructor PCI",
  updatedAt: new Date().toISOString()
};

let presentationState = { ...defaultState };

export const presentationRouter = Router();

presentationRouter.get("/presentation/state", (_request, response) => {
  response.json(presentationState);
});

presentationRouter.put(
  "/presentation/state",
  requireAuth,
  requireRole("instructor", "admin"),
  (request, response) => {
    const input = request.body as Partial<PresentationState>;
    presentationState = {
      ...presentationState,
      courseTitle: input.courseTitle || presentationState.courseTitle,
      moduleTitle: input.moduleTitle || presentationState.moduleTitle,
      lessonTitle: input.lessonTitle || presentationState.lessonTitle,
      lessonSummary: input.lessonSummary || presentationState.lessonSummary,
      primaryBlockTitle: input.primaryBlockTitle || presentationState.primaryBlockTitle,
      primaryBlockBody: input.primaryBlockBody || presentationState.primaryBlockBody,
      lessonIndex: typeof input.lessonIndex === "number" ? input.lessonIndex : presentationState.lessonIndex,
      lessonTotal: typeof input.lessonTotal === "number" ? input.lessonTotal : presentationState.lessonTotal,
      progressPercent: typeof input.progressPercent === "number" ? input.progressPercent : presentationState.progressPercent,
      blocks: Array.isArray(input.blocks) ? input.blocks : presentationState.blocks,
      presenterName: request.user?.name || presentationState.presenterName,
      updatedAt: new Date().toISOString()
    };

    response.json(presentationState);
  }
);
