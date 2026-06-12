import type { Role } from "@prisma/client";
import { HttpError } from "../../lib/http.js";
import { prisma } from "../../lib/prisma.js";

type NoteInput = {
  visibility: "participant" | "instructor";
  body: string;
};

type CheckInput = {
  prompt: string;
  selectedIndex: number;
  correct: boolean;
  feedback?: string;
};

export class LearningService {
  async state(lessonId: string, userId: string, role: Role) {
    await this.ensureLesson(lessonId);
    const notes = await prisma.lessonNote.findMany({
      where: {
        lessonId,
        userId,
        visibility: role === "student" ? "participant" : { in: ["participant", "instructor"] }
      }
    });
    const checks = await prisma.lessonCheckResult.findMany({
      where: { lessonId, userId },
      orderBy: { updatedAt: "desc" }
    });
    return { notes, checks };
  }

  async saveNote(lessonId: string, userId: string, role: Role, input: NoteInput) {
    await this.ensureLesson(lessonId);
    if (input.visibility === "instructor" && !["admin", "instructor"].includes(role)) {
      throw new HttpError(403, "Only instructors can save instructor notes");
    }
    return prisma.lessonNote.upsert({
      where: { lessonId_userId_visibility: { lessonId, userId, visibility: input.visibility } },
      create: {
        lessonId,
        userId,
        visibility: input.visibility,
        body: input.body
      },
      update: { body: input.body }
    });
  }

  async saveCheckResult(lessonId: string, userId: string, input: CheckInput) {
    await this.ensureLesson(lessonId);
    return prisma.lessonCheckResult.upsert({
      where: { lessonId_userId_prompt: { lessonId, userId, prompt: input.prompt } },
      create: {
        lessonId,
        userId,
        prompt: input.prompt,
        selectedIndex: input.selectedIndex,
        correct: input.correct,
        feedback: input.feedback
      },
      update: {
        selectedIndex: input.selectedIndex,
        correct: input.correct,
        feedback: input.feedback
      }
    });
  }

  private async ensureLesson(lessonId: string) {
    const lesson = await prisma.lesson.findFirst({ where: { id: lessonId, deletedAt: null } });
    if (!lesson) throw new HttpError(404, "Lesson not found");
    return lesson;
  }
}
