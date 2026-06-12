import { Prisma } from "@prisma/client";
import { HttpError } from "../../lib/http.js";
import { prisma } from "../../lib/prisma.js";

type StartLiveSessionInput = {
  courseId: string;
  title?: string;
};

type ProgressInput = {
  lessonId?: string | null;
  lessonIndex: number;
  lessonTotal: number;
  progressPercent: number;
  lessonTitle?: string;
  moduleTitle?: string;
};

type AttendanceInput = {
  userId: string;
  status: "present" | "absent" | "excused";
  notes?: string;
};

type EventInput = {
  type: string;
  title: string;
  detail?: string;
  detailJson?: Record<string, unknown>;
};

type LiveSessionReport = NonNullable<Awaited<ReturnType<LiveSessionService["getById"]>>>;

export class LiveSessionService {
  async list(courseId: string) {
    if (!courseId) throw new HttpError(400, "courseId is required");
    const cohort = await this.ensureActiveCohort(courseId);
    return prisma.liveSession.findMany({
      where: { courseId, cohortId: cohort.id },
      orderBy: { startedAt: "desc" },
      take: 20,
      include: {
        instructor: { select: { id: true, name: true, email: true } },
        attendances: {
          select: {
            id: true,
            status: true,
            user: { select: { id: true, name: true, email: true } }
          }
        },
        _count: { select: { events: true } }
      }
    });
  }

  async getActive(courseId: string) {
    const cohort = await this.ensureActiveCohort(courseId);
    const session = await prisma.liveSession.findFirst({
      where: { courseId, cohortId: cohort.id, status: "active" },
      orderBy: { startedAt: "desc" },
      include: this.include()
    });
    return session || null;
  }

  async start(input: StartLiveSessionInput, instructorId: string) {
    const cohort = await this.ensureActiveCohort(input.courseId);
    const course = await prisma.course.findFirst({
      where: { id: input.courseId, deletedAt: null },
      include: {
        enrollments: {
          where: { status: "active", cohortId: cohort.id },
          include: { user: true }
        }
      }
    });
    if (!course) throw new HttpError(404, "Course not found");

    const existing = await this.getActive(input.courseId);
    if (existing) return existing;

    const session = await prisma.liveSession.create({
      data: {
        courseId: input.courseId,
        cohortId: cohort.id,
        instructorId,
        title: input.title || `${course.title} · ${cohort.name}`,
        attendances: {
          create: course.enrollments.map((enrollment) => ({
            userId: enrollment.userId,
            enrollmentId: enrollment.id,
            status: "present",
            joinedAt: new Date(),
            lastSeenAt: new Date(),
            progressAtJoin: enrollment.progressPercent
          }))
        },
        events: {
          create: {
            actorId: instructorId,
            type: "session_started",
            title: "Sesión iniciada",
            detail: `Sesión iniciada para ${course.title}.`
          }
        }
      },
      include: this.include()
    });

    return session;
  }

  async close(sessionId: string, actorId: string) {
    const session = await this.ensureSession(sessionId);
    if (session.status === "closed") return this.getById(sessionId);
    await prisma.liveSession.update({
      where: { id: sessionId },
      data: {
        status: "closed",
        closedAt: new Date(),
        events: {
          create: {
            actorId,
            type: "session_closed",
            title: "Sesión cerrada",
            detail: "El instructor cerró la sesión en vivo."
          }
        }
      }
    });
    return this.getById(sessionId);
  }

  async updateProgress(sessionId: string, actorId: string, input: ProgressInput) {
    await this.ensureSession(sessionId);
    await prisma.liveSession.update({
      where: { id: sessionId },
      data: {
        currentLessonId: input.lessonId || null,
        lessonIndex: input.lessonIndex,
        lessonTotal: input.lessonTotal,
        progressPercent: new Prisma.Decimal(input.progressPercent),
        events: {
          create: {
            actorId,
            type: "lesson_published",
            title: input.lessonTitle ? `Lección publicada: ${input.lessonTitle}` : "Lección publicada",
            detail: input.moduleTitle || undefined,
            detailJson: {
              lessonId: input.lessonId,
              lessonIndex: input.lessonIndex,
              lessonTotal: input.lessonTotal,
              progressPercent: input.progressPercent
            }
          }
        }
      }
    });
    return this.getById(sessionId);
  }

  async updateAttendance(sessionId: string, actorId: string, input: AttendanceInput) {
    const session = await this.ensureSession(sessionId);
    const enrollment = await prisma.enrollment.findFirst({
      where: { courseId: session.courseId, cohortId: session.cohortId, userId: input.userId }
    });

    await prisma.liveSessionAttendance.upsert({
      where: { sessionId_userId: { sessionId, userId: input.userId } },
      create: {
        sessionId,
        userId: input.userId,
        enrollmentId: enrollment?.id,
        status: input.status,
        joinedAt: input.status === "present" ? new Date() : null,
        lastSeenAt: input.status === "present" ? new Date() : null,
        notes: input.notes
      },
      update: {
        status: input.status,
        notes: input.notes,
        lastSeenAt: input.status === "present" ? new Date() : undefined,
        leftAt: input.status === "absent" ? new Date() : undefined
      }
    });

    await this.createEvent(sessionId, actorId, {
      type: "attendance_updated",
      title: "Asistencia actualizada",
      detail: `Estado: ${input.status}`,
      detailJson: { userId: input.userId, status: input.status, notes: input.notes }
    });

    return this.getById(sessionId);
  }

