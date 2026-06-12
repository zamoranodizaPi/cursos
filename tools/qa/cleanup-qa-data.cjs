#!/usr/bin/env node

const { spawnSync } = require("node:child_process");
const path = require("node:path");

const containerName = process.env.TRAINING_HUB_BACKEND_CONTAINER || "training-hub-api";
const insideContainer = process.argv.includes("--inside-container");
const dryRun = process.argv.includes("--dry-run");

function run(command, args, options = {}) {
  const result = spawnSync(command, args, {
    stdio: "inherit",
    shell: false,
    ...options
  });
  if (result.status !== 0) {
    process.exitCode = result.status || 1;
    throw new Error(`${command} ${args.join(" ")} falló.`);
  }
}

async function runHost() {
  const localPath = path.resolve(__dirname, "cleanup-qa-data.cjs");
  const remotePath = "/app/cleanup-qa-data.cjs";
  const args = ["exec", containerName, "node", remotePath, "--inside-container"];
  if (dryRun) args.push("--dry-run");

  console.log("\nTraining Hub QA Cleanup");
  console.log(`Contenedor: ${containerName}`);
  console.log(`Modo: ${dryRun ? "dry-run" : "limpieza"}\n`);

  run("docker", ["cp", localPath, `${containerName}:${remotePath}`]);
  try {
    run("docker", args);
  } finally {
    spawnSync("docker", ["exec", containerName, "rm", "-f", remotePath], { stdio: "ignore", shell: false });
  }
}

