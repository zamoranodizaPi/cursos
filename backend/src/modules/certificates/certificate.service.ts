import { prisma } from "../../lib/prisma.js";

export class CertificateService {
  async listForUser(userId: string) {
    await this.ensurePassedAttemptCertificates(userId);
    return prisma.certificate.findMany({
      where: { userId },
      orderBy: { issuedAt: "desc" },
      include: {
        course: true,
        assessmentAttempt: { include: { assessment: true } }
      }
    });
  }

  private async ensurePassedAttemptCertificates(userId: string) {
    const passedAttempts = await prisma.assessmentAttempt.findMany({
      where: {
        userId,
        passed: true,
        status: "submitted",
        assessment: { courseId: { not: null } }
      },
      include: {
        assessment: true,
        certificates: true
      }
    });

    for (const attempt of passedAttempts) {
      if (attempt.certificates.length || !attempt.assessment.courseId || !attempt.score) continue;
      const existingCourseCertificate = await prisma.certificate.findFirst({
        where: {
          userId,
          courseId: attempt.assessment.courseId
        }
      });
      if (existingCourseCertificate) continue;

      await prisma.certificate.create({
        data: {
          userId,
          courseId: attempt.assessment.courseId,
          assessmentAttemptId: attempt.id,
          score: attempt.score,
          verificationId: `TH-${attempt.id.slice(0, 8).toUpperCase()}`
        }
      });
    }
  }

  verify(verificationId: string) {
    return prisma.certificate.findUnique({
      where: { verificationId },
      include: {
        user: { select: { id: true, name: true, email: true } },
        course: true,
        assessmentAttempt: { include: { assessment: true } }
      }
    });
  }
}
