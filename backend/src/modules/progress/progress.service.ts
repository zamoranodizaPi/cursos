import { Prisma } from "@prisma/client";
import { HttpError } from "../../lib/http.js";
import { prisma } from "../../lib/prisma.js";

export class ProgressService {
  async update(
    userId: string,
    input: {
      courseId: string;
      lessonId: string;
      progressPercent: number;
      timeSpentSeconds: number;
      status: "not_started" | "in_progress" | "completed";
    }
  ) {
    const cohort = await this.ensureActiveCohort(input.courseId);
    const enrollment = await prisma.enrollment.findFirst({
      where: { courseId: input.courseId, userId, cohortId: cohort.id }
    });
    if (!enrollment) throw new HttpError(404, "Enrollment not found");

    const lesson = await prisma.lesson.findFirst({
      where: {
        id: input.lessonId,
        module: { courseId: input.courseId }
      }
    });
    if (!lesson) throw new HttpError(404, "Lesson not found for course");

    const progress = await prisma.progress.upsert({
      where: { enrollmentId_lessonId: { enrollmentId: enrollment.id, lessonId: input.lessonId } },
      update: {
        status: input.status,
        progressPercent: new Prisma.Decimal(input.progressPercent),
        timeSpentSeconds: { increment: input.timeSpentSeconds },
        lastSeenAt: new Date(),
        completedAt: input.status === "completed" ? new Date() : null
      },
      create: {
        enrollmentId: enrollment.id,
        userId,
        lessonId: input.lessonId,
        status: input.status,
        progressPercent: new Prisma.Decimal(input.progressPercent),
        timeSpentSeconds: input.timeSpentSeconds,
        lastSeenAt: new Date(),
        completedAt: input.status === "completed" ? new Date() : null
      }
    });

    await this.recalculateEnrollment(enrollment.id);
    return progress;
  }

  async getCourseProgress(userId: string, courseId: string) {
    const cohort = await this.ensureActiveCohort(courseId);
    const enrollment = await prisma.enrollment.findFirst({
      where: { courseId, userId, cohortId: cohort.id },
      include: {
        cohort: { select: { id: true, name: true, status: true, startsAt: true } },
        progress: {
          include: { lesson: true },
          orderBy: { updatedAt: "desc" }
        }
      }
    });
    if (!enrollment) throw new HttpError(404, "Enrollment not found");
    return enrollment;
  }

  private async ensureActiveCohort(courseId: string) {
    const active = await prisma.courseCohort.findFirst({
      where: { courseId, status: "active" },
      orderBy: { createdAt: "desc" }
    });
    if (active) return active;

    const course = await prisma.course.findFirst({ where: { id: courseId, deletedAt: null } });
    if (!course) throw new HttpError(404, "Course not found");

    const cohort = await prisma.courseCohort.create({
      data: {
        courseId,
        name: `${course.title} · Generación inicial`,
        status: "active",
        startsAt: new Date()
      }
    });

    await prisma.enrollment.updateMany({
      where: { courseId, cohortId: null },
      data: { cohortId: cohort.id }
    });

    return cohort;
  }

  private async recalculateEnrollment(enrollmentId: string) {
    const enrollment = await prisma.enrollment.findUnique({
      where: { id: enrollmentId },
      include: {
        course: {
          include: {
            modules: {
              where: { deletedAt: null },
              include: { lessons: { where: { deletedAt: null } } }
            }
          }
        },
        progress: true
      }
    });
    if (!enrollment) return;

    const lessonCount = enrollment.course.modules.reduce((total, module) => total + module.lessons.length, 0);
    if (lessonCount === 0) return;

    const completedCount = enrollment.progress.filter((item) => item.status === "completed").length;
    const progressPercent = new Prisma.Decimal((completedCount / lessonCount) * 100);

    await prisma.enrollment.update({
      where: { id: enrollmentId },
      data: {
        progressPercent,
        status: completedCount === lessonCount ? "completed" : "active",
        completedAt: completedCount === lessonCount ? new Date() : null
      }
    });
  }
}
