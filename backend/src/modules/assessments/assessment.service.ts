import { Prisma, type Role } from "@prisma/client";
import { HttpError } from "../../lib/http.js";
import { prisma } from "../../lib/prisma.js";

type AssessmentEditorInput = {
  courseId: string;
  title: string;
  description?: string;
  timeLimitMinutes: number;
  attemptsLimit: number;
  passingScore: number;
  randomization: boolean;
  securityLevel: "basic" | "controlled" | "certification";
  questionSelectionMode: "fixed" | "random";
  questionCount?: number | null;
  topicFilter?: string | null;
  difficultyFilter?: "basic" | "intermediate" | "advanced" | null;
  suspiciousEventLimit: number;
  status: "draft" | "published" | "inactive";
  questionIds?: string[];
  questionItems?: { questionId: string; points: number }[];
};

type AttemptMeta = {
  ipAddress?: string | null;
  userAgent?: string | null;
};

type AttemptExceptionInput = {
  reason: string;
  extensionMinutes?: number;
};

type AttemptGrantInput = {
  userId: string;
  attemptsGranted: number;
  reason: string;
};

type GroupExtensionInput = {
  extensionMinutes: number;
  reason: string;
  includeExpired: boolean;
};

export class AssessmentService {
  async list(userRole: Role) {
    const assessments = await prisma.assessment.findMany({
      orderBy: { updatedAt: "desc" },
      include: {
        course: true,
        questions: {
          orderBy: { position: "asc" },
          include: {
            question: {
              include: {
                bank: true,
                options: { orderBy: { position: "asc" } }
              }
            }
          }
        }
      }
    });
    if (userRole === "student") {
      return assessments.map((assessment) => this.toPublicAssessment(assessment));
    }
    return assessments;
  }

  async create(input: AssessmentEditorInput) {
    const questionItems = this.normalizeAssessmentQuestions(input);
    await this.validateQuestions(questionItems.map((item) => item.questionId));
    return prisma.assessment.create({
      data: {
        courseId: input.courseId,
        title: input.title,
        description: input.description,
        timeLimitMinutes: input.timeLimitMinutes,
        attemptsLimit: input.attemptsLimit,
        passingScore: new Prisma.Decimal(input.passingScore),
        randomization: input.randomization,
        securityLevel: input.securityLevel,
        questionSelectionMode: input.questionSelectionMode,
        questionCount: input.questionSelectionMode === "random" ? input.questionCount : null,
        topicFilter: input.questionSelectionMode === "random" ? input.topicFilter : null,
        difficultyFilter: input.questionSelectionMode === "random" ? input.difficultyFilter : null,
        suspiciousEventLimit: input.suspiciousEventLimit,
        status: input.status,
        questions: {
          create: questionItems.map((item, index) => ({
            questionId: item.questionId,
            points: new Prisma.Decimal(item.points),
            position: index + 1
          }))
        }
      },
      include: this.assessmentInclude()
    });
  }

  async update(id: string, input: AssessmentEditorInput) {
    const existing = await prisma.assessment.findUnique({ where: { id } });
    if (!existing) throw new HttpError(404, "Assessment not found");
    const questionItems = this.normalizeAssessmentQuestions(input);
    await this.validateQuestions(questionItems.map((item) => item.questionId));

    await prisma.assessmentQuestion.deleteMany({ where: { assessmentId: id } });
    return prisma.assessment.update({
      where: { id },
      data: {
        courseId: input.courseId,
        title: input.title,
        description: input.description,
        timeLimitMinutes: input.timeLimitMinutes,
        attemptsLimit: input.attemptsLimit,
        passingScore: new Prisma.Decimal(input.passingScore),
        randomization: input.randomization,
        securityLevel: input.securityLevel,
        questionSelectionMode: input.questionSelectionMode,
        questionCount: input.questionSelectionMode === "random" ? input.questionCount : null,
        topicFilter: input.questionSelectionMode === "random" ? input.topicFilter : null,
        difficultyFilter: input.questionSelectionMode === "random" ? input.difficultyFilter : null,
        suspiciousEventLimit: input.suspiciousEventLimit,
        status: input.status,
        questions: {
          create: questionItems.map((item, index) => ({
            questionId: item.questionId,
            points: new Prisma.Decimal(item.points),
            position: index + 1
          }))
        }
      },
      include: this.assessmentInclude()
    });
  }

