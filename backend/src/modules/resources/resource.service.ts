import { randomUUID } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { ContentBlockType, Role } from "@prisma/client";
import { HttpError } from "../../lib/http.js";
import { prisma } from "../../lib/prisma.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const uploadRoot = path.resolve(__dirname, "../../../uploads");
const publicUploadBase = "/uploads";
const maxUploadBytes = 25 * 1024 * 1024;
const allowedMimePrefixes = ["image/", "video/", "application/pdf", "text/", "application/vnd", "application/msword"];

type UploadInput = {
  courseId: string;
  title: string;
  description?: string;
  type: string;
  scope: string;
  fileName: string;
  mimeType: string;
  dataBase64: string;
};

type UpdateInput = {
  title?: string;
  description?: string;
  type?: string;
  scope?: string;
};

type ReplaceInput = {
  fileName: string;
  mimeType: string;
  dataBase64: string;
};

type LinkInput = {
  lessonId: string;
  resourceId: string;
  title?: string;
  body?: string;
};

type ScriptInput = {
  lessonId: string;
  title: string;
  body?: string;
  stepType: string;
  durationMin: number;
  position?: number;
};

type ScriptUpdateInput = Partial<ScriptInput>;

export class ResourceService {
  async list(courseId: string, role: Role, scope?: string) {
    this.ensureInstructor(role);
    return prisma.learningResource.findMany({
      where: {
        courseId,
        ...(scope ? { scope } : {})
      },
      orderBy: { createdAt: "desc" }
    });
  }

  async upload(userId: string, role: Role, input: UploadInput) {
    this.ensureInstructor(role);
    await this.ensureCourse(input.courseId);
    this.ensureMime(input.mimeType);

    const buffer = Buffer.from(input.dataBase64.replace(/^data:[^;]+;base64,/, ""), "base64");
    if (!buffer.length) throw new HttpError(400, "Uploaded file is empty");
    if (buffer.byteLength > maxUploadBytes) throw new HttpError(413, "Uploaded file exceeds 25 MB");

    const resourceId = randomUUID();
    const extension = path.extname(input.fileName).toLowerCase();
    const safeFileName = `${resourceId}${extension || this.extensionFromMime(input.mimeType)}`;
    const courseDir = path.join(uploadRoot, input.courseId);
    await mkdir(courseDir, { recursive: true });
    await writeFile(path.join(courseDir, safeFileName), buffer);

    return prisma.learningResource.create({
      data: {
        id: resourceId,
        courseId: input.courseId,
        uploaderId: userId,
        title: input.title,
        description: input.description,
        type: input.type,
        scope: input.scope,
        fileName: input.fileName,
        mimeType: input.mimeType,
        sizeBytes: buffer.byteLength,
        storageKey: safeFileName,
        url: `${publicUploadBase}/${input.courseId}/${safeFileName}`
      }
    });
  }

  async update(role: Role, id: string, input: UpdateInput) {
    this.ensureInstructor(role);
    const resource = await this.ensureResource(id);
    if (input.scope === "preparation") {
      await prisma.contentBlock.deleteMany({
        where: {
          metadataJson: {
            path: ["resourceId"],
            equals: resource.id
          }
        }
      });
    }
    return prisma.learningResource.update({
      where: { id },
      data: input
    });
  }

  async replace(role: Role, id: string, input: ReplaceInput) {
    this.ensureInstructor(role);
    const resource = await this.ensureResource(id);
    this.ensureMime(input.mimeType);
    const buffer = Buffer.from(input.dataBase64.replace(/^data:[^;]+;base64,/, ""), "base64");
    if (!buffer.length) throw new HttpError(400, "Uploaded file is empty");
    if (buffer.byteLength > maxUploadBytes) throw new HttpError(413, "Uploaded file exceeds 25 MB");

    const extension = path.extname(input.fileName).toLowerCase();
    const nextVersion = resource.version + 1;
    const safeFileName = `${resource.id}-v${nextVersion}${extension || this.extensionFromMime(input.mimeType)}`;
    const courseDir = path.join(uploadRoot, resource.courseId);
    await mkdir(courseDir, { recursive: true });
    await writeFile(path.join(courseDir, safeFileName), buffer);

    const updated = await prisma.learningResource.update({
      where: { id },
      data: {
        fileName: input.fileName,
        mimeType: input.mimeType,
        sizeBytes: buffer.byteLength,
        storageKey: safeFileName,
        url: `${publicUploadBase}/${resource.courseId}/${safeFileName}`,
        version: { increment: 1 }
      }
    });

    await prisma.contentBlock.updateMany({
      where: {
        metadataJson: {
          path: ["resourceId"],
          equals: resource.id
        }
      },
      data: {
        assetUrl: updated.url,
        metadataJson: { resourceId: updated.id, mimeType: updated.mimeType, originalFileName: updated.fileName, version: updated.version }
      }
    });

    return updated;
  }