async function runInsideContainer() {
  const { PrismaClient } = require("@prisma/client");
  const prisma = new PrismaClient();

  const qaUserWhere = {
    OR: [
      { email: { startsWith: "qa.revalidacion." } },
      { email: { startsWith: "qa.smoke." } },
      { name: { startsWith: "QA Revalidación" } },
      { name: { startsWith: "QA Revalidacion" } }
    ]
  };
  const qaAssessmentWhere = {
    OR: [
      { title: { startsWith: "QA " } },
      { title: { startsWith: "QA Revalidación" } },
      { title: { startsWith: "QA Revalidacion" } }
    ]
  };
  const qaBankWhere = {
    OR: [
      { name: { startsWith: "QA " } },
      { name: { startsWith: "QA Revalidación" } },
      { name: { startsWith: "QA Revalidacion" } }
    ]
  };
  const qaResourceWhere = {
    OR: [
      { title: { startsWith: "QA " } },
      { title: { startsWith: "QA Smoke" } }
    ]
  };
  const qaLiveSessionWhere = {
    OR: [
      { title: { startsWith: "QA " } },
      { title: { startsWith: "QA Smoke" } }
    ]
  };

  const [users, assessments, banks, resources, liveSessions] = await Promise.all([
    prisma.user.findMany({ where: qaUserWhere, select: { id: true, email: true } }),
    prisma.assessment.findMany({ where: qaAssessmentWhere, select: { id: true, title: true } }),
    prisma.questionBank.findMany({
      where: qaBankWhere,
      select: { id: true, name: true, questions: { select: { id: true } } }
    }),
    prisma.learningResource.findMany({ where: qaResourceWhere, select: { id: true, title: true } }),
    prisma.liveSession.findMany({ where: qaLiveSessionWhere, select: { id: true, title: true } })
  ]);

  const userIds = users.map((item) => item.id);
  const assessmentIds = assessments.map((item) => item.id);
  const bankIds = banks.map((item) => item.id);
  const questionIds = banks.flatMap((bank) => bank.questions.map((question) => question.id));
  const resourceIds = resources.map((item) => item.id);
  const liveSessionIds = liveSessions.map((item) => item.id);

  const plan = {
    qaUsers: users.length,
    qaAssessments: assessments.length,
    qaQuestionBanks: banks.length,
    qaQuestions: questionIds.length,
    qaResources: resources.length,
    qaLiveSessions: liveSessions.length
  };

  console.log("Plan de limpieza QA:");
  Object.entries(plan).forEach(([key, value]) => console.log(`- ${key}: ${value}`));

  if (dryRun) {
    await prisma.$disconnect();
    console.log("\nDry-run terminado. No se borró información.");
    return;
  }

  await prisma.$transaction(async (tx) => {
    if (liveSessionIds.length) {
      await tx.liveSessionEvent.deleteMany({ where: { sessionId: { in: liveSessionIds } } });
      await tx.liveSessionAttendance.deleteMany({ where: { sessionId: { in: liveSessionIds } } });
      await tx.liveSession.deleteMany({ where: { id: { in: liveSessionIds } } });
    }

    if (resourceIds.length) {
      await tx.contentBlock.deleteMany({
        where: {
          OR: resourceIds.map((resourceId) => ({
            metadataJson: {
              path: ["resourceId"],
              equals: resourceId
            }
          }))
        }
      });
      await tx.learningResource.deleteMany({ where: { id: { in: resourceIds } } });
    }

    if (assessmentIds.length) {
      const attempts = await tx.assessmentAttempt.findMany({
        where: { assessmentId: { in: assessmentIds } },
        select: { id: true }
      });
      const attemptIds = attempts.map((item) => item.id);
      if (attemptIds.length) {
        await tx.certificate.deleteMany({ where: { assessmentAttemptId: { in: attemptIds } } });
        await tx.assessmentAttemptEvent.deleteMany({ where: { attemptId: { in: attemptIds } } });
        await tx.assessmentAnswer.deleteMany({ where: { attemptId: { in: attemptIds } } });
        await tx.assessmentAuditLog.deleteMany({ where: { attemptId: { in: attemptIds } } });
        await tx.assessmentAttempt.deleteMany({ where: { id: { in: attemptIds } } });
      }
      await tx.assessmentAuditLog.deleteMany({ where: { assessmentId: { in: assessmentIds } } });
      await tx.assessmentAttemptGrant.deleteMany({ where: { assessmentId: { in: assessmentIds } } });
      await tx.assessmentQuestion.deleteMany({ where: { assessmentId: { in: assessmentIds } } });
      await tx.assessment.deleteMany({ where: { id: { in: assessmentIds } } });
    }

    if (questionIds.length) {
      await tx.assessmentQuestion.deleteMany({ where: { questionId: { in: questionIds } } });
      await tx.assessmentAnswer.deleteMany({ where: { questionId: { in: questionIds } } });
      await tx.questionOption.deleteMany({ where: { questionId: { in: questionIds } } });
      await tx.question.deleteMany({ where: { id: { in: questionIds } } });
    }
    if (bankIds.length) {
      await tx.questionBank.deleteMany({ where: { id: { in: bankIds } } });
    }

    if (userIds.length) {
      const userAttempts = await tx.assessmentAttempt.findMany({
        where: { userId: { in: userIds } },
        select: { id: true }
      });
      const userAttemptIds = userAttempts.map((item) => item.id);
      if (userAttemptIds.length) {
        await tx.certificate.deleteMany({ where: { assessmentAttemptId: { in: userAttemptIds } } });
        await tx.assessmentAttemptEvent.deleteMany({ where: { attemptId: { in: userAttemptIds } } });
        await tx.assessmentAnswer.deleteMany({ where: { attemptId: { in: userAttemptIds } } });
        await tx.assessmentAuditLog.deleteMany({ where: { attemptId: { in: userAttemptIds } } });
        await tx.assessmentAttempt.deleteMany({ where: { id: { in: userAttemptIds } } });
      }

      const enrollments = await tx.enrollment.findMany({
        where: { userId: { in: userIds } },
        select: { id: true }
      });
      const enrollmentIds = enrollments.map((item) => item.id);
      await tx.liveSessionAttendance.deleteMany({ where: { userId: { in: userIds } } });
      await tx.liveSessionEvent.deleteMany({ where: { actorId: { in: userIds } } });
      await tx.progress.deleteMany({ where: { OR: [{ userId: { in: userIds } }, { enrollmentId: { in: enrollmentIds } }] } });
      await tx.enrollment.deleteMany({ where: { id: { in: enrollmentIds } } });
      await tx.lessonNote.deleteMany({ where: { userId: { in: userIds } } });
      await tx.lessonCheckResult.deleteMany({ where: { userId: { in: userIds } } });
      await tx.assessmentAttemptGrant.deleteMany({ where: { userId: { in: userIds } } });
      await tx.certificate.deleteMany({ where: { userId: { in: userIds } } });
      await tx.user.deleteMany({ where: { id: { in: userIds } } });
    }
  });

  await prisma.$disconnect();
  console.log("\nLimpieza QA terminada.");
}

(insideContainer ? runInsideContainer() : runHost())
  .catch(async (error) => {
    console.error(`\n[FAIL] ${error.message}`);
    process.exitCode = process.exitCode || 1;
  });
