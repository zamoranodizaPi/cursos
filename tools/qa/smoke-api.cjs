#!/usr/bin/env node

const BASE_URL = process.env.TRAINING_HUB_API_URL || "http://localhost:3000";
const PASSWORD = process.env.TRAINING_HUB_QA_PASSWORD || "TrainingHub123!";
const RUN_MUTATIONS = process.env.TRAINING_HUB_QA_MUTATIONS !== "false";
const runId = new Date().toISOString().replace(/[-:.TZ]/g, "").slice(0, 14);
const results = [];

function record(status, name, detail = "") {
  results.push({ status, name, detail });
}

function pass(name, detail = "") {
  record("PASS", name, detail);
}

function fail(name, detail = "") {
  record("FAIL", name, detail);
}

function warn(name, detail = "") {
  record("WARN", name, detail);
}

async function request(path, token, options = {}) {
  const response = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers: {
      ...(options.headers || {}),
      ...(token ? { authorization: `Bearer ${token}` } : {}),
      "content-type": "application/json",
    },
  });

  const contentType = response.headers.get("content-type") || "";
  let body;
  if (contentType.includes("application/json")) {
    body = await response.json();
  } else {
    body = await response.text();
  }

  return { status: response.status, body, contentType };
}

async function login(email) {
  const response = await request("/auth/login", null, {
    method: "POST",
    body: JSON.stringify({ email, password: PASSWORD }),
  });

  if (response.status !== 200 || !response.body.accessToken) {
    throw new Error(`No se pudo iniciar sesión con ${email}: HTTP ${response.status}`);
  }

  return response.body;
}

function assertStatus(name, response, expected) {
  const allowed = Array.isArray(expected) ? expected : [expected];
  if (allowed.includes(response.status)) {
    pass(name, `HTTP ${response.status}`);
    return true;
  }

  fail(name, `HTTP ${response.status}, esperado ${allowed.join(" o ")}. ${formatBody(response.body)}`);
  return false;
}