  async createEvent(sessionId: string, actorId: string | null, input: EventInput) {
    await this.ensureSession(sessionId);
    await prisma.liveSessionEvent.create({
      data: {
        sessionId,
        actorId,
        type: input.type,
        title: input.title,
        detail: input.detail,
        detailJson: input.detailJson as Prisma.InputJsonValue | undefined
      }
    });
    return this.getById(sessionId);
  }

  async getById(sessionId: string) {
    return prisma.liveSession.findUnique({
      where: { id: sessionId },
      include: this.include()
    });
  }

  async getReportOrThrow(sessionId: string) {
    const session = await this.getById(sessionId);
    if (!session) throw new HttpError(404, "Live session not found");
    return session;
  }

  async exportCsv(sessionId: string) {
    const session = await this.getReportOrThrow(sessionId);
    const rows = [
      ["Reporte de sesión en vivo"],
      ["Curso", session.course.title],
      ["Instructor", session.instructor.name],
      ["Inicio", this.formatDate(session.startedAt)],
      ["Cierre", session.closedAt ? this.formatDate(session.closedAt) : "Sesión activa"],
      ["Duración", this.formatDuration(session.startedAt, session.closedAt)],
      ["Avance", `${Number(session.progressPercent || 0).toFixed(2)}%`],
      [],
      ["Asistencia"],
      ["Nombre", "Correo", "Estado", "Entrada", "Salida", "Última actividad", "Avance al inicio", "Notas"],
      ...session.attendances.map((attendance) => [
        attendance.user.name,
        attendance.user.email,
        this.translateAttendance(attendance.status),
        attendance.joinedAt ? this.formatDate(attendance.joinedAt) : "",
        attendance.leftAt ? this.formatDate(attendance.leftAt) : "",
        attendance.lastSeenAt ? this.formatDate(attendance.lastSeenAt) : "",
        attendance.progressAtJoin == null ? "" : `${Number(attendance.progressAtJoin).toFixed(2)}%`,
        attendance.notes || ""
      ]),
      [],
      ["Bitácora"],
      ["Fecha", "Tipo", "Evento", "Actor", "Detalle"],
      ...session.events.map((event) => [
        this.formatDate(event.createdAt),
        event.type,
        event.title,
        event.actor?.name || "Sistema",
        event.detail || ""
      ])
    ];
    return rows.map((row) => row.map(this.csvCell).join(",")).join("\r\n");
  }

