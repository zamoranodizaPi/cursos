import type { CourseStatus, Difficulty } from "@prisma/client";
import { HttpError } from "../../lib/http.js";
import { prisma } from "../../lib/prisma.js";

type CourseInput = {
  title: string;
  slug: string;
  description?: string;
  category?: string;
  difficulty: Difficulty;
  durationMinutes: number;
  status: CourseStatus;
};

export class CourseService {
  list() {
    return prisma.course.findMany({
      where: { deletedAt: null },
      orderBy: { updatedAt: "desc" },
      include: {
        instructor: { select: { id: true, name: true, email: true } },
        modules: {
          where: { deletedAt: null },
          orderBy: { position: "asc" },
          include: {
            lessons: {
              where: { deletedAt: null },
              orderBy: { position: "asc" },
              include: { contentBlocks: { orderBy: { position: "asc" } } }
            }
          }
        }
      }
    });
  }

  async getById(id: string) {
    const course = await prisma.course.findFirst({
      where: { id, deletedAt: null },
      include: {
        instructor: { select: { id: true, name: true, email: true } },
        modules: {
          where: { deletedAt: null },
          orderBy: { position: "asc" },
          include: {
            lessons: {
              where: { deletedAt: null },
              orderBy: { position: "asc" },
              include: { contentBlocks: { orderBy: { position: "asc" } } }
            }
          }
        }
      }
    });

    if (!course) throw new HttpError(404, "Course not found");
    return course;
  }

  create(input: CourseInput, instructorId: string) {
    return prisma.course.create({
      data: { ...input, instructorId }
    });
  }

  async update(id: string, input: CourseInput) {
    await this.getById(id);
    return prisma.course.update({
      where: { id },
      data: input
    });
  }
}