  async start(assessmentId: string, userId: string, userRole: Role, meta: AttemptMeta = {}) {
    const assessment = await prisma.assessment.findUnique({
      where: { id: assessmentId },
      include: {
        attempts: { where: { userId } },
        questions: {
          orderBy: { position: "asc" },
          include: {
            question: {
              include: {
                bank: true,
                options: { orderBy: { position: "asc" } }
              }
            }
          }
        }
      }
    });
    if (!assessment) throw new HttpError(404, "Assessment not found");
    if (assessment.status !== "published") throw new HttpError(403, "Assessment is not published");
    if (userRole === "student" && assessment.courseId) {
      const cohort = await this.ensureActiveCohort(assessment.courseId);
      const enrollment = await prisma.enrollment.findFirst({
        where: { courseId: assessment.courseId, cohortId: cohort.id, userId }
      });
      if (!enrollment || !["active", "completed"].includes(enrollment.status)) {
        throw new HttpError(403, "You are not enrolled in this course");
      }
    }
    let expiredOpenAttempt = false;
    const openAttempt = assessment.attempts.find((attempt) => attempt.status === "in_progress" && !attempt.voidedAt);
    if (openAttempt && this.hasAttemptExpired(openAttempt.startedAt, assessment.timeLimitMinutes, openAttempt.timeExtensionSeconds)) {
      expiredOpenAttempt = true;
      await prisma.assessmentAttempt.update({
        where: { id: openAttempt.id },
        data: { status: "expired", submittedAt: new Date(), passed: false, score: new Prisma.Decimal(0) }
      });
    } else if (openAttempt) {
      return {
        attempt: openAttempt,
        assessment: this.snapshotFromAttempt(openAttempt) || this.toPublicAssessment(assessment, this.questionIdsFromAttempt(openAttempt))
      };
    }

    if (userRole !== "admin") {
      const grantedAttempts = await this.getGrantedAttempts(assessment.id, userId);
      const closedAttempts = assessment.attempts
        .filter((attempt) => ["submitted", "expired", "suspicious"].includes(attempt.status) && !attempt.voidedAt)
        .length + (expiredOpenAttempt ? 1 : 0);
      if (closedAttempts >= assessment.attemptsLimit + grantedAttempts) {
        throw new HttpError(403, "Attempts limit reached");
      }
    }

    const selectedQuestionIds = this.selectQuestionIdsForAttempt(assessment);
    const attemptAssessment = this.toPublicAssessment(assessment, selectedQuestionIds);
    const attempt = await prisma.assessmentAttempt.create({
      data: {
        assessmentId,
        userId,
        ipAddress: meta.ipAddress || null,
        userAgent: meta.userAgent || null,
        questionOrder: selectedQuestionIds,
        snapshotJson: attemptAssessment as Prisma.InputJsonValue
      }
    });

    return {
      attempt,
      assessment: attemptAssessment
    };
  }