  async exportHtml(sessionId: string) {
    const session = await this.getReportOrThrow(sessionId);
    const present = this.countAttendance(session, "present");
    const absent = this.countAttendance(session, "absent");
    const excused = this.countAttendance(session, "excused");
    const progress = Number(session.progressPercent || 0).toFixed(0);
    return `<!doctype html>
<html lang="es-MX">
<head>
  <meta charset="utf-8">
  <title>Reporte de sesión - ${this.escapeHtml(session.course.title)}</title>
  <style>
    :root { color-scheme: light; }
    body { margin: 0; background: #f7f8fa; color: #111827; font-family: Arial, sans-serif; }
    main { max-width: 980px; margin: 0 auto; padding: 36px; }
    header { display: flex; justify-content: space-between; gap: 24px; border-bottom: 1px solid #d9dee7; padding-bottom: 24px; }
    h1 { margin: 8px 0; font-size: 32px; }
    h2 { margin-top: 32px; font-size: 20px; }
    .eyebrow { color: #0f766e; font-size: 12px; font-weight: 800; letter-spacing: .08em; text-transform: uppercase; }
    .meta, .summary { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin-top: 22px; }
    .box { background: #fff; border: 1px solid #e5e7eb; border-radius: 14px; padding: 14px; }
    .box span { display: block; color: #6b7280; font-size: 11px; font-weight: 800; text-transform: uppercase; }
    .box strong { display: block; margin-top: 6px; font-size: 18px; }
    table { width: 100%; border-collapse: collapse; margin-top: 12px; background: #fff; border: 1px solid #e5e7eb; }
    th, td { padding: 10px 12px; border-bottom: 1px solid #eef0f4; text-align: left; font-size: 13px; vertical-align: top; }
    th { color: #374151; background: #f3f4f6; font-size: 11px; text-transform: uppercase; }
    .actions { display: flex; justify-content: flex-end; gap: 10px; margin-bottom: 18px; }
    button { border: 0; border-radius: 999px; background: #0f766e; color: #fff; padding: 10px 16px; font-weight: 800; cursor: pointer; }
    footer { margin-top: 34px; color: #6b7280; font-size: 12px; }
    @media print { body { background: #fff; } main { padding: 0; } .actions { display: none; } .box, table { break-inside: avoid; } }
  </style>
</head>
<body>
  <main>
    <div class="actions"><button onclick="window.print()">Guardar como PDF</button></div>
    <header>
      <div>
        <span class="eyebrow">Training Hub · Evidencia de capacitación</span>
        <h1>${this.escapeHtml(session.title)}</h1>
        <p>${this.escapeHtml(session.course.title)}</p>
      </div>
      <div>
        <strong>${this.escapeHtml(session.instructor.name)}</strong><br>
        <span>${this.escapeHtml(session.instructor.email)}</span>
      </div>
    </header>
    <section class="meta">
      <div class="box"><span>Inicio</span><strong>${this.escapeHtml(this.formatDate(session.startedAt))}</strong></div>
      <div class="box"><span>Cierre</span><strong>${session.closedAt ? this.escapeHtml(this.formatDate(session.closedAt)) : "Activa"}</strong></div>
      <div class="box"><span>Duración</span><strong>${this.escapeHtml(this.formatDuration(session.startedAt, session.closedAt))}</strong></div>
      <div class="box"><span>Avance</span><strong>${progress}%</strong></div>
    </section>
    <section class="summary">
      <div class="box"><span>Presentes</span><strong>${present}</strong></div>
      <div class="box"><span>Ausentes</span><strong>${absent}</strong></div>
      <div class="box"><span>Justificados</span><strong>${excused}</strong></div>
      <div class="box"><span>Eventos</span><strong>${session.events.length}</strong></div>
    </section>
    <h2>Asistencia</h2>
    <table>
      <thead><tr><th>Participante</th><th>Correo</th><th>Estado</th><th>Entrada</th><th>Salida</th><th>Notas</th></tr></thead>
      <tbody>${session.attendances.map((attendance) => `
        <tr>
          <td>${this.escapeHtml(attendance.user.name)}</td>
          <td>${this.escapeHtml(attendance.user.email)}</td>
          <td>${this.escapeHtml(this.translateAttendance(attendance.status))}</td>
          <td>${attendance.joinedAt ? this.escapeHtml(this.formatDate(attendance.joinedAt)) : ""}</td>
          <td>${attendance.leftAt ? this.escapeHtml(this.formatDate(attendance.leftAt)) : ""}</td>
          <td>${this.escapeHtml(attendance.notes || "")}</td>
        </tr>`).join("")}</tbody>
    </table>
    <h2>Bitácora</h2>
    <table>
      <thead><tr><th>Fecha</th><th>Tipo</th><th>Evento</th><th>Actor</th><th>Detalle</th></tr></thead>
      <tbody>${session.events.map((event) => `
        <tr>
          <td>${this.escapeHtml(this.formatDate(event.createdAt))}</td>
          <td>${this.escapeHtml(event.type)}</td>
          <td>${this.escapeHtml(event.title)}</td>
          <td>${this.escapeHtml(event.actor?.name || "Sistema")}</td>
          <td>${this.escapeHtml(event.detail || "")}</td>
        </tr>`).join("")}</tbody>
    </table>
    <footer>Documento generado por Training Hub el ${this.escapeHtml(this.formatDate(new Date()))}.</footer>
  </main>
</body>
</html>`;
  }

  private async ensureSession(sessionId: string) {
    const session = await prisma.liveSession.findUnique({ where: { id: sessionId } });
    if (!session) throw new HttpError(404, "Live session not found");
    return session;
  }

  private countAttendance(session: LiveSessionReport, status: "present" | "absent" | "excused") {
    return session.attendances.filter((attendance) => attendance.status === status).length;
  }

  private translateAttendance(status: string) {
    return {
      present: "Presente",
      absent: "Ausente",
      excused: "Justificado"
    }[status] || status;
  }

  private formatDate(value: Date) {
    return new Intl.DateTimeFormat("es-MX", {
      dateStyle: "medium",
      timeStyle: "short",
      timeZone: "America/Mexico_City"
    }).format(value);
  }

  private formatDuration(startedAt: Date, closedAt: Date | null) {
    const end = closedAt ? closedAt.getTime() : Date.now();
    const minutes = Math.max(0, Math.round((end - startedAt.getTime()) / 60000));
    if (minutes < 60) return `${minutes} min`;
    return `${Math.floor(minutes / 60)} h ${minutes % 60} min`;
  }

  private csvCell(value: unknown) {
    const text = String(value ?? "");
    return `"${text.replace(/"/g, '""')}"`;
  }

  private escapeHtml(value: unknown) {
    return String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  private include() {
    return {
      course: { select: { id: true, title: true } },
      cohort: { select: { id: true, name: true, status: true, startsAt: true } },
      instructor: { select: { id: true, name: true, email: true } },
      attendances: {
        include: {
          user: { select: { id: true, name: true, email: true } },
          enrollment: { select: { id: true, status: true, progressPercent: true } }
        },
        orderBy: { joinedAt: "asc" as const }
      },
      events: {
        include: { actor: { select: { id: true, name: true, email: true } } },
        orderBy: { createdAt: "desc" as const },
        take: 30
      }
    };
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
}
