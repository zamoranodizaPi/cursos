import { prisma } from "../../lib/prisma.js";

export class AnalyticsService {
  async course(courseId: string) {
    const cohort = await this.ensureActiveCohort(courseId);
    const [course, attempts, enrollments] = await Promise.all([
      prisma.course.findUnique({
        where: { id: courseId },
        include: {
          modules: {
            where: { deletedAt: null },
            include: { lessons: { where: { deletedAt: null } } }
          }
        }
      }),
      prisma.assessmentAttempt.findMany({
        where: {
          status: "submitted",
          assessment: { courseId }
        },
        include: {
          assessment: true,
          answers: {
            include: {
              question: {
                include: { bank: true }
              }
            }
          }
        }
      }),
      prisma.enrollment.findMany({
        where: { courseId, cohortId: cohort.id },
        include: { progress: true }
      })
    ]);

    const totalAttempts = attempts.length;
    const passedAttempts = attempts.filter((attempt) => attempt.passed).length;
    const averageScore = totalAttempts
      ? attempts.reduce((total, attempt) => total + Number(attempt.score || 0), 0) / totalAttempts
      : 0;
    const passRate = totalAttempts ? (passedAttempts / totalAttempts) * 100 : 0;
    const completionRateRaw = enrollments.length
      ? enrollments.reduce((total, enrollment) => total + Number(enrollment.progressPercent || 0), 0) / enrollments.length
      : 0;
    const completionRate = Math.min(100, completionRateRaw);
    const totalTimeSeconds = enrollments.reduce(
      (total, enrollment) => total + enrollment.progress.reduce((sum, item) => sum + item.timeSpentSeconds, 0),
      0
    );

    const failedQuestionMap = new Map<string, { prompt: string; topic: string; count: number }>();
    for (const attempt of attempts) {
      for (const answer of attempt.answers) {
        if (answer.isCorrect) continue;
        const current = failedQuestionMap.get(answer.questionId);
        failedQuestionMap.set(answer.questionId, {
          prompt: answer.question.prompt,
          topic: answer.question.bank?.topic || "General",
          count: (current?.count || 0) + 1
        });
      }
    }

    const mostFailedQuestion = Array.from(failedQuestionMap.values()).sort((a, b) => b.count - a.count)[0] || null;
    const lessonCount = course?.modules.reduce((total, module) => total + module.lessons.length, 0) || 0;

    return {
      courseId,
      cohortId: cohort.id,
      cohortName: cohort.name,
      courseTitle: course?.title || "Curso",
      enrollmentCount: enrollments.length,
      lessonCount,
      totalAttempts,
      passedAttempts,
      passRate,
      averageScore,
      completionRate,
      timeSpentMinutes: Math.round(totalTimeSeconds / 60),
      mostFailedQuestion,
      riskAreas: this.buildRiskAreas(attempts)
    };
  }

  private buildRiskAreas(attempts: any[]) {
    const topicMap = new Map<string, { total: number; wrong: number }>();
    for (const attempt of attempts as any[]) {
      for (const answer of attempt.answers || []) {
        const topic = answer.question?.bank?.topic || "General";
        const current = topicMap.get(topic) || { total: 0, wrong: 0 };
        current.total += 1;
        if (!answer.isCorrect) current.wrong += 1;
        topicMap.set(topic, current);
      }
    }

    return Array.from(topicMap.entries())
      .map(([topic, stats]) => ({
        topic,
        successRate: stats.total ? ((stats.total - stats.wrong) / stats.total) * 100 : 0
      }))
      .sort((a, b) => a.successRate - b.successRate)
      .slice(0, 3);
  }

  private async ensureActiveCohort(courseId: string) {
    const active = await prisma.courseCohort.findFirst({
      where: { courseId, status: "active" },
      orderBy: { createdAt: "desc" }
    });
    if (active) return active;

    const course = await prisma.course.findFirst({ where: { id: courseId, deletedAt: null } });
    if (!course) throw new Error("Course not found");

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