  async submit(userId: string, input: {
    attemptId: string;
    answers: { questionId: string; selectedOptionId?: string; value?: string | number | boolean }[];
  }) {
    const attempt = await prisma.assessmentAttempt.findFirst({
      where: { id: input.attemptId, userId },
      include: {
        assessment: {
          include: {
            questions: {
              include: {
                question: {
                  include: { options: true }
                }
              }
            }
          }
        }
      }
    });
    if (!attempt) throw new HttpError(404, "Attempt not found");
    if (attempt.status !== "in_progress") throw new HttpError(400, "Attempt already submitted");
    const expired = this.hasAttemptExpired(attempt.startedAt, attempt.assessment.timeLimitMinutes, attempt.timeExtensionSeconds);
    const selectedQuestionIds = this.questionIdsFromAttempt(attempt);
    const assessmentQuestions = selectedQuestionIds.length
      ? attempt.assessment.questions.filter((item) => selectedQuestionIds.includes(item.questionId))
      : attempt.assessment.questions;

    const answerMap = new Map(input.answers.map((answer) => [answer.questionId, answer]));
    let totalPoints = new Prisma.Decimal(0);
    let awardedPoints = new Prisma.Decimal(0);

    for (const answer of input.answers) {
      await this.upsertAnswer(attempt.id, answer);
    }

    for (const assessmentQuestion of assessmentQuestions) {
      const answer = answerMap.get(assessmentQuestion.questionId);
      totalPoints = totalPoints.plus(assessmentQuestion.points);
      const question = assessmentQuestion.question;
      const result = answer ? this.gradeQuestion(question, answer) : { isCorrect: false };
      const pointsAwarded = result.isCorrect ? assessmentQuestion.points : new Prisma.Decimal(0);
      awardedPoints = awardedPoints.plus(pointsAwarded);

      await this.upsertAnswer(attempt.id, {
        questionId: question.id,
        selectedOptionId: answer?.selectedOptionId,
        value: answer?.value,
        isCorrect: result.isCorrect,
        pointsAwarded
      });
    }

    const score = totalPoints.equals(0)
      ? new Prisma.Decimal(0)
      : awardedPoints.div(totalPoints).mul(100);
    const suspicious = attempt.suspiciousEventCount >= attempt.assessment.suspiciousEventLimit;
    const passed = !expired && !suspicious && score.greaterThanOrEqualTo(attempt.assessment.passingScore);

    const updatedAttempt = await prisma.assessmentAttempt.update({
      where: { id: attempt.id },
      data: {
        submittedAt: new Date(),
        score,
        passed,
        completedInSeconds: Math.max(0, Math.round((Date.now() - attempt.startedAt.getTime()) / 1000)),
        status: suspicious ? "suspicious" : expired ? "expired" : "submitted"
      },
      include: {
        answers: {
          include: {
            question: { include: { options: { orderBy: { position: "asc" } } } }
          }
        },
        assessment: true
      }
    });

    const certificate = passed && attempt.assessment.courseId
      ? await this.issueCertificateIfNeeded({
          userId,
          courseId: attempt.assessment.courseId,
          attemptId: attempt.id,
          score
        })
      : null;

    return { ...this.toAttemptReview(updatedAttempt), certificate };
  }

  async saveAnswer(userId: string, input: {
    attemptId: string;
    questionId: string;
    selectedOptionId?: string;
    value?: string | number | boolean | null;
  }) {
    const attempt = await prisma.assessmentAttempt.findFirst({
      where: { id: input.attemptId, userId },
      include: { assessment: true }
    });
    if (!attempt) throw new HttpError(404, "Attempt not found");
    if (attempt.status !== "in_progress") throw new HttpError(400, "Attempt already closed");
    if (this.hasAttemptExpired(attempt.startedAt, attempt.assessment.timeLimitMinutes, attempt.timeExtensionSeconds)) {
      await prisma.assessmentAttempt.update({
        where: { id: attempt.id },
        data: {
          status: "expired",
          submittedAt: new Date(),
          passed: false,
          score: new Prisma.Decimal(0),
          completedInSeconds: Math.max(0, Math.round((Date.now() - attempt.startedAt.getTime()) / 1000))
        }
      });
      throw new HttpError(400, "Attempt expired");
    }
    await this.upsertAnswer(attempt.id, input);
    return { saved: true };
  }

