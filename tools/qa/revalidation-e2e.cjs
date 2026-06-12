#!/usr/bin/env node

const { spawnSync } = require("node:child_process");
const path = require("node:path");

const BASE_URL = process.env.TRAINING_HUB_API_URL || "http://localhost:3000";
const PASSWORD = process.env.TRAINING_HUB_QA_PASSWORD || "TrainingHub123!";
const AUTO_CLEANUP = process.env.TRAINING_HUB_QA_AUTOCLEAN !== "false" && !process.argv.includes("--skip-cleanup");
const runId = new Date().toISOString().replace(/[-:.TZ]/g, "").slice(0, 14);
const results = [];

function record(status, name, detail = "") {
  results.push({ status, name, detail });
  const suffix = detail ? ` - ${detail}` : "";
  console.log(`[${status}] ${name}${suffix}`);
}

function pass(name, detail = "") {
  record("PASS", name, detail);
}

function fail(name, detail = "") {
  record("FAIL", name, detail);
}

async function request(path, token, options = {}) {
  const response = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers: {
      ...(options.headers || {}),
      ...(token ? { authorization: `Bearer ${token}` } : {}),
      "content-type": "application/json"
    }
  });

  const contentType = response.headers.get("content-type") || "";
  const body = contentType.includes("application/json")
    ? await response.json()
    : await response.text();

  return { status: response.status, body };
}

async function login(email) {
  const response = await request("/auth/login", null, {
    method: "POST",
    body: JSON.stringify({ email, password: PASSWORD })
  });
  if (response.status !== 200 || !response.body.accessToken) {
    throw new Error(`Login fallido para ${email}: HTTP ${response.status}`);
  }
  return response.body;
}

function assertStatus(name, response, expected) {
  const allowed = Array.isArray(expected) ? expected : [expected];
  if (allowed.includes(response.status)) {
    pass(name, `HTTP ${response.status}`);
    return;
  }
  fail(name, `HTTP ${response.status}; esperado ${allowed.join(" o ")}; ${formatBody(response.body)}`);
}

function formatBody(body) {
  return typeof body === "string" ? body.slice(0, 240) : JSON.stringify(body).slice(0, 240);
}

function ensure(condition, name, detail = "") {
  if (condition) pass(name, detail);
  else fail(name, detail || "Condición no cumplida");
}

function hasAnswerKeyLeak(value) {
  if (!value || typeof value !== "object") return false;
  if (Object.prototype.hasOwnProperty.call(value, "isCorrect")) return true;
  if (Object.prototype.hasOwnProperty.call(value, "explanation")) return true;
  return Object.values(value).some((item) => {
    if (Array.isArray(item)) return item.some(hasAnswerKeyLeak);
    return hasAnswerKeyLeak(item);
  });
}

function cleanupQaData() {
  if (!AUTO_CLEANUP) {
    console.log("\nLimpieza automatica omitida. Ejecuta npm.cmd run qa:cleanup cuando termines de revisar los datos QA.");
    return;
  }

  console.log("\nLimpieza automatica de datos QA...");
  const cleanupPath = path.resolve(__dirname, "cleanup-qa-data.cjs");
  const result = spawnSync(process.execPath, [cleanupPath], {
    stdio: "inherit",
    shell: false,
    env: process.env
  });

  if (result.status === 0) {
    pass("Limpieza automatica QA", "datos temporales removidos");
  } else {
    fail("Limpieza automatica QA", `codigo de salida ${result.status ?? "desconocido"}`);
  }
}

async function submitAttempt(token, attempt, assessment, selectedLabel = "Respuesta incorrecta") {
  const question = assessment.questions?.[0]?.question || assessment.questions?.[0];
  const option = question?.options?.find((item) => item.labelText === selectedLabel) || question?.options?.[0];
  if (!attempt?.id || !question?.id || !option?.id) {
    throw new Error("El intento QA no tiene pregunta u opción válida para enviar.");
  }

  const response = await request("/assessments/submit", token, {
    method: "POST",
    body: JSON.stringify({
      attemptId: attempt.id,
      answers: [{
        questionId: question.id,
        selectedOptionId: option.id
      }]
    })
  });
  assertStatus("Enviar intento", response, 200);
  return response.body;
}

