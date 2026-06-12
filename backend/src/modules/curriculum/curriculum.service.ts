import { Prisma } from "@prisma/client";
import { HttpError } from "../../lib/http.js";
import { prisma } from "../../lib/prisma.js";

export class CurriculumService {
  async createModule(courseId: string, input: { title: string; summary?: string; position?: number }) {
    await this.ensureCourse(courseId);
    const position = input.position ?? (await prisma.courseModule.count({ where: { courseId, deletedAt: null } })) + 1;
    return prisma.courseModule.create({
      data: {
        courseId,
        title: input.title,
        summary: input.summary,
        position
      },
      include: { lessons: true }
    });
  }

  async updateModule(id: string, input: { title?: string; summary?: string; position?: number }) {
    await this.ensureModule(id);
    return prisma.courseModule.update({
      where: { id },
      data: input,
      include: { lessons: { orderBy: { position: "asc" }, include: { contentBlocks: { orderBy: { position: "asc" } } } } }
    });
  }

  async deleteModule(id: string) {
    await this.ensureModule(id);
    return prisma.courseModule.update({
      where: { id },
      data: { deletedAt: new Date() }
    });
  }

  async createLesson(
    moduleId: string,
    input: { title: string; summary?: string; durationMinutes: number; position?: number; status: "draft" | "published" | "archived" }
  ) {
    await this.ensureModule(moduleId);
    const position = input.position ?? (await prisma.lesson.count({ where: { moduleId, deletedAt: null } })) + 1;
    return prisma.lesson.create({
      data: {
        moduleId,
        title: input.title,
        summary: input.summary,
        durationMinutes: input.durationMinutes,
        position,
        status: input.status
      },
      include: { contentBlocks: { orderBy: { position: "asc" } } }
    });
  }

  async updateLesson(
    id: string,
    input: { title?: string; summary?: string; durationMinutes?: number; position?: number; status?: "draft" | "published" | "archived" }
  ) {
    await this.ensureLesson(id);
    return prisma.lesson.update({
      where: { id },
      data: input,
      include: { contentBlocks: { orderBy: { position: "asc" } } }
    });
  }

  async deleteLesson(id: string) {
    await this.ensureLesson(id);
    return prisma.lesson.update({
      where: { id },
      data: { deletedAt: new Date() }
    });
  }

  async createContentBlock(
    lessonId: string,
    input: {
      type: "video" | "image" | "pdf" | "link" | "live_demo" | "quiz" | "assignment" | "note";
      title?: string;
      body?: string;
      assetUrl?: string;
      metadataJson?: Record<string, unknown>;
      position?: number;
    }
  ) {
    await this.ensureLesson(lessonId);
    const position = input.position ?? (await prisma.contentBlock.count({ where: { lessonId } })) + 1;
    return prisma.contentBlock.create({
      data: {
        lessonId,
        type: input.type,
        title: input.title,
        body: input.body,
        assetUrl: input.assetUrl,
        metadataJson: input.metadataJson as Prisma.InputJsonValue | undefined,
        position
      }
    });
  }

  async updateContentBlock(
    id: string,
    input: {
      type?: "video" | "image" | "pdf" | "link" | "live_demo" | "quiz" | "assignment" | "note";
      title?: string;
      body?: string;
      assetUrl?: string;
      metadataJson?: Record<string, unknown>;
      position?: number;
    }
  ) {
    await this.ensureContentBlock(id);
    return prisma.contentBlock.update({
      where: { id },
      data: {
        ...input,
        metadataJson: input.metadataJson as Prisma.InputJsonValue | undefined
      }
    });
  }

  async deleteContentBlock(id: string) {
    await this.ensureContentBlock(id);
    return prisma.contentBlock.delete({ where: { id } });
  }

  private async ensureCourse(id: string) {
    const course = await prisma.course.findFirst({ where: { id, deletedAt: null } });
    if (!course) throw new HttpError(404, "Course not found");
    return course;
  }

  private async ensureModule(id: string) {
    const module = await prisma.courseModule.findFirst({ where: { id, deletedAt: null } });
    if (!module) throw new HttpError(404, "Module not found");
    return module;
  }

  private async ensureLesson(id: string) {
    const lesson = await prisma.lesson.findFirst({ where: { id, deletedAt: null } });
    if (!lesson) throw new HttpError(404, "Lesson not found");
    return lesson;
  }

  private async ensureContentBlock(id: string) {
    const block = await prisma.contentBlock.findUnique({ where: { id } });
    if (!block) throw new HttpError(404, "Content block not found");
    return block;
  }
}