  async recordEvent(userId: string, input: {
    attemptId: string;
    type: string;
    detail?: Record<string, unknown>;
  }) {
    const attempt = await prisma.assessmentAttempt.findFirst({
      where: { id: input.attemptId, userId },
      include: { assessment: true }
    });
    if (!attempt) throw new HttpError(404, "Attempt not found");
    await prisma.assessmentAttemptEvent.create({
      data: {
        attemptId: attempt.id,
        type: input.type,
        detailJson: (input.detail || {}) as Prisma.InputJsonValue
      }
    });
    const suspiciousTypes = new Set(["visibility_hidden", "window_blur", "fullscreen_exit", "copy", "paste", "context_menu", "reload_or_exit"]);
    const shouldCount = suspiciousTypes.has(input.type) && attempt.assessment.securityLevel === "certification";
    if (!shouldCount || attempt.status !== "in_progress") {
      return { recorded: true, suspiciousEventCount: attempt.suspiciousEventCount, status: attempt.status };
    }
    const updated = await prisma.assessmentAttempt.update({
      where: { id: attempt.id },
      data: {
        suspiciousEventCount: { increment: 1 },
        ...(attempt.suspiciousEventCount + 1 >= attempt.assessment.suspiciousEventLimit
          ? {
              status: "suspicious" as const,
              submittedAt: new Date(),
              passed: false,
              score: new Prisma.Decimal(0),
              completedInSeconds: Math.max(0, Math.round((Date.now() - attempt.startedAt.getTime()) / 1000))
            }
          : {})
      }
    });
    return {
      recorded: true,
      suspiciousEventCount: updated.suspiciousEventCount,
      status: updated.status
    };
  }

  async results(userId: string) {
    const attempts = await prisma.assessmentAttempt.findMany({
      where: { userId },
      orderBy: { startedAt: "desc" },
      include: {
        assessment: true,
        answers: {
          include: {
            question: {
              include: { options: { orderBy: { position: "asc" } } }
            }
          }
        }
      }
    });
    return attempts.map((attempt) => this.toAttemptReview(attempt));
  }

  async listAttempts(assessmentId: string) {
    const assessment = await prisma.assessment.findUnique({ where: { id: assessmentId } });
    if (!assessment) throw new HttpError(404, "Assessment not found");
    return prisma.assessmentAttempt.findMany({
      where: { assessmentId },
      orderBy: { startedAt: "desc" },
      include: {
        user: { select: { id: true, name: true, email: true, role: true } },
        answers: true,
        events: { orderBy: { createdAt: "desc" }, take: 5 }
      }
    });
  }

  async reopenAttempt(attemptId: string, actorId: string, input: AttemptExceptionInput) {
    const attempt = await prisma.assessmentAttempt.findUnique({
      where: { id: attemptId },
      include: { assessment: true }
    });
    if (!attempt) throw new HttpError(404, "Attempt not found");
    if (attempt.voidedAt) throw new HttpError(400, "Attempt is voided");
    const extensionSeconds = Math.max(1, input.extensionMinutes || 30) * 60;
    const updated = await prisma.assessmentAttempt.update({
      where: { id: attempt.id },
      data: {
        status: "in_progress",
        submittedAt: null,
        score: null,
        passed: null,
        completedInSeconds: null,
        timeExtensionSeconds: { increment: extensionSeconds },
        reopenedAt: new Date(),
        reopenedById: actorId,
        reopenReason: input.reason
      },
      include: {
        user: { select: { id: true, name: true, email: true, role: true } },
        answers: true,
        events: { orderBy: { createdAt: "desc" }, take: 5 }
      }
    });
    await this.audit({
      assessmentId: attempt.assessmentId,
      attemptId: attempt.id,
      actorId,
      action: "attempt_reopened",
      reason: input.reason,
      detail: { extensionMinutes: input.extensionMinutes || 30 }
    });
    return updated;
  }

  async voidAttempt(attemptId: string, actorId: string, input: AttemptExceptionInput) {
    const attempt = await prisma.assessmentAttempt.findUnique({ where: { id: attemptId } });
    if (!attempt) throw new HttpError(404, "Attempt not found");
    const updated = await prisma.assessmentAttempt.update({
      where: { id: attempt.id },
      data: {
        voidedAt: new Date(),
        voidedById: actorId,
        voidReason: input.reason
      },
      include: {
        user: { select: { id: true, name: true, email: true, role: true } },
        answers: true,
        events: { orderBy: { createdAt: "desc" }, take: 5 }
      }
    });
    await this.audit({
      assessmentId: attempt.assessmentId,
      attemptId: attempt.id,
      actorId,
      action: "attempt_voided",
      reason: input.reason
    });
    return updated;
  }