async function run() {
  console.log("\nTraining Hub Revalidation E2E");
  console.log(`API: ${BASE_URL}`);
  console.log(`Run: ${runId}\n`);

  const admin = await login("admin@traininghub.local");
  const instructor = await login("instructor@traininghub.local");
  pass("Login de perfiles operativos", "admin e instructor");

  const courses = await request("/courses", admin.accessToken);
  assertStatus("Admin consulta cursos", courses, 200);
  const course = courses.body[0];
  if (!course?.id) throw new Error("No hay curso base para el E2E de revalidación.");

  const qaUserEmail = `qa.revalidacion.${runId}@traininghub.local`;
  const user = await request("/users", admin.accessToken, {
    method: "POST",
    body: JSON.stringify({
      name: `QA Revalidación ${runId}`,
      email: qaUserEmail,
      password: PASSWORD,
      role: "student",
      moduleAccess: ["dashboard", "course", "player", "certificates"]
    })
  });
  assertStatus("Admin crea participante QA", user, 201);

  const enrollment = await request(`/courses/${course.id}/enrollments`, admin.accessToken, {
    method: "POST",
    body: JSON.stringify({ userId: user.body.id })
  });
  assertStatus("Admin inscribe participante QA", enrollment, 201);

  const participant = await login(qaUserEmail);
  pass("Participante QA inicia sesión", qaUserEmail);

  const question = await request("/questions", instructor.accessToken, {
    method: "POST",
    body: JSON.stringify({
      bank: {
        courseId: course.id,
        name: `QA Revalidación ${runId}`,
        category: "QA",
        topic: "Revalidación presencial"
      },
      type: "multiple_choice",
      prompt: `Qué debe hacer el instructor si un participante pierde el intento por una emergencia ${runId}`,
      explanation: "Debe documentar la excepción y revalidar desde Gestión de intentos.",
      difficulty: "basic",
      weight: 1,
      options: [
        { labelText: "Registrar excepción y otorgar revalidación", isCorrect: true },
        { labelText: "Respuesta incorrecta", isCorrect: false }
      ]
    })
  });
  assertStatus("Instructor crea pregunta QA", question, 201);

  const assessment = await request("/assessments", instructor.accessToken, {
    method: "POST",
    body: JSON.stringify({
      courseId: course.id,
      title: `QA Revalidación presencial ${runId}`,
      description: "Evaluación mínima para validar agotamiento, revalidación y trazabilidad de intentos.",
      timeLimitMinutes: 5,
      attemptsLimit: 1,
      passingScore: 80,
      randomization: false,
      securityLevel: "controlled",
      questionSelectionMode: "fixed",
      suspiciousEventLimit: 3,
      status: "published",
      questionItems: [{ questionId: question.body.id, points: 10 }]
    })
  });
  assertStatus("Instructor publica evaluación QA de un intento", assessment, 201);

  const firstStart = await request("/assessments/start", participant.accessToken, {
    method: "POST",
    body: JSON.stringify({ assessmentId: assessment.body.id })
  });
  assertStatus("Participante inicia primer intento", firstStart, 201);
  ensure(!hasAnswerKeyLeak(firstStart.body), "Intento no expone claves", "sin isCorrect ni explanation");

  await submitAttempt(participant.accessToken, firstStart.body.attempt, firstStart.body.assessment);

  const blockedStart = await request("/assessments/start", participant.accessToken, {
    method: "POST",
    body: JSON.stringify({ assessmentId: assessment.body.id })
  });
  assertStatus("Participante queda bloqueado por límite de intentos", blockedStart, 403);
  ensure(
    String(blockedStart.body?.message || "").includes("Attempts limit reached"),
    "Bloqueo usa causa esperada",
    blockedStart.body?.message || "sin mensaje"
  );

  const attemptsAfterBlock = await request(`/assessments/${assessment.body.id}/attempts`, instructor.accessToken);
  assertStatus("Instructor consulta intentos", attemptsAfterBlock, 200);
  const firstAttemptReview = attemptsAfterBlock.body.find((item) => item.id === firstStart.body.attempt.id);
  ensure(Boolean(firstAttemptReview), "Intento agotado visible para instructor", firstAttemptReview?.status || "");

  const grant = await request(`/assessments/${assessment.body.id}/grants`, instructor.accessToken, {
    method: "POST",
    body: JSON.stringify({
      userId: user.body.id,
      attemptsGranted: 1,
      reason: "Emergencia operativa documentada durante evaluación presencial."
    })
  });
  assertStatus("Instructor otorga intento extra", grant, 201);

  const secondStart = await request("/assessments/start", participant.accessToken, {
    method: "POST",
    body: JSON.stringify({ assessmentId: assessment.body.id })
  });
  assertStatus("Participante inicia después del intento extra", secondStart, 201);
  ensure(secondStart.body.attempt?.id !== firstStart.body.attempt.id, "Intento extra crea nuevo intento", secondStart.body.attempt?.id || "");
  await submitAttempt(participant.accessToken, secondStart.body.attempt, secondStart.body.assessment);

  const blockedAfterGrantUsed = await request("/assessments/start", participant.accessToken, {
    method: "POST",
    body: JSON.stringify({ assessmentId: assessment.body.id })
  });
  assertStatus("Participante vuelve a quedar bloqueado tras usar el extra", blockedAfterGrantUsed, 403);

  const reopen = await request(`/assessments/attempts/${secondStart.body.attempt.id}/reopen`, instructor.accessToken, {
    method: "POST",
    body: JSON.stringify({
      reason: "Se reabre por interrupción presencial validada por el instructor.",
      extensionMinutes: 15
    })
  });
  assertStatus("Instructor reabre intento cerrado", reopen, 200);
  ensure(reopen.body.status === "in_progress", "Intento reabierto queda en progreso", reopen.body.status);
  ensure(Number(reopen.body.timeExtensionSeconds || 0) >= 900, "Reapertura agrega tiempo", `${reopen.body.timeExtensionSeconds || 0}s`);

  const resumed = await request("/assessments/start", participant.accessToken, {
    method: "POST",
    body: JSON.stringify({ assessmentId: assessment.body.id })
  });
  assertStatus("Participante retoma intento reabierto", resumed, 201);
  ensure(resumed.body.attempt?.id === secondStart.body.attempt.id, "Retoma el mismo intento reabierto", resumed.body.attempt?.id || "");

  await submitAttempt(participant.accessToken, resumed.body.attempt, resumed.body.assessment);

  const voided = await request(`/assessments/attempts/${firstStart.body.attempt.id}/void`, instructor.accessToken, {
    method: "POST",
    body: JSON.stringify({
      reason: "Se anula intento inicial por emergencia presencial documentada."
    })
  });
  assertStatus("Instructor anula intento inicial", voided, 200);
  ensure(Boolean(voided.body.voidedAt), "Intento anulado queda trazado", voided.body.voidedAt || "");

  const replacementStart = await request("/assessments/start", participant.accessToken, {
    method: "POST",
    body: JSON.stringify({ assessmentId: assessment.body.id })
  });
  assertStatus("Participante obtiene nuevo intento tras anulación", replacementStart, 201);
  ensure(
    ![firstStart.body.attempt.id, secondStart.body.attempt.id].includes(replacementStart.body.attempt?.id),
    "Anulación libera capacidad para un intento nuevo",
    replacementStart.body.attempt?.id || ""
  );

  const finalAttempts = await request(`/assessments/${assessment.body.id}/attempts`, instructor.accessToken);
  assertStatus("Instructor ve trazabilidad final", finalAttempts, 200);
  const reviewFirst = finalAttempts.body.find((item) => item.id === firstStart.body.attempt.id);
  const reviewSecond = finalAttempts.body.find((item) => item.id === secondStart.body.attempt.id);
  ensure(Boolean(reviewFirst?.voidedAt), "Trazabilidad conserva anulación", reviewFirst?.voidReason || "");
  ensure(Boolean(reviewSecond?.reopenedAt), "Trazabilidad conserva reapertura", reviewSecond?.reopenReason || "");
}

run()
  .catch((error) => {
    fail("E2E abortado", error.message);
  })
  .finally(() => {
    cleanupQaData();
    const failed = results.filter((item) => item.status === "FAIL").length;
    const passed = results.filter((item) => item.status === "PASS").length;
    console.log(`\nResultado: ${passed} PASS, ${failed} FAIL`);
    process.exitCode = failed ? 1 : 0;
  });
