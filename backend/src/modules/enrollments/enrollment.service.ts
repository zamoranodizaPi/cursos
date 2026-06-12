import { HttpError } from "../../lib/http.js";
import { prisma } from "../../lib/prisma.js";

export class EnrollmentService {
  async listCourseCohorts(courseId: string) {
    await this.ensureCourse(courseId);
    await this.ensureActiveCohort(courseId);
    return prisma.courseCohort.findMany({
      where: { courseId },
      orderBy: { createdAt: "desc" },
      include: {
        _count: { select: { enrollments: true, liveSessions: true } }
      }
    });
  }

  async createCourseCohort(courseId: string, name?: string) {
    const course = await this.ensureCourse(courseId);
    await prisma.liveSession.updateMany({
      where: { courseId, status: "active" },
      data: { status: "closed", closedAt: new Date() }
    });

    await prisma.courseCohort.updateMany({
      where: { courseId, status: "active" },
      data: { status: "closed", endsAt: new Date() }
    });

    return prisma.courseCohort.create({
      data: {
        courseId,
        name: name?.trim() || `${course.title} · Nueva generación`,
        status: "active",
        startsAt: new Date()
      },
      include: {
        _count: { select: { enrollments: true, liveSessions: true } }
      }
    });
  }

  async getActiveCohort(courseId: string) {
    await this.ensureCourse(courseId);
    return this.ensureActiveCohort(courseId);
  }

  async listCourseEnrollments(courseId: string) {
    const cohort = await this.ensureActiveCohort(courseId);
    return prisma.enrollment.findMany({
      where: { courseId, cohortId: cohort.id },
      orderBy: { enrolledAt: "desc" },
      include: {
        user: { select: { id: true, name: true, email: true, role: true } },
        course: { select: { id: true, title: true } },
        cohort: { select: { id: true, name: true, status: true, startsAt: true } }
      }
    });
  }

  async enroll(courseId: string, userId: string) {
    await this.ensureCourse(courseId);
    const cohort = await this.ensureActiveCohort(courseId);

    const existingEnrollment = await prisma.enrollment.findFirst({
      where: { courseId, userId, cohortId: cohort.id }
    });

    const enrollment = await prisma.enrollment.upsert({
      where: { courseId_userId_cohortId: { courseId, userId, cohortId: cohort.id } },
      update: { status: "active" },
      create: { courseId, userId, cohortId: cohort.id },
      include: {
        user: { select: { id: true, name: true, email: true, role: true } },
        course: { select: { id: true, title: true } },
        cohort: { select: { id: true, name: true, status: true, startsAt: true } }
      }
    });

    if (!existingEnrollment) {
      await prisma.course.update({
        where: { id: courseId },
        data: { enrollmentCount: { increment: 1 } }
      });
    }

    return enrollment;
  }

  async updateEnrollmentStatus(id: string, status: "active" | "completed" | "cancelled") {
    const existing = await prisma.enrollment.findUnique({ where: { id } });
    if (!existing) throw new HttpError(404, "Enrollment not found");

    return prisma.enrollment.update({
      where: { id },
      data: {
        status,
        completedAt: status === "completed" ? new Date() : null
      },
      include: {
        user: { select: { id: true, name: true, email: true, role: true } },
        course: { select: { id: true, title: true } }
      }
    });
  }

  listMyCourses(userId: string) {
    return prisma.enrollment.findMany({
      where: { userId },
      orderBy: { enrolledAt: "desc" },
      include: {
        course: {
          include: {
            instructor: { select: { id: true, name: true, email: true } },
            modules: {
              where: { deletedAt: null },
              orderBy: { position: "asc" },
              include: {
                lessons: {
                  where: { deletedAt: null },
                  orderBy: { position: "asc" }
                }
              }
            }
          }
        },
        cohort: { select: { id: true, name: true, status: true, startsAt: true } }
      }
    });
  }

  private async ensureCourse(courseId: string) {
    const course = await prisma.course.findFirst({
      where: { id: courseId, deletedAt: null }
    });
    if (!course) throw new HttpError(404, "Course not found");
    return course;
  }

  private async ensureActiveCohort(courseId: string) {
    const active = await prisma.courseCohort.findFirst({
      where: { courseId, status: "active" },
      orderBy: { createdAt: "desc" }
    });
    if (active) return active;

    const course = await this.ensureCourse(courseId);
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
}