  async grantAttempt(assessmentId: string, actorId: string, input: AttemptGrantInput) {
    const assessment = await prisma.assessment.findUnique({ where: { id: assessmentId } });
    if (!assessment) throw new HttpError(404, "Assessment not found");
    const user = await prisma.user.findUnique({ where: { id: input.userId } });
    if (!user) throw new HttpError(404, "User not found");
    const grant = await prisma.assessmentAttemptGrant.create({
      data: {
        assessmentId,
        userId: input.userId,
        grantedById: actorId,
        attemptsGranted: input.attemptsGranted,
        reason: input.reason
      }
    });
    await this.audit({
      assessmentId,
      actorId,
      action: "attempt_granted",
      reason: input.reason,
      detail: { userId: input.userId, attemptsGranted: input.attemptsGranted }
    });
    return grant;
  }

  async extendGroup(assessmentId: string, actorId: string, input: GroupExtensionInput) {
    const assessment = await prisma.assessment.findUnique({ where: { id: assessmentId } });
    if (!assessment) throw new HttpError(404, "Assessment not found");
    const statuses: ("in_progress" | "expired")[] = input.includeExpired ? ["in_progress", "expired"] : ["in_progress"];
    const attempts = await prisma.assessmentAttempt.findMany({
      where: {
        assessmentId,
        status: { in: statuses },
        voidedAt: null
      },
      select: { id: true, status: true }
    });
    const extensionSeconds = Math.max(1, input.extensionMinutes) * 60;
    const now = new Date();
    await prisma.assessmentAttempt.updateMany({
      where: { id: { in: attempts.map((attempt) => attempt.id) } },
      data: {
        status: "in_progress",
        submittedAt: null,
        score: null,
        passed: null,
        completedInSeconds: null,
        timeExtensionSeconds: { increment: extensionSeconds },
        reopenedAt: now,
        reopenedById: actorId,
        reopenReason: input.reason
      }
    });
    await this.audit({
      assessmentId,
      actorId,
      action: "group_extension",
      reason: input.reason,
      detail: { extensionMinutes: input.extensionMinutes, affectedAttempts: attempts.length, includeExpired: input.includeExpired }
    });
    return { updated: attempts.length };
  }

  private gradeQuestion(
    question: { type: string; options: { id: string; labelText: string; isCorrect: boolean }[] },
    answer: { selectedOptionId?: string; value?: string | number | boolean }
  ) {
    if (question.type === "numeric") {
      const correct = Number(question.options.find((option) => option.isCorrect)?.labelText);
      const actual = Number(answer.value);
      return { isCorrect: Number.isFinite(actual) && Math.abs(actual - correct) <= 0.01 };
    }

    const selected = question.options.find((option) => option.id === answer.selectedOptionId);
    return { isCorrect: Boolean(selected?.isCorrect) };
  }

  private hasAttemptExpired(startedAt: Date, timeLimitMinutes: number, timeExtensionSeconds = 0) {
    const limitMilliseconds = (Math.max(1, timeLimitMinutes) * 60 + Math.max(0, timeExtensionSeconds)) * 1000;
    return Date.now() - startedAt.getTime() > limitMilliseconds;
  }