  async download(userId: string, role: Role, id: string) {
    const resource = await this.ensureResource(id);
    if (!["admin", "instructor"].includes(role)) {
      if (resource.scope !== "course_material") throw new HttpError(403, "Resource is private to instructors");
      const enrollment = await prisma.enrollment.findFirst({
        where: { courseId: resource.courseId, userId, status: "active" }
      });
      if (!enrollment) throw new HttpError(403, "Resource is not available for this participant");
      const linked = await prisma.contentBlock.findFirst({
        where: {
          metadataJson: {
            path: ["resourceId"],
            equals: resource.id
          }
        }
      });
      if (!linked) throw new HttpError(403, "Resource is not linked to a lesson");
    }

    if (!resource.storageKey) throw new HttpError(404, "Resource file has not been uploaded yet");
    const storageKey = resource.storageKey;
    const filePath = path.join(uploadRoot, resource.courseId, storageKey);
    const buffer = await readFile(filePath);
    return {
      buffer,
      fileName: resource.fileName,
      mimeType: resource.mimeType
    };
  }

  async linkToLesson(role: Role, input: LinkInput) {
    this.ensureInstructor(role);
    const [lesson, resource] = await Promise.all([
      prisma.lesson.findFirst({ where: { id: input.lessonId, deletedAt: null } }),
      prisma.learningResource.findUnique({ where: { id: input.resourceId } })
    ]);
    if (!lesson) throw new HttpError(404, "Lesson not found");
    if (!resource) throw new HttpError(404, "Resource not found");
    if (resource.scope !== "course_material") {
      throw new HttpError(400, "Preparation resources must be promoted before linking to a lesson");
    }

    const lastBlock = await prisma.contentBlock.findFirst({
      where: { lessonId: input.lessonId },
      orderBy: { position: "desc" }
    });

    return prisma.contentBlock.create({
      data: {
        lessonId: input.lessonId,
        type: this.blockTypeFor(resource.type),
        title: input.title || resource.title,
        body: input.body || resource.description,
        assetUrl: resource.url,
        metadataJson: { resourceId: resource.id, mimeType: resource.mimeType, originalFileName: resource.fileName, version: resource.version },
        position: (lastBlock?.position ?? -1) + 1
      }
    });
  }

  async listScript(role: Role, lessonId: string) {
    this.ensureInstructor(role);
    await this.ensureLesson(lessonId);
    return prisma.lessonScriptStep.findMany({
      where: { lessonId },
      orderBy: { position: "asc" }
    });
  }

  async createScriptStep(userId: string, role: Role, input: ScriptInput) {
    this.ensureInstructor(role);
    await this.ensureLesson(input.lessonId);
    const lastStep = await prisma.lessonScriptStep.findFirst({
      where: { lessonId: input.lessonId },
      orderBy: { position: "desc" }
    });
    return prisma.lessonScriptStep.create({
      data: {
        lessonId: input.lessonId,
        authorId: userId,
        title: input.title,
        body: input.body,
        stepType: input.stepType,
        durationMin: input.durationMin,
        position: input.position ?? ((lastStep?.position ?? -1) + 1)
      }
    });
  }

  async updateScriptStep(role: Role, id: string, input: ScriptUpdateInput) {
    this.ensureInstructor(role);
    return prisma.lessonScriptStep.update({
      where: { id },
      data: {
        title: input.title,
        body: input.body,
        stepType: input.stepType,
        durationMin: input.durationMin,
        position: input.position
      }
    });
  }

  async reorderScriptSteps(role: Role, lessonId: string, orderedIds: string[]) {
    this.ensureInstructor(role);
    await this.ensureLesson(lessonId);
    await prisma.$transaction(
      orderedIds.map((id, position) => prisma.lessonScriptStep.update({
        where: { id },
        data: { position }
      }))
    );
    return this.listScript(role, lessonId);
  }

  async deleteScriptStep(role: Role, id: string) {
    this.ensureInstructor(role);
    await prisma.lessonScriptStep.delete({ where: { id } });
    return { deleted: true };
  }

  private ensureInstructor(role: Role) {
    if (!["admin", "instructor"].includes(role)) {
      throw new HttpError(403, "Only instructors can manage resources");
    }
  }

  private ensureMime(mimeType: string) {
    if (!allowedMimePrefixes.some((allowed) => mimeType.startsWith(allowed))) {
      throw new HttpError(400, "Unsupported file type");
    }
  }

  private extensionFromMime(mimeType: string) {
    if (mimeType.startsWith("image/")) return `.${mimeType.split("/")[1] || "png"}`;
    if (mimeType.startsWith("video/")) return `.${mimeType.split("/")[1] || "mp4"}`;
    if (mimeType === "application/pdf") return ".pdf";
    return ".bin";
  }

  private blockTypeFor(resourceType: string): ContentBlockType {
    if (resourceType === "image") return "image";
    if (resourceType === "video") return "video";
    if (resourceType === "demo") return "live_demo";
    if (resourceType === "link") return "link";
    if (resourceType === "pdf" || resourceType === "document" || resourceType === "spreadsheet") return "pdf";
    return "note";
  }

  private async ensureCourse(courseId: string) {
    const course = await prisma.course.findFirst({ where: { id: courseId, deletedAt: null } });
    if (!course) throw new HttpError(404, "Course not found");
    return course;
  }

  private async ensureResource(id: string) {
    const resource = await prisma.learningResource.findUnique({ where: { id } });
    if (!resource) throw new HttpError(404, "Resource not found");
    return resource;
  }

  private async ensureLesson(lessonId: string) {
    const lesson = await prisma.lesson.findFirst({ where: { id: lessonId, deletedAt: null } });
    if (!lesson) throw new HttpError(404, "Lesson not found");
    return lesson;
  }
}