function formatBody(body) {
  if (typeof body === "string") return body.slice(0, 260);
  return JSON.stringify(body).slice(0, 260);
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

async function run() {
  const health = await request("/health");
  assertStatus("Backend disponible", health, 200);

  const admin = await login("admin@traininghub.local");
  const instructor = await login("instructor@traininghub.local");
  const participant = await login("luis.mercado@traininghub.local");
  pass("Login por roles semilla", "admin, instructor y participante");

  const courses = await request("/courses", admin.accessToken);
  assertStatus("Admin lista cursos", courses, 200);
  const course = courses.body[0];
  if (!course?.id) throw new Error("No hay curso base para ejecutar QA.");

  const firstModule = course.modules?.[0];
  const firstLesson = firstModule?.lessons?.[0];
  if (!firstLesson?.id) throw new Error("El curso base no tiene lecciones.");
  pass("Curso base consistente", `${course.title} · ${course.modules?.length || 0} módulos`);

  const meCourses = await request("/users/me/courses", participant.accessToken);
  assertStatus("Participante consulta sus cursos", meCourses, 200);

  const blockedCourseCreate = await request("/courses", participant.accessToken, {
    method: "POST",
    body: JSON.stringify({
      title: `QA Smoke Curso Bloqueado ${runId}`,
      description: "Esta operación debe rechazarse por permisos.",
      category: "QA",
      difficulty: "basic",
      durationMinutes: 10,
      status: "draft",
    }),
  });
  assertStatus("Participante no crea cursos", blockedCourseCreate, 403);

  const blockedQuestions = await request(`/questions?courseId=${course.id}`, participant.accessToken);
  assertStatus("Participante no consulta banco de preguntas", blockedQuestions, 403);

  const questions = await request(`/questions?courseId=${course.id}`, instructor.accessToken);
  assertStatus("Instructor consulta banco de preguntas", questions, 200);
  if (Array.isArray(questions.body) && questions.body.length > 0) {
    pass("Banco de preguntas con datos", `${questions.body.length} preguntas`);
  } else {
    warn("Banco de preguntas sin datos", "La evaluación no podrá probarse a profundidad.");
  }

  const assessmentsAdmin = await request("/assessments", admin.accessToken);
  assertStatus("Admin consulta evaluaciones", assessmentsAdmin, 200);
  const assessment = assessmentsAdmin.body.find((item) => item.courseId === course.id && !String(item.title || "").startsWith("QA "))
    || assessmentsAdmin.body.find((item) => item.courseId === course.id)
    || assessmentsAdmin.body[0];
  if (!assessment?.id) throw new Error("No hay evaluación para ejecutar QA.");
  pass("Evaluación base consistente", `${assessment.title} · ${assessment.status}`);

  const assessmentsParticipant = await request("/assessments", participant.accessToken);
  assertStatus("Participante consulta evaluaciones públicas", assessmentsParticipant, 200);
  if (hasAnswerKeyLeak(assessmentsParticipant.body)) {
    fail("Evaluaciones públicas sin claves", "Se detectó isCorrect o explanation en payload de participante.");
  } else {
    pass("Evaluaciones públicas sin claves", "No expone respuestas correctas ni explicación.");
  }

  const adminStart = await request("/assessments/start", admin.accessToken, {
    method: "POST",
    body: JSON.stringify({ assessmentId: assessment.id }),
  });
  assertStatus("Admin inicia evaluación sin límite de intentos", adminStart, [200, 201]);

  const participantStart = await request("/assessments/start", participant.accessToken, {
    method: "POST",
    body: JSON.stringify({ assessmentId: assessment.id }),
  });
  assertStatus("Participante inicia evaluación o recibe bloqueo controlado", participantStart, [200, 201, 403]);
  if ([200, 201].includes(participantStart.status)) {
    if (hasAnswerKeyLeak(participantStart.body)) {
      fail("Intento de participante sin claves", "Se detectó isCorrect o explanation al iniciar intento.");
    } else {
      pass("Intento de participante sin claves", "No expone claves durante el intento.");
    }

    const attempt = participantStart.body.attempt;
    const firstQuestion = participantStart.body.assessment?.questions?.[0];
    const firstOption = firstQuestion?.options?.[0];
    if (attempt?.id && firstQuestion?.id) {
      const answer = await request("/assessments/answer", participant.accessToken, {
        method: "POST",
        body: JSON.stringify({
          attemptId: attempt.id,
          questionId: firstQuestion.id,
          selectedOptionId: firstOption?.id,
        }),
      });
      assertStatus("Autosave de respuesta", answer, 200);

      const event = await request("/assessments/event", participant.accessToken, {
        method: "POST",
        body: JSON.stringify({
          attemptId: attempt.id,
          type: "qa_smoke_event",
          detail: { runId },
        }),
      });
      assertStatus("Evento de evaluación registrado", event, 200);
    }
  }

  const progressUpdate = await request("/progress/update", participant.accessToken, {
    method: "POST",
    body: JSON.stringify({
      courseId: course.id,
      lessonId: firstLesson.id,
      progressPercent: 42,
      timeSpentSeconds: 60,
      status: "in_progress",
    }),
  });
  assertStatus("Progreso se actualiza", progressUpdate, 200);

  const progress = await request(`/progress/${course.id}`, participant.accessToken);
  assertStatus("Progreso se consulta", progress, 200);
  const lessonProgress = progress.body.progress?.find((item) => item.lessonId === firstLesson.id);
  if (lessonProgress) pass("Progreso persiste por lección", `${lessonProgress.status} · ${lessonProgress.progressPercent}%`);
  else fail("Progreso persiste por lección", "No se encontró la lección actualizada.");

  const note = await request(`/learning/lessons/${firstLesson.id}/notes`, participant.accessToken, {
    method: "PUT",
    body: JSON.stringify({
      courseId: course.id,
      body: `QA Smoke nota participante ${runId}`,
      visibility: "participant",
    }),
  });
  assertStatus("Nota de participante se guarda", note, 200);

  const resources = await request(`/resources?courseId=${course.id}`, instructor.accessToken);
  assertStatus("Instructor consulta recursos", resources, 200);

  if (RUN_MUTATIONS) {
    const upload = await request("/resources", instructor.accessToken, {
      method: "POST",
      body: JSON.stringify({
        courseId: course.id,
        title: `QA Smoke recurso ${runId}`,
        description: "Archivo mínimo generado por smoke test.",
        type: "document",
        scope: "preparation",
        fileName: `qa-smoke-${runId}.txt`,
        mimeType: "text/plain",
        dataBase64: Buffer.from("recurso de prueba QA").toString("base64"),
      }),
    });
    assertStatus("Instructor sube recurso", upload, 201);

    const blockedUpload = await request("/resources", participant.accessToken, {
      method: "POST",
      body: JSON.stringify({
        courseId: course.id,
        title: `QA Smoke recurso bloqueado ${runId}`,
        type: "document",
        scope: "preparation",
        fileName: `qa-smoke-student-${runId}.txt`,
        mimeType: "text/plain",
        dataBase64: Buffer.from("debe bloquearse").toString("base64"),
      }),
    });
    assertStatus("Participante no sube recurso", blockedUpload, 403);

    if (upload.body?.id) {
      const download = await request(`/resources/${upload.body.id}/download`, instructor.accessToken);
      assertStatus("Instructor descarga recurso", download, 200);
    }

    const blockedLive = await request(`/live-sessions?courseId=${course.id}`, participant.accessToken);
    assertStatus("Participante no gestiona sesiones en vivo", blockedLive, 403);

    const live = await request("/live-sessions", instructor.accessToken, {
      method: "POST",
      body: JSON.stringify({
        courseId: course.id,
        title: `QA Smoke sesión ${runId}`,
      }),
    });
    assertStatus("Instructor inicia sesión en vivo", live, 201);

    if (live.body?.id) {
      const liveProgress = await request(`/live-sessions/${live.body.id}/progress`, instructor.accessToken, {
        method: "POST",
        body: JSON.stringify({
          lessonId: firstLesson.id,
          lessonIndex: 1,
          lessonTotal: 19,
          progressPercent: 5,
          lessonTitle: firstLesson.title,
          moduleTitle: firstModule.title,
        }),
      });
      assertStatus("Sesión en vivo actualiza avance", liveProgress, 200);

      const liveEvent = await request(`/live-sessions/${live.body.id}/events`, instructor.accessToken, {
        method: "POST",
        body: JSON.stringify({
          type: "qa_smoke",
          title: "Evento smoke QA",
          detail: `Run ${runId}`,
        }),
      });
      assertStatus("Sesión en vivo registra bitácora", liveEvent, 201);

      const csv = await request(`/live-sessions/${live.body.id}/export.csv`, instructor.accessToken);
      assertStatus("Sesión en vivo exporta CSV", csv, 200);

      const html = await request(`/live-sessions/${live.body.id}/report.html`, instructor.accessToken);
      assertStatus("Sesión en vivo exporta reporte HTML", html, 200);

      const close = await request(`/live-sessions/${live.body.id}/close`, instructor.accessToken, {
        method: "POST",
        body: JSON.stringify({}),
      });
      assertStatus("Instructor cierra sesión en vivo", close, 200);
    }
  } else {
    warn("Mutaciones QA omitidas", "TRAINING_HUB_QA_MUTATIONS=false");
  }

  const participantAnalytics = await request(`/analytics/courses/${course.id}`, participant.accessToken);
  assertStatus("Participante no consulta analítica administrativa", participantAnalytics, 403);

  const instructorAnalytics = await request(`/analytics/courses/${course.id}`, instructor.accessToken);
  assertStatus("Instructor consulta analítica", instructorAnalytics, 200);

  const certificates = await request("/certificates/me", participant.accessToken);
  assertStatus("Participante consulta certificados", certificates, 200);
}

function printSummary() {
  const summary = results.reduce((acc, item) => {
    acc[item.status] = (acc[item.status] || 0) + 1;
    return acc;
  }, {});

  console.log("\nTraining Hub API Smoke Test");
  console.log(`API: ${BASE_URL}`);
  console.log(`Mutaciones: ${RUN_MUTATIONS ? "activas" : "omitidas"}`);
  console.log(`Resultado: ${summary.PASS || 0} PASS, ${summary.WARN || 0} WARN, ${summary.FAIL || 0} FAIL\n`);

  for (const item of results) {
    const suffix = item.detail ? ` - ${item.detail}` : "";
    console.log(`[${item.status}] ${item.name}${suffix}`);
  }
}

run()
  .catch((error) => {
    fail("Ejecución de smoke test", error.stack || error.message);
  })
  .finally(() => {
    printSummary();
    if (results.some((item) => item.status === "FAIL")) process.exitCode = 1;
  });