  private async getGrantedAttempts(assessmentId: string, userId: string) {
    const grants = await prisma.assessmentAttemptGrant.aggregate({
      where: { assessmentId, userId },
      _sum: { attemptsGranted: true }
    });
    return grants._sum.attemptsGranted || 0;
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

  private audit(input: {
    assessmentId?: string | null;
    attemptId?: string | null;
    actorId?: string | null;
    action: string;
    reason: string;
    detail?: Record<string, unknown>;
  }) {
    return prisma.assessmentAuditLog.create({
      data: {
        assessmentId: input.assessmentId || null,
        attemptId: input.attemptId || null,
        actorId: input.actorId || null,
        action: input.action,
        reason: input.reason,
        detailJson: (input.detail || {}) as Prisma.InputJsonValue
      }
    });
  }

  private async issueCertificateIfNeeded(input: {
    userId: string;
    courseId: string;
    attemptId: string;
    score: Prisma.Decimal;
  }) {
    const existing = await prisma.certificate.findFirst({
      where: {
        userId: input.userId,
        courseId: input.courseId
      },
      include: { course: true }
    });
    if (existing) return existing;

    return prisma.certificate.create({
      data: {
        userId: input.userId,
        courseId: input.courseId,
        assessmentAttemptId: input.attemptId,
        score: input.score,
        verificationId: `TH-${input.attemptId.slice(0, 8).toUpperCase()}`
      },
      include: { course: true }
    });
  }

  private async validateQuestions(questionIds: string[]) {
    const uniqueIds = Array.from(new Set(questionIds));
    if (uniqueIds.length !== questionIds.length) throw new HttpError(400, "Question list contains duplicates");
    const count = await prisma.question.count({ where: { id: { in: uniqueIds } } });
    if (count !== uniqueIds.length) throw new HttpError(400, "One or more questions do not exist");
  }

  private async upsertAnswer(
    attemptId: string,
    answer: {
      questionId: string;
      selectedOptionId?: string;
      value?: string | number | boolean | null;
      isCorrect?: boolean | null;
      pointsAwarded?: Prisma.Decimal;
    }
  ) {
    const existing = await prisma.assessmentAnswer.findFirst({
      where: { attemptId, questionId: answer.questionId },
      orderBy: { id: "asc" }
    });
    const payload = {
        selectedOptionId: answer.selectedOptionId,
        responseJson: { value: answer.value ?? null } as Prisma.InputJsonValue,
        ...(typeof answer.isCorrect === "boolean" ? { isCorrect: answer.isCorrect } : {}),
        ...(answer.pointsAwarded ? { pointsAwarded: answer.pointsAwarded } : {})
    };
    if (existing) {
      return prisma.assessmentAnswer.update({
        where: { id: existing.id },
        data: payload
      });
    }
    return prisma.assessmentAnswer.create({
      data: {
        attemptId,
        questionId: answer.questionId,
        ...payload
      }
    });
  }

  private questionIdsFromAttempt(attempt: { questionOrder?: Prisma.JsonValue | null }) {
    return Array.isArray(attempt.questionOrder)
      ? attempt.questionOrder.filter((value): value is string => typeof value === "string")
      : [];
  }

  private snapshotFromAttempt(attempt: { snapshotJson?: Prisma.JsonValue | null }) {
    return attempt.snapshotJson && typeof attempt.snapshotJson === "object" && !Array.isArray(attempt.snapshotJson)
      ? attempt.snapshotJson
      : null;
  }

  private selectQuestionIdsForAttempt(assessment: {
    randomization: boolean;
    questionSelectionMode: string;
    questionCount: number | null;
    topicFilter: string | null;
    difficultyFilter: string | null;
    questions: {
      questionId: string;
      question: {
        difficulty: string;
        bank?: { topic: string | null; category: string | null } | null;
      };
    }[];
  }) {
    let pool = [...assessment.questions];
    if (assessment.topicFilter) {
      const filter = assessment.topicFilter.trim().toLowerCase();
      pool = pool.filter((item) => {
        const topic = item.question.bank?.topic?.toLowerCase() || "";
        const category = item.question.bank?.category?.toLowerCase() || "";
        return topic.includes(filter) || category.includes(filter);
      });
    }
    if (assessment.difficultyFilter) {
      pool = pool.filter((item) => item.question.difficulty === assessment.difficultyFilter);
    }
    if (assessment.randomization || assessment.questionSelectionMode === "random") {
      pool = this.shuffle(pool);
    }
    const limit = assessment.questionSelectionMode === "random" && assessment.questionCount
      ? assessment.questionCount
      : pool.length;
    return pool.slice(0, limit).map((item) => item.questionId);
  }

  private shuffle<T>(items: T[]) {
    const copy = [...items];
    for (let index = copy.length - 1; index > 0; index--) {
      const swapIndex = Math.floor(Math.random() * (index + 1));
      [copy[index], copy[swapIndex]] = [copy[swapIndex], copy[index]];
    }
    return copy;
  }

  private normalizeAssessmentQuestions(input: AssessmentEditorInput) {
    const items = input.questionItems?.length
      ? input.questionItems
      : (input.questionIds || []).map((questionId) => ({ questionId, points: 1 }));
    return items.map((item) => ({
      questionId: item.questionId,
      points: Math.max(0.01, Number(item.points || 1))
    }));
  }

  private toAttemptReview(attempt: any) {
    return {
      ...attempt,
      answers: (attempt.answers || []).map((answer: any) => ({
        ...answer,
        question: answer.question ? {
          ...answer.question,
          options: (answer.question.options || []).map((option: any) => ({
            id: option.id,
            labelText: option.labelText,
            position: option.position
          }))
        } : answer.question
      }))
    };
  }

  private assessmentInclude() {
    return {
      course: true,
      questions: {
        orderBy: { position: "asc" as const },
        include: {
          question: {
            include: {
              bank: true,
              options: { orderBy: { position: "asc" as const } }
            }
          }
        }
      }
    };
  }

  private toPublicAssessment(assessment: {
    id: string;
    title: string;
    description: string | null;
    timeLimitMinutes: number;
    attemptsLimit: number;
    passingScore: Prisma.Decimal;
    randomization?: boolean;
    securityLevel?: string;
    questionSelectionMode?: string;
    questionCount?: number | null;
    topicFilter?: string | null;
    difficultyFilter?: string | null;
    suspiciousEventLimit?: number;
    status?: string;
    questions: {
      questionId?: string;
      points: Prisma.Decimal;
      question: {
        id: string;
        type: string;
        prompt: string;
        explanation: string | null;
        difficulty: string;
        options: { id: string; labelText: string; position: number }[];
      };
    }[];
  }, selectedQuestionIds: string[] = []) {
    const selected = selectedQuestionIds.length ? new Set(selectedQuestionIds) : null;
    const orderedQuestions = selected
      ? selectedQuestionIds
          .map((id) => assessment.questions.find((item) => item.question.id === id || item.questionId === id))
          .filter(Boolean) as typeof assessment.questions
      : assessment.questions;
    const securityLevel = assessment.securityLevel || "basic";
    return {
      id: assessment.id,
      title: assessment.title,
      description: assessment.description,
      timeLimitMinutes: assessment.timeLimitMinutes,
      attemptsLimit: assessment.attemptsLimit,
      passingScore: assessment.passingScore,
      randomization: Boolean(assessment.randomization),
      securityLevel,
      questionSelectionMode: assessment.questionSelectionMode || "fixed",
      questionCount: assessment.questionCount || null,
      topicFilter: assessment.topicFilter || null,
      difficultyFilter: assessment.difficultyFilter || null,
      suspiciousEventLimit: assessment.suspiciousEventLimit || 3,
      securityPolicy: {
        hideCorrectAnswers: true,
        lockNavigation: securityLevel === "controlled" || securityLevel === "certification",
        autosave: securityLevel === "controlled" || securityLevel === "certification",
        requireFullscreen: securityLevel === "certification",
        trackFocusEvents: securityLevel === "certification",
        blockCopyPaste: securityLevel === "certification",
        blockTextSelection: securityLevel === "certification",
        markSuspiciousOnEvents: securityLevel === "certification"
      },
      questions: orderedQuestions.map((item) => {
        const options = assessment.randomization ? this.shuffle(item.question.options) : item.question.options;
        return {
        points: item.points,
        question: {
          id: item.question.id,
          type: item.question.type,
          prompt: item.question.prompt,
          difficulty: item.question.difficulty,
          options: options.map((option) => ({
            id: option.id,
            labelText: option.labelText,
            position: option.position
          }))
        }
      };
      })
    };
  }
}
