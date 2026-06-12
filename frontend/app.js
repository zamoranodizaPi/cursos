const modules = [
  {
    title: "Fundamentos de ofertas de venta",
    summary: "Datos requeridos, estructura por unidad y criterios de revisión para mercados de energía.",
    lessons: [
      {
        title: "Oferta por unidad",
        formula: "Unidad + fecha + límites + rampas + costos + precios = oferta trazable",
        note: "La oferta debe poder explicarse desde sus insumos, no solo desde el resultado final."
      },
      {
        title: "Datos horarios",
        formula: "Limmin, Limmax, RampaIncremental, TiempoNotificacion, Tarifas",
        note: "Los errores más frecuentes aparecen cuando se mezclan datos horarios con parámetros fijos."
      }
    ]
  },
  {
    title: "Precio incremental $/MWh",
    summary: "Cálculo de escalones incrementales para unidades térmicas.",
    lessons: [
      {
        title: "Fórmula térmica",
        formula: "[(2 * CoefA * (Limmin + #incr * MWincr) + CoefB) * PrecioComb + O&M] * %Comb\n+ Tarifa CENACE + Tarifa Transmisión",
        note: "El precio incremental refleja el costo marginal por escalón dentro del rango operativo."
      },
      {
        title: "Escalones de incremento",
        formula: "MWincr = (Limmax - Limmin) / 10",
        note: "Dividir el rango operativo en diez permite construir una curva de oferta ordenada."
      }
    ]
  },
  {
    title: "Servicios conexos MW",
    summary: "RRS, RR10m, RNR10m, RRSup y RNRSup.",
    lessons: [
      {
        title: "Reserva rodante 10 minutos",
        formula: "MWRR10m = min(RampaIncremental * 10, Limmax - Limmin, RR10mmax)",
        note: "El valor final queda acotado por capacidad operativa, rampa y máximo permitido."
      },
      {
        title: "Reserva no rodante",
        formula: "MWRNR10m = min((10 - TiempoNotificacion) * RampaIncremental, Limmax, RNR10mmax)",
        note: "Solo aplica cuando el tiempo de notificación permite disponibilidad dentro de la ventana."
      }
    ]
  },
  {
    title: "Costos de arranque",
    summary: "Arranque frío, tibio y caliente.",
    lessons: [
      {
        title: "Costo de arranque",
        formula: "CostoArranque = PrecioCombustible * ConsumoCombustible\n+ PromedioPML * ConsumoElectrico\n+ OtrosCostos",
        note: "La misma estructura se aplica a arranque frío, tibio y caliente cambiando consumos e insumos."
      }
    ]
  },
  {
    title: "Precios de servicios conexos",
    summary: "Porcentajes de referencia para térmicas e hidroeléctricas.",
    lessons: [
      {
        title: "Precios térmicos",
        formula: "$RRS = 2% * ($/MWhIncremental10 - TarifaCENACE - TarifaTransmision)\n$RR10m = 75% * $RRS\n$RNR10m = 70% * $RRS\n$RRSup = 65% * $RRS\n$RNRSup = 60% * $RRS",
        note: "Primero se obtiene RRS y después se derivan los servicios relacionados."
      }
    ]
  },
  {
    title: "Caso práctico",
    summary: "Aplicación completa con unidad 03VDR-PM1.",
    lessons: [
      {
        title: "Revisión del caso",
        formula: "Unidad: 03VDR-PM1\nFecha: 26/05/2026\nSalida esperada: oferta validada con evidencia",
        note: "El caso práctico debe cerrar con evidencia suficiente para auditoría, soporte operativo y explicabilidad."
      }
    ]
  }
];

const defaultCourse = {
  id: null,
  slug: "modulo-ofertas",
  title: "Módulo Ofertas",
  description: "Entrenamiento profesional para preparar, validar y explicar ofertas de venta por unidad con criterios de mercado, trazabilidad y soporte técnico.",
  category: "Operación comercial",
  difficulty: "Intermedia",
  difficultyValue: "intermediate",
  duration: "6 horas",
  durationMinutes: 360,
  instructor: "Equipo técnico",
  status: "Borrador revisable",
  statusValue: "draft"
};

const API_BASE = window.TRAINING_HUB_API_URL || "http://localhost:3000";
const moduleCatalog = [
  { id: "dashboard", label: "Inicio" },
  { id: "live", label: "Sesión en vivo" },
  { id: "course", label: "Cursos" },
  { id: "player", label: "Lección" },
  { id: "bank", label: "Banco de preguntas" },
  { id: "users", label: "Usuarios" },
  { id: "analytics", label: "Analítica" },
  { id: "certificates", label: "Certificados" }
];
const defaultModulesByRole = {
  admin: moduleCatalog.map((item) => item.id),
  instructor: ["dashboard", "live", "course", "player", "bank", "users", "analytics"],
  student: ["dashboard", "player", "certificates"]
};
let authToken = null;
let currentUser = null;
let course = { ...defaultCourse };
let apiBackedCourse = false;
let availableCourses = [];
let courseModalMode = "edit";
let activeEnrollment = null;
let activeCourseCohort = null;
let courseCohorts = [];
let users = [];
let courseEnrollments = [];

const navButtons = document.querySelectorAll(".nav-item");
const views = document.querySelectorAll(".view");
const jumpButtons = document.querySelectorAll("[data-jump]");
const loginForm = document.querySelector("#loginForm");
const loginMessage = document.querySelector("#loginMessage");
const appShell = document.querySelector("#appShell");
const sidebarToggle = document.querySelector("#sidebarToggle");
const globalSearchInput = document.querySelector("#globalSearchInput");
const globalSearchResults = document.querySelector("#globalSearchResults");
const playerShell = document.querySelector(".player-shell");
const playerPathResizer = document.querySelector("#playerPathResizer");
const courseSelector = document.querySelector("#courseSelector");
const courseModal = document.querySelector("#courseModal");
const courseForm = document.querySelector("#courseForm");
const studentModal = document.querySelector("#studentModal");
const studentForm = document.querySelector("#studentForm");
const curriculumModal = document.querySelector("#curriculumModal");
const curriculumForm = document.querySelector("#curriculumForm");
const assessmentModal = document.querySelector("#assessmentModal");
const assessmentForm = document.querySelector("#assessmentForm");
const assessmentEditorModal = document.querySelector("#assessmentEditorModal");
const assessmentEditorForm = document.querySelector("#assessmentEditorForm");
const questionModal = document.querySelector("#questionModal");
const questionForm = document.querySelector("#questionForm");
const exceptionModal = document.querySelector("#exceptionModal");
const exceptionForm = document.querySelector("#exceptionForm");
let pendingExceptionResolver = null;
let questions = [];
let assessments = [];
let activeAssessment = null;
let activeAttempt = null;
let assessmentAttempts = [];
let assessmentStartedAt = null;
let assessmentTimerInterval = null;
let lastAssessmentResult = null;
let currentAssessmentStep = 0;
let assessmentEventCleanup = [];
let assessmentAutosaveTimers = new Map();
let currentLessonIndex = 0;
let continueLessonIndex = 2;
let analyticsData = null;
let certificates = [];
let activeLiveSession = null;
let liveSessionHistory = [];
let selectedLiveSessionReport = null;
let lessonProgressById = new Map();
let lessonCheckResults = new Map();
let lessonLearningStateById = new Map();
let lessonNoteSaveTimers = new Map();
let learningResources = [];
let resourceScopeFilter = "all";
let lessonScriptStepsById = new Map();
let currentScriptStepIndex = 0;

function setSidebarCollapsed(isCollapsed) {
  appShell?.classList.toggle("is-sidebar-collapsed", isCollapsed);
  if (!sidebarToggle) return;
  sidebarToggle.setAttribute("aria-expanded", String(!isCollapsed));
  sidebarToggle.setAttribute("aria-label", isCollapsed ? "Expandir panel" : "Colapsar panel");
  sidebarToggle.setAttribute("title", isCollapsed ? "Expandir panel" : "Colapsar panel");
}

setSidebarCollapsed(localStorage.getItem("trainingHubSidebarCollapsed") === "true");

sidebarToggle?.addEventListener("click", () => {
  const isCollapsed = !appShell?.classList.contains("is-sidebar-collapsed");
  setSidebarCollapsed(isCollapsed);
  localStorage.setItem("trainingHubSidebarCollapsed", String(isCollapsed));
});

function setLearningPathWidth(width) {
  if (!playerShell) return;
  const nextWidth = Math.max(220, Math.min(460, Math.round(width)));
  playerShell.style.setProperty("--learning-path-width", `${nextWidth}px`);
  localStorage.setItem("trainingHubLearningPathWidth", String(nextWidth));
}

const savedLearningPathWidth = Number(localStorage.getItem("trainingHubLearningPathWidth"));
if (Number.isFinite(savedLearningPathWidth) && savedLearningPathWidth > 0) {
  setLearningPathWidth(savedLearningPathWidth);
}

playerPathResizer?.addEventListener("pointerdown", (event) => {
  if (!playerShell || window.matchMedia("(max-width: 1100px)").matches) return;
  event.preventDefault();
  playerShell.classList.add("is-resizing");
  playerPathResizer.setPointerCapture(event.pointerId);

  const shellLeft = playerShell.getBoundingClientRect().left;
  const onPointerMove = (moveEvent) => {
    setLearningPathWidth(moveEvent.clientX - shellLeft);
  };
  const onPointerUp = () => {
    playerShell.classList.remove("is-resizing");
    window.removeEventListener("pointermove", onPointerMove);
    window.removeEventListener("pointerup", onPointerUp);
  };

  window.addEventListener("pointermove", onPointerMove);
  window.addEventListener("pointerup", onPointerUp);
});

function getModuleAccess(user = currentUser) {
  const fallback = defaultModulesByRole[user?.role] || defaultModulesByRole.student;
  if (!Array.isArray(user?.moduleAccess) || !user.moduleAccess.length) return fallback;
  const allowed = new Set(moduleCatalog.map((item) => item.id));
  const access = user.moduleAccess.filter((item) => allowed.has(item));
  if (user?.role === "student") {
    const learnerOnly = new Set(defaultModulesByRole.student);
    return access.filter((item) => learnerOnly.has(item));
  }
  if (["admin", "instructor"].includes(user?.role) && !access.includes("live")) {
    access.splice(1, 0, "live");
  }
  return access;
}

function canAccessModule(viewId) {
  return getModuleAccess().includes(viewId);
}

function isInstructorLike(user = currentUser) {
  return ["admin", "instructor"].includes(user?.role);
}

function firstAccessibleView() {
  return getModuleAccess()[0] || "dashboard";
}

function applyModuleAccess() {
  const access = new Set(getModuleAccess());
  navButtons.forEach((button) => {
    button.hidden = !access.has(button.dataset.view);
  });
  jumpButtons.forEach((button) => {
    if (button.dataset.jump) button.hidden = !access.has(button.dataset.jump);
  });
  document.querySelectorAll("[data-role-control='instructor']").forEach((element) => {
    element.hidden = !isInstructorLike();
  });
  const activeView = document.querySelector(".view.is-visible")?.id || "dashboard";
  if (!access.has(activeView)) showView(firstAccessibleView());
}

function renderSession() {
  document.body.classList.toggle("is-authenticated", Boolean(currentUser && authToken));
  document.body.classList.toggle("is-student", currentUser?.role === "student");
  document.body.classList.toggle("is-instructor-like", isInstructorLike());
  document.querySelector("#currentUserName").textContent = currentUser?.name || "Usuario";
  document.querySelector("#currentUserRole").textContent = translateRole(currentUser?.role || "");
  if (!currentUser || !authToken) {
    document.querySelector(".user-menu")?.removeAttribute("open");
  }
}

function persistSession(session) {
  sessionStorage.setItem("trainingHubSession", JSON.stringify(session));
}

function readPersistedSession() {
  const raw = sessionStorage.getItem("trainingHubSession");
  if (!raw) return null;
  try {
    const session = JSON.parse(raw);
    if (!session?.accessToken || !session?.user) return null;
    return session;
  } catch {
    sessionStorage.removeItem("trainingHubSession");
    return null;
  }
}

function clearSession() {
  document.querySelector(".user-menu")?.removeAttribute("open");
  sessionStorage.removeItem("trainingHubSession");
  authToken = null;
  currentUser = null;
  renderSession();
  showView("dashboard");
}

function showView(viewId) {
  if (!canAccessModule(viewId)) {
    showToast("Este usuario no tiene acceso a ese módulo.");
    viewId = firstAccessibleView();
  }
  views.forEach((view) => view.classList.toggle("is-visible", view.id === viewId));
  navButtons.forEach((button) => button.classList.toggle("is-active", button.dataset.view === viewId));
}

function buildSearchItems() {
  const lessonItems = flattenLessons().map((lesson, index) => ({
    type: "Lección",
    title: lesson.title,
    detail: lesson.module,
    view: "player",
    action: () => selectLesson(index)
  }));
  const courseItems = availableCourses.map((item) => ({
    type: "Curso",
    title: item.title,
    detail: item.category || "Curso disponible",
    view: "course",
    action: () => selectCourse(item.id).catch(showApiWarning)
  }));
  const resourceItems = learningResources.map((resource) => ({
    type: resourceTypeLabel(resource.type),
    title: resource.title,
    detail: resource.description || resource.fileName,
    view: "course"
  }));
  const questionItems = questions.map((question) => ({
    type: "Pregunta",
    title: question.prompt,
    detail: question.topic || question.category || "Banco de preguntas",
    view: "bank"
  }));
  const userItems = users.map((user) => ({
    type: user.role === "instructor" ? "Instructor" : user.role === "admin" ? "Administrador" : "Participante",
    title: user.name,
    detail: user.email,
    view: "users"
  }));
  return [...lessonItems, ...courseItems, ...resourceItems, ...questionItems, ...userItems];
}

function renderGlobalSearch(query = "") {
  if (!globalSearchResults) return;
  const normalized = query.trim().toLowerCase();
  if (!normalized) {
    globalSearchResults.classList.remove("is-visible");
    globalSearchResults.innerHTML = "";
    return;
  }
  const results = buildSearchItems()
    .filter((item) => `${item.title} ${item.detail} ${item.type}`.toLowerCase().includes(normalized))
    .slice(0, 8);
  globalSearchResults.classList.add("is-visible");
  globalSearchResults.innerHTML = results.length
    ? results.map((item, index) => `
      <button type="button" data-search-index="${index}">
        <span>${escapeHtml(item.type)}</span>
        <strong>${escapeHtml(item.title || "")}</strong>
        <small>${escapeHtml(item.detail || "")}</small>
      </button>
    `).join("")
    : `<p>No encontré coincidencias.</p>`;
  globalSearchResults.querySelectorAll("[data-search-index]").forEach((button) => {
    button.addEventListener("click", () => {
      const item = results[Number(button.dataset.searchIndex)];
      if (!item) return;
      showView(item.view);
      item.action?.();
      globalSearchInput.value = "";
      renderGlobalSearch("");
    });
  });
}

navButtons.forEach((button) => {
  button.addEventListener("click", () => showView(button.dataset.view));
});

globalSearchInput?.addEventListener("input", (event) => {
  renderGlobalSearch(event.target.value);
});

document.addEventListener("click", (event) => {
  if (!globalSearchResults?.classList.contains("is-visible")) return;
  if (event.target.closest(".topbar-search")) return;
  renderGlobalSearch("");
});

jumpButtons.forEach((button) => {
  button.addEventListener("click", () => {
    if (button.id === "continueLearningBtn") {
      if (button.dataset.courseComplete === "true" && activeAssessment?.status === "published") {
        startAssessment().catch(showApiWarning);
        return;
      }
      currentLessonIndex = continueLessonIndex;
      selectLesson(continueLessonIndex);
    }
    showView(button.dataset.jump);
  });
});

async function apiRequest(path, options = {}) {
  const headers = {
    "Content-Type": "application/json",
    ...(options.headers || {})
  };
  if (authToken) headers.Authorization = `Bearer ${authToken}`;

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ message: response.statusText }));
    throw new Error(error.message || "API request failed");
  }

  return response.json();
}

function mapApiCourse(apiCourse) {
  return {
    id: apiCourse.id,
    slug: apiCourse.slug,
    title: apiCourse.title,
    description: apiCourse.description || defaultCourse.description,
    category: apiCourse.category || defaultCourse.category,
    difficulty: translateDifficulty(apiCourse.difficulty),
    difficultyValue: apiCourse.difficulty,
    duration: `${Math.round((apiCourse.durationMinutes || 0) / 60)} horas`,
    durationMinutes: apiCourse.durationMinutes || 0,
    instructor: apiCourse.instructor?.name || defaultCourse.instructor,
    status: translateStatus(apiCourse.status),
    statusValue: apiCourse.status,
    modules: apiCourse.modules || []
  };
}

function translateDifficulty(value) {
  return {
    basic: "Básica",
    intermediate: "Intermedia",
    advanced: "Avanzada"
  }[value] || "Intermedia";
}

function normalizeDifficulty(label) {
  return {
    Básica: "basic",
    Intermedia: "intermediate",
    Avanzada: "advanced"
  }[label] || "intermediate";
}

function translateStatus(value) {
  return {
    draft: "Borrador revisable",
    published: "Publicado",
    archived: "Archivado"
  }[value] || "Borrador revisable";
}

function normalizeStatus(label) {
  return {
    "Borrador revisable": "draft",
    Publicado: "published",
    Archivado: "archived"
  }[label] || "draft";
}

async function saveCourse(nextCourse) {
  const next = { ...course, ...nextCourse };
  const payload = {
    title: next.title,
    slug: next.slug || slugify(next.title),
    description: next.description,
    category: next.category,
    difficulty: next.difficultyValue || normalizeDifficulty(next.difficulty),
    durationMinutes: next.durationMinutes || parseDuration(next.duration),
    status: next.statusValue || normalizeStatus(next.status)
  };

  if (apiBackedCourse && courseModalMode === "create") {
    const created = await apiRequest("/courses", {
      method: "POST",
      body: JSON.stringify(payload)
    });
    apiBackedCourse = true;
    course = mapApiCourse({ ...created, instructor: { name: next.instructor }, modules: [] });
    await refreshCourseCatalog(course.id);
    renderCourseWorkspace();
    await loadAssessmentData();
    await loadAnalyticsAndCertificates();
    await loadUsers();
    await loadParticipants();
    return;
  }

  course = next;
  if (apiBackedCourse && course.id) {
    const updated = await apiRequest(`/courses/${course.id}`, {
      method: "PUT",
      body: JSON.stringify(payload)
    });
    course = mapApiCourse({ ...updated, instructor: { name: course.instructor }, modules: course.modules || [] });
    await refreshCourseCatalog(course.id);
  }
  renderCourseWorkspace();
  await loadAssessmentData();
  await loadAnalyticsAndCertificates();
  await loadUsers();
  await loadParticipants();
}

function slugify(value) {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function escapeHtml(value = "") {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function getVideoEmbedUrl(url = "") {
  if (!url) return "";
  try {
    const parsed = new URL(url);
    if (parsed.hostname.includes("youtube.com")) {
      const id = parsed.searchParams.get("v");
      return id ? `https://www.youtube.com/embed/${id}` : url;
    }
    if (parsed.hostname.includes("youtu.be")) {
      return `https://www.youtube.com/embed/${parsed.pathname.replace("/", "")}`;
    }
  } catch {
    return url;
  }
  return url;
}

function parseDuration(value) {
  const match = String(value).match(/\d+/);
  return match ? Number(match[0]) * 60 : 0;
}

function renderCourse() {
  document.querySelectorAll("[data-course-field]").forEach((element) => {
    const field = element.dataset.courseField;
    element.textContent = course[field] || "";
  });
  document.querySelectorAll(".status-badge").forEach((badge) => {
    badge.textContent = course.status === "Publicado" ? "Published" : course.status === "Archivado" ? "Archived" : "Draft";
  });
}

function renderCourseCatalog() {
  if (!courseSelector) return;
  courseSelector.innerHTML = availableCourses.map((item) => `
    <option value="${item.id}" ${item.id === course.id ? "selected" : ""}>${item.title}</option>
  `).join("");
}

function renderParticipants() {
  const studentSelector = document.querySelector("#studentSelector");
  const list = document.querySelector("#participantList");
  const count = document.querySelector("#enrollmentCount");
  const enrolledIds = new Set(courseEnrollments.filter((item) => item.status === "active").map((item) => item.userId));
  const cohortName = document.querySelector("#activeCohortName");
  const cohortMeta = document.querySelector("#activeCohortMeta");

  if (count) count.textContent = String(enrolledIds.size);
  const countMirror = document.querySelector("#enrollmentCountMirror");
  const overviewCount = document.querySelector("#overviewEnrollmentCount");
  if (countMirror) countMirror.textContent = String(enrolledIds.size);
  if (overviewCount) overviewCount.textContent = String(enrolledIds.size);
  if (cohortName) cohortName.textContent = activeCourseCohort?.name || "Generación activa";
  if (cohortMeta) {
    const startsAt = activeCourseCohort?.startsAt ? new Date(activeCourseCohort.startsAt).toLocaleDateString() : "sin fecha";
    cohortMeta.textContent = `${enrolledIds.size} participantes · inicio ${startsAt}`;
  }

  if (studentSelector) {
    const available = users.filter((user) => user.role === "student" && !enrolledIds.has(user.id));
    studentSelector.innerHTML = available.length
      ? available.map((student) => `<option value="${student.id}">${student.name} · ${student.email}</option>`).join("")
      : `<option value="">Sin personal disponible</option>`;
    studentSelector.disabled = !available.length;
  }

  if (!list) return;
  if (!courseEnrollments.length) {
    list.innerHTML = "<p>Sin participantes inscritos.</p>";
    return;
  }

  list.innerHTML = courseEnrollments.map((enrollment) => `
    <div class="participant-item">
      <div>
        <strong>${enrollment.user.name}</strong>
        <span>${enrollment.user.email} · ${translateEnrollmentStatus(enrollment.status)}</span>
      </div>
      <button class="mini-button ${enrollment.status === "active" ? "danger" : ""}" data-enrollment-status="${enrollment.id}" data-status="${enrollment.status === "active" ? "cancelled" : "active"}">
        ${enrollment.status === "active" ? "Retirar" : "Reactivar"}
      </button>
    </div>
  `).join("");

  list.querySelectorAll("[data-enrollment-status]").forEach((button) => {
    button.addEventListener("click", () => {
      updateEnrollmentStatus(button.dataset.enrollmentStatus, button.dataset.status).catch(showApiWarning);
    });
  });
}

function renderUserAdministration() {
  const body = document.querySelector("#userTableBody");
  const counts = {
    student: users.filter((user) => user.role === "student").length,
    instructor: users.filter((user) => user.role === "instructor").length,
    admin: users.filter((user) => user.role === "admin").length
  };

  document.querySelector("#studentUserCount").textContent = String(counts.student);
  document.querySelector("#instructorUserCount").textContent = String(counts.instructor);
  document.querySelector("#adminUserCount").textContent = String(counts.admin);
  document.querySelector("#totalUserCount").textContent = String(users.length);

  if (!body) return;
  body.innerHTML = users.map((user) => `
    <tr>
      <td>${user.name}</td>
      <td>${user.email}</td>
      <td>${translateRole(user.role)}</td>
      <td><span class="module-access-summary">${summarizeModuleAccess(user)}</span></td>
      <td>${new Date(user.createdAt).toLocaleDateString()}</td>
      <td><button class="mini-button" data-user-edit="${user.id}">Editar</button></td>
    </tr>
  `).join("");

  body.querySelectorAll("[data-user-edit]").forEach((button) => {
    button.addEventListener("click", () => openUserModal(button.dataset.userEdit));
  });
}

function translateRole(role) {
  return {
    student: "Participante",
    instructor: "Instructor",
    admin: "Administrador"
  }[role] || role;
}

function translateModule(moduleId) {
  return moduleCatalog.find((item) => item.id === moduleId)?.label || moduleId;
}

function summarizeModuleAccess(user) {
  const modules = getModuleAccess(user);
  if (modules.length === moduleCatalog.length) return "Todos";
  return modules.map(translateModule).join(", ");
}

function translateEnrollmentStatus(status) {
  return {
    active: "Activo",
    completed: "Completado",
    cancelled: "Cancelado"
  }[status] || status;
}

async function loadUsers() {
  if (!authToken || !canAccessModule("users")) {
    users = [];
    renderUserAdministration();
    renderParticipants();
    return;
  }
  users = await apiRequest("/users");
  renderUserAdministration();
  renderParticipants();
}

async function loadParticipants() {
  if (!authToken || !course.id || !canAccessModule("users")) {
    courseEnrollments = [];
    activeCourseCohort = null;
    courseCohorts = [];
    renderParticipants();
    renderLiveSessionPanel().catch(() => undefined);
    return;
  }
  activeCourseCohort = await apiRequest(`/courses/${course.id}/cohorts/active`);
  courseCohorts = await apiRequest(`/courses/${course.id}/cohorts`);
  courseEnrollments = await apiRequest(`/courses/${course.id}/enrollments`);
  renderParticipants();
  renderLiveSessionPanel().catch(() => undefined);
}

async function loadCourseProgress() {
  lessonProgressById = new Map();
  activeEnrollment = null;
  if (!authToken || !course.id) return;
  try {
    const enrollment = await apiRequest(`/progress/${course.id}`);
    activeEnrollment = enrollment;
    lessonProgressById = new Map((enrollment.progress || []).map((item) => [item.lessonId, item]));
  } catch {
    if (currentUser?.role === "student") {
      activeEnrollment = null;
    }
  }
}

function renderCourseWorkspace() {
  renderCourse();
  renderCourseCatalog();
  renderModuleList();
  renderLessonNav();
  renderResourceTargetLessons();
  renderLearningHome();
  renderLearningResources();
  renderUserAdministration();
  renderParticipants();
  renderLiveSessionPanel().catch(() => undefined);
}

function renderResourceTargetLessons() {
  const selector = document.querySelector("#resourceTargetLesson");
  if (!selector) return;
  const lessons = flattenLessons();
  selector.innerHTML = lessons.map((lesson, index) => `
    <option value="${lesson.id || ""}" title="${escapeHtml(`${lesson.module} · ${lesson.title}`)}" ${index === currentLessonIndex ? "selected" : ""}>${String(index + 1).padStart(2, "0")} · ${escapeHtml(lesson.title)}</option>
  `).join("");
}

function getCurrentLessonSummary() {
  const lessons = flattenLessons();
  const total = Math.max(lessons.length, 1);
  const index = Math.max(0, Math.min(currentLessonIndex, lessons.length - 1));
  const lesson = lessons[index] || null;
  const current = lesson ? index + 1 : 0;
  const progress = lesson ? Math.round((current / total) * 100) : 0;
  return { lessons, lesson, current, total: lesson ? total : 0, progress };
}

function getLessonKey(lesson) {
  return lesson?.id || `${course.slug || course.title}:${lesson?.module}:${lesson?.title}`;
}

function getLessonStorageKey(lesson, kind) {
  return `trainingHub:${kind}:${currentUser?.id || "anon"}:${getLessonKey(lesson)}`;
}

function getLessonProgressState(lesson) {
  if (!lesson?.id) return "not_started";
  return lessonProgressById.get(lesson.id)?.status || "not_started";
}

function isLessonCompleted(lesson) {
  return getLessonProgressState(lesson) === "completed";
}

function setText(selector, value) {
  const element = document.querySelector(selector);
  if (element) element.textContent = value;
}

function renderLiveParticipants() {
  const list = document.querySelector("#liveParticipantList");
  const activeEnrollments = courseEnrollments.filter((item) => item.status === "active");
  const attendanceByUser = new Map((activeLiveSession?.attendances || []).map((item) => [item.userId, item]));
  const source = activeLiveSession?.attendances?.length
    ? activeLiveSession.attendances.map((attendance) => ({
        user: attendance.user,
        status: attendance.status,
        progressPercent: Number(attendance.enrollment?.progressPercent || attendance.progressAtJoin || 0),
        attendanceId: attendance.id
      }))
    : activeEnrollments.map((enrollment) => ({
        user: enrollment.user,
        status: attendanceByUser.get(enrollment.userId)?.status || "pending",
        progressPercent: Number(enrollment.progressPercent || 0)
      }));
  const presentCount = source.filter((item) => item.status === "present").length;
  setText("#liveParticipantCount", activeLiveSession ? `${presentCount}/${source.length}` : String(activeEnrollments.length));
  if (!list) return;
  if (!source.length) {
    list.innerHTML = `<p class="empty-note">Sin participantes activos.</p>`;
    return;
  }
  list.innerHTML = source.slice(0, 7).map((item) => {
    const progress = Math.round(item.progressPercent || 0);
    const userId = item.user?.id;
    return `
      <div class="live-participant-row">
        <span class="avatar-dot">${(item.user?.name || "P").slice(0, 1)}</span>
        <div>
          <strong>${item.user?.name || "Participante"}</strong>
          <small>${progress}% completado</small>
        </div>
        ${activeLiveSession
          ? `<select class="attendance-select" data-live-attendance="${userId}">
              <option value="present" ${item.status === "present" ? "selected" : ""}>Presente</option>
              <option value="absent" ${item.status === "absent" ? "selected" : ""}>Ausente</option>
              <option value="excused" ${item.status === "excused" ? "selected" : ""}>Justificado</option>
            </select>`
          : `<span>${item.status === "pending" ? "Pendiente" : item.status}</span>`}
      </div>
    `;
  }).join("");
  list.querySelectorAll("[data-live-attendance]").forEach((select) => {
    select.addEventListener("change", () => {
      updateLiveAttendance(select.dataset.liveAttendance, select.value).catch(showApiWarning);
    });
  });
}

async function renderLiveAssessment() {
  setText("#liveAssessmentTitle", activeAssessment?.title || "Sin evaluación publicada");
  const startButton = document.querySelector("#liveStartAssessmentBtn");
  if (startButton) startButton.disabled = !activeAssessment || activeAssessment.status !== "published";
  if (!activeAssessment || !authToken) {
    setText("#liveAttemptCount", "0");
    setText("#liveInProgressCount", "0");
    setText("#liveAlertCount", "0");
    const list = document.querySelector("#liveAttemptList");
    if (list) list.innerHTML = `<p class="empty-note">Crea o publica una evaluación para controlar intentos.</p>`;
    return;
  }

  try {
    assessmentAttempts = await apiRequest(`/assessments/${activeAssessment.id}/attempts`);
  } catch {
    const list = document.querySelector("#liveAttemptList");
    if (list) list.innerHTML = `<p class="empty-note">No se pudieron cargar los intentos.</p>`;
    return;
  }

  const inProgress = assessmentAttempts.filter((attempt) => ["in_progress", "started"].includes(attempt.status)).length;
  const alerts = assessmentAttempts.filter((attempt) =>
    attempt.voidedAt || attempt.status === "suspicious" || attempt.status === "expired" || Number(attempt.suspiciousEventCount || 0) > 0
  ).length;
  setText("#liveAttemptCount", String(assessmentAttempts.length));
  setText("#liveInProgressCount", String(inProgress));
  setText("#liveAlertCount", String(alerts));

  const list = document.querySelector("#liveAttemptList");
  if (!list) return;
  if (!assessmentAttempts.length) {
    list.innerHTML = `<p class="empty-note">Aún no hay intentos registrados.</p>`;
    return;
  }
  list.innerHTML = assessmentAttempts.slice(0, 6).map((attempt) => `
    <div class="live-attempt-row ${attempt.voidedAt ? "is-muted" : ""}">
      <div>
        <strong>${attempt.user?.name || "Participante"}</strong>
        <small>${translateAttemptStatus(attempt.status)}${attempt.score == null ? "" : ` · ${Number(attempt.score).toFixed(2)}%`}${attempt.voidedAt ? " · Anulado" : ""}</small>
      </div>
      <div class="row-actions">
        <button class="mini-button" data-attempt-reopen="${attempt.id}" ${attempt.voidedAt ? "disabled" : ""}>Reabrir</button>
        <button class="mini-button" data-attempt-grant="${attempt.userId}">Extra</button>
        <button class="mini-button danger" data-attempt-void="${attempt.id}" ${attempt.voidedAt ? "disabled" : ""}>Anular</button>
      </div>
    </div>
  `).join("");
  bindAttemptActionButtons(list);
}

async function renderLiveAudienceState() {
  try {
    const state = await apiRequest("/presentation/state");
    setText("#liveAudienceState", state?.lessonTitle || "Audiencia lista");
    setText("#liveAudienceUpdated", state?.updatedAt
      ? `Última publicación: ${new Date(state.updatedAt).toLocaleTimeString()}`
      : "Publica la lección actual para sincronizar la pantalla.");
  } catch {
    setText("#liveAudienceState", "Sin sincronizar");
    setText("#liveAudienceUpdated", "La audiencia se actualizará al publicar la lección.");
  }
}

function renderLiveSessionStatus() {
  const status = document.querySelector("#liveSessionStatus");
  const startButton = document.querySelector("#liveStartSessionBtn");
  const closeButton = document.querySelector("#liveCloseSessionBtn");
  if (status) {
    status.textContent = activeLiveSession
      ? `Sesión activa · ${new Date(activeLiveSession.startedAt).toLocaleTimeString()}`
      : "Sesión sin iniciar";
  }
  if (startButton) startButton.disabled = Boolean(activeLiveSession);
  if (closeButton) closeButton.disabled = !activeLiveSession;
}

function renderLiveEventLog() {
  const list = document.querySelector("#liveEventList");
  const events = activeLiveSession?.events || [];
  setText("#liveLogCount", String(events.length));
  if (!list) return;
  if (!activeLiveSession) {
    list.innerHTML = `<p class="empty-note">Inicia una sesión para registrar asistencia y bitácora.</p>`;
    return;
  }
  if (!events.length) {
    list.innerHTML = `<p class="empty-note">Sin eventos registrados.</p>`;
    return;
  }
  list.innerHTML = events.slice(0, 8).map((event) => `
    <div class="live-event-row">
      <span>${new Date(event.createdAt).toLocaleTimeString()}</span>
      <div>
        <strong>${event.title}</strong>
        <small>${event.actor?.name || "Sistema"}${event.detail ? ` · ${event.detail}` : ""}</small>
      </div>
    </div>
  `).join("");
}

function formatLiveDuration(startedAt, closedAt) {
  if (!startedAt) return "Sin registro";
  const end = closedAt ? new Date(closedAt).getTime() : Date.now();
  const minutes = Math.max(0, Math.round((end - new Date(startedAt).getTime()) / 60000));
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return `${hours} h ${rest} min`;
}

function countAttendance(attendances = [], status) {
  return attendances.filter((item) => item.status === status).length;
}

async function loadLiveSessionHistory() {
  if (!authToken || !course.id || !isInstructorLike()) {
    liveSessionHistory = [];
    selectedLiveSessionReport = null;
    return;
  }
  liveSessionHistory = await apiRequest(`/live-sessions?courseId=${course.id}`);
  if (!selectedLiveSessionReport && liveSessionHistory.length) {
    selectedLiveSessionReport = await apiRequest(`/live-sessions/${liveSessionHistory[0].id}`);
  }
}

function renderLiveSessionHistory() {
  const list = document.querySelector("#liveSessionHistoryList");
  const report = document.querySelector("#liveSessionReport");
  if (!list || !report) return;
  if (!liveSessionHistory.length) {
    list.innerHTML = `<p class="empty-note">Aún no hay sesiones registradas.</p>`;
    report.innerHTML = `<p class="empty-note">Inicia y cierra una sesión para generar evidencia.</p>`;
    return;
  }

  list.innerHTML = liveSessionHistory.map((session) => {
    const present = countAttendance(session.attendances, "present");
    const total = session.attendances?.length || 0;
    return `
      <button class="live-history-item ${selectedLiveSessionReport?.id === session.id ? "is-active" : ""}" type="button" data-live-session-report="${session.id}">
        <strong>${new Date(session.startedAt).toLocaleDateString()} · ${new Date(session.startedAt).toLocaleTimeString()}</strong>
        <span>${session.status === "active" ? "Activa" : "Cerrada"} · ${present}/${total} presentes · ${formatLiveDuration(session.startedAt, session.closedAt)}</span>
      </button>
    `;
  }).join("");

  list.querySelectorAll("[data-live-session-report]").forEach((button) => {
    button.addEventListener("click", async () => {
      selectedLiveSessionReport = await apiRequest(`/live-sessions/${button.dataset.liveSessionReport}`);
      renderLiveSessionHistory();
    });
  });

  const session = selectedLiveSessionReport || liveSessionHistory[0];
  const present = countAttendance(session.attendances, "present");
  const absent = countAttendance(session.attendances, "absent");
  const excused = countAttendance(session.attendances, "excused");
  const events = session.events || [];
  report.innerHTML = `
    <div class="report-actions">
      <button class="secondary-button" type="button" data-live-export-csv="${session.id}">Descargar CSV</button>
      <button class="primary-button" type="button" data-live-export-pdf="${session.id}">PDF / Imprimir</button>
    </div>
    <div class="report-summary">
      <div><span>Estado</span><strong>${session.status === "active" ? "Activa" : "Cerrada"}</strong></div>
      <div><span>Duración</span><strong>${formatLiveDuration(session.startedAt, session.closedAt)}</strong></div>
      <div><span>Avance</span><strong>${Math.round(Number(session.progressPercent || 0))}%</strong></div>
      <div><span>Asistencia</span><strong>${present}/${session.attendances?.length || 0}</strong></div>
    </div>
    <div class="report-attendance">
      <span>Ausentes: ${absent}</span>
      <span>Justificados: ${excused}</span>
      <span>Eventos: ${events.length}</span>
    </div>
    <div class="report-events">
      ${events.slice(0, 5).map((event) => `
        <div>
          <strong>${event.title}</strong>
          <small>${new Date(event.createdAt).toLocaleString()}${event.actor?.name ? ` · ${event.actor.name}` : ""}</small>
        </div>
      `).join("") || `<p class="empty-note">Sin eventos.</p>`}
    </div>
  `;
  report.querySelector("[data-live-export-csv]")?.addEventListener("click", () => {
    downloadLiveSessionCsv(session.id).catch(showApiWarning);
  });
  report.querySelector("[data-live-export-pdf]")?.addEventListener("click", () => {
    openLiveSessionPrintableReport(session.id).catch(showApiWarning);
  });
}

async function fetchAuthenticatedBlob(path, accept) {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: {
      Authorization: `Bearer ${authToken}`,
      Accept: accept
    }
  });
  if (!response.ok) {
    const error = await response.json().catch(() => ({ message: response.statusText }));
    throw new Error(error.message || "No se pudo generar el archivo.");
  }
  return response.blob();
}

async function downloadLiveSessionCsv(sessionId) {
  const blob = await fetchAuthenticatedBlob(`/live-sessions/${sessionId}/export.csv`, "text/csv");
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `evidencia-sesion-${sessionId}.csv`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

async function openLiveSessionPrintableReport(sessionId) {
  const blob = await fetchAuthenticatedBlob(`/live-sessions/${sessionId}/report.html`, "text/html");
  const url = URL.createObjectURL(blob);
  window.open(url, "_blank", "noopener,noreferrer");
  window.setTimeout(() => URL.revokeObjectURL(url), 60000);
}

async function loadActiveLiveSession() {
  if (!authToken || !course.id || !isInstructorLike()) {
    activeLiveSession = null;
    return null;
  }
  activeLiveSession = await apiRequest(`/live-sessions/active?courseId=${course.id}`);
  return activeLiveSession;
}

async function startLiveSession() {
  if (!course.id) throw new Error("Selecciona un curso antes de iniciar sesión.");
  activeLiveSession = await apiRequest("/live-sessions", {
    method: "POST",
    body: JSON.stringify({ courseId: course.id, title: `${course.title} · Sesión en vivo` })
  });
  showToast("Sesión en vivo iniciada.");
  selectedLiveSessionReport = activeLiveSession;
  await loadLiveSessionHistory();
  await renderLiveSessionPanel();
}

async function closeLiveSession() {
  if (!activeLiveSession?.id) return;
  activeLiveSession = await apiRequest(`/live-sessions/${activeLiveSession.id}/close`, { method: "POST" });
  showToast("Sesión cerrada con bitácora.");
  selectedLiveSessionReport = activeLiveSession;
  activeLiveSession = null;
  await loadLiveSessionHistory();
  await renderLiveSessionPanel();
}

async function updateLiveAttendance(userId, status) {
  if (!activeLiveSession?.id || !userId) return;
  activeLiveSession = await apiRequest(`/live-sessions/${activeLiveSession.id}/attendance`, {
    method: "POST",
    body: JSON.stringify({ userId, status })
  });
  showToast("Asistencia actualizada.");
  await renderLiveSessionPanel();
}

async function persistLiveProgress() {
  if (!activeLiveSession?.id) return;
  const { lesson, current, total, progress } = getCurrentLessonSummary();
  if (!lesson) return;
  activeLiveSession = await apiRequest(`/live-sessions/${activeLiveSession.id}/progress`, {
    method: "POST",
    body: JSON.stringify({
      lessonId: lesson.id || null,
      lessonIndex: current,
      lessonTotal: total,
      progressPercent: progress,
      lessonTitle: lesson.title,
      moduleTitle: lesson.module
    })
  });
}

async function renderLiveSessionPanel() {
  if (!document.querySelector("#live") || !isInstructorLike()) return;
  await loadActiveLiveSession();
  const { lesson, current, total, progress } = getCurrentLessonSummary();
  setText("#liveLessonTitle", lesson?.title || "Sin lección seleccionada");
  setText("#liveLessonMeta", lesson ? `${lesson.module} · Lección ${current} de ${total}` : "Curso en preparación");
  setText("#liveProgressText", lesson ? `${current} de ${total} lecciones` : "Sin lecciones");
  const fill = document.querySelector("#liveProgressFill");
  if (fill) fill.style.width = `${progress}%`;
  setText("#livePresenterStatus", activeLiveSession
    ? "La sesión está registrando asistencia, avance y bitácora."
    : "Inicia sesión para registrar asistencia y bitácora.");
  renderLiveSessionStatus();
  renderLiveParticipants();
  renderLiveEventLog();
  await loadLiveSessionHistory();
  renderLiveSessionHistory();
  await Promise.all([
    renderLiveAudienceState(),
    renderLiveAssessment()
  ]);
}

async function refreshCourseCatalog(selectedCourseId = course.id) {
  if (!authToken) return;
  const courses = await apiRequest("/courses");
  availableCourses = courses;
  const selected = courses.find((item) => item.id === selectedCourseId) || courses[0];
  if (selected) {
    apiBackedCourse = true;
    course = mapApiCourse(selected);
  }
  renderCourseCatalog();
}

async function selectCourse(courseId) {
  if (!courseId) return;
  const selected = await apiRequest(`/courses/${courseId}`);
  course = mapApiCourse(selected);
  await loadCourseProgress();
  await loadLearningResources();
  renderCourseWorkspace();
  await loadAssessmentData();
  await loadAnalyticsAndCertificates();
  await loadUsers();
  await loadParticipants();
}

function openCourseModal(mode = "edit") {
  courseModalMode = mode;
  const source = mode === "create"
    ? {
        title: "",
        description: "",
        category: "Operación comercial",
        difficulty: "Intermedia",
        duration: "2 horas",
        instructor: course.instructor || "Instructor PCI",
        status: "Borrador revisable"
      }
    : course;
  document.querySelector("#courseModalTitle").textContent = mode === "create" ? "Nuevo módulo/curso" : "Editar curso";
  courseForm.elements.title.value = source.title;
  courseForm.elements.description.value = source.description;
  courseForm.elements.category.value = source.category;
  courseForm.elements.difficulty.value = source.difficulty;
  courseForm.elements.duration.value = source.duration;
  courseForm.elements.instructor.value = source.instructor;
  courseForm.elements.status.value = source.status;
  courseModal.classList.add("is-visible");
  courseModal.setAttribute("aria-hidden", "false");
  courseForm.elements.title.focus();
}

function closeCourseModal() {
  courseModal.classList.remove("is-visible");
  courseModal.setAttribute("aria-hidden", "true");
}

document.querySelector("#editCourseBtn").addEventListener("click", () => openCourseModal("edit"));
document.querySelector("#courseHeroEditBtn")?.addEventListener("click", () => openCourseModal("edit"));
document.querySelector("#newCourseBtn")?.addEventListener("click", () => openCourseModal("create"));
courseSelector?.addEventListener("change", () => {
  selectCourse(courseSelector.value).catch(showApiWarning);
});
document.querySelector("#closeCourseModal").addEventListener("click", closeCourseModal);
courseModal.addEventListener("click", (event) => {
  if (event.target === courseModal) closeCourseModal();
});

document.querySelector("#publishCourseBtn")?.addEventListener("click", () => {
  if (!isInstructorLike()) return;
  saveCourse({ status: "Publicado", statusValue: "published" })
    .then(() => showToast("Curso publicado."))
    .catch(showApiWarning);
});

document.querySelector("#instructorModeBtn")?.addEventListener("click", () => {
  if (!isInstructorLike()) return;
  showView("player");
  updatePresenterStatus("Modo instructor listo.");
});

document.querySelector("#resetCourseBtn")?.addEventListener("click", () => {
  if (!isInstructorLike()) return;
  course = { ...defaultCourse };
  renderCourse();
  openCourseModal("edit");
});

courseForm.addEventListener("submit", (event) => {
  event.preventDefault();
  saveCourse({
    title: courseForm.elements.title.value.trim(),
    description: courseForm.elements.description.value.trim(),
    category: courseForm.elements.category.value.trim(),
    difficulty: courseForm.elements.difficulty.value,
    difficultyValue: normalizeDifficulty(courseForm.elements.difficulty.value),
    duration: courseForm.elements.duration.value.trim(),
    durationMinutes: parseDuration(courseForm.elements.duration.value.trim()),
    instructor: courseForm.elements.instructor.value.trim(),
    status: courseForm.elements.status.value,
    statusValue: normalizeStatus(courseForm.elements.status.value)
  })
    .then(() => {
      closeCourseModal();
      showToast(courseModalMode === "create" ? "Módulo/curso creado." : "Curso actualizado.");
    })
    .catch(showApiWarning);
});

async function enrollSelectedUser() {
  const selector = document.querySelector("#studentSelector");
  const userId = selector?.value;
  if (!course.id || !userId) throw new Error("Selecciona un participante disponible.");
  await apiRequest(`/courses/${course.id}/enrollments`, {
    method: "POST",
    body: JSON.stringify({ userId })
  });
  await loadParticipants();
  showToast("Participante inscrito.");
}

async function updateEnrollmentStatus(enrollmentId, status) {
  await apiRequest(`/enrollments/${enrollmentId}`, {
    method: "PATCH",
    body: JSON.stringify({ status })
  });
  await loadParticipants();
  showToast(status === "active" ? "Participante reactivado." : "Participante retirado.");
}

async function createNewCohort() {
  if (!course.id) throw new Error("Selecciona un curso antes de crear una generación.");
  const confirmed = await confirmAction({
    title: "Crear nueva generación",
    message: "Se cerrará la generación activa y el nuevo grupo iniciará sin avance. La generación anterior conservará su historial.",
    tone: "warning",
    confirmLabel: "Crear generación"
  });
  if (!confirmed) return;
  const dateLabel = new Date().toLocaleDateString("es-MX", { year: "numeric", month: "short", day: "2-digit" });
  activeCourseCohort = await apiRequest(`/courses/${course.id}/cohorts`, {
    method: "POST",
    body: JSON.stringify({ name: `${course.title} · Generación ${dateLabel}` })
  });
  activeLiveSession = null;
  currentLessonIndex = 0;
  continueLessonIndex = 0;
  await loadCourseProgress();
  await loadParticipants();
  renderLessonNav();
  selectLesson(0);
  showToast("Nueva generación creada. El grupo iniciará desde cero.");
}

async function resetPresentationProgress() {
  if (!flattenLessons().length) return;
  currentLessonIndex = 0;
  continueLessonIndex = 0;
  selectLesson(0);
  await publishCurrentLesson();
  await renderLiveSessionPanel();
  showToast("Presentación reiniciada en la primera lección.");
}

function renderModuleAccessOptions(selectedModules = []) {
  const selected = new Set(selectedModules);
  const container = document.querySelector("#moduleAccessOptions");
  if (!container) return;
  container.innerHTML = moduleCatalog.map((module) => `
    <label class="module-access-option">
      <input type="checkbox" name="moduleAccess" value="${module.id}" ${selected.has(module.id) ? "checked" : ""}>
      <span>${module.label}</span>
    </label>
  `).join("");
}

function applyDefaultModulesForSelectedRole() {
  const role = studentForm.elements.role.value;
  renderModuleAccessOptions(defaultModulesByRole[role] || defaultModulesByRole.student);
}

function selectedModuleAccess() {
  return Array.from(studentForm.querySelectorAll('[name="moduleAccess"]:checked')).map((input) => input.value);
}

function openUserModal(userId = "") {
  const user = users.find((item) => item.id === userId);
  studentForm.reset();
  studentForm.elements.id.value = user?.id || "";
  studentForm.elements.name.value = user?.name || "";
  studentForm.elements.email.value = user?.email || "";
  studentForm.elements.role.value = user?.role || "student";
  const passwordField = studentForm.querySelector('[data-field="userPassword"]');
  if (passwordField) passwordField.style.display = user ? "none" : "grid";
  renderModuleAccessOptions(getModuleAccess(user || { role: studentForm.elements.role.value }));
  document.querySelector("#studentModalTitle").textContent = user ? "Editar usuario" : "Nuevo usuario";
  studentModal.classList.add("is-visible");
  studentModal.setAttribute("aria-hidden", "false");
  studentForm.elements.name.focus();
}

function closeUserModal() {
  studentModal.classList.remove("is-visible");
  studentModal.setAttribute("aria-hidden", "true");
}

async function saveUser() {
  const id = studentForm.elements.id.value;
  const payload = {
    name: studentForm.elements.name.value.trim(),
    email: studentForm.elements.email.value.trim(),
    role: studentForm.elements.role.value,
    moduleAccess: selectedModuleAccess()
  };

  const saved = await apiRequest(id ? `/users/${id}` : "/users", {
    method: id ? "PUT" : "POST",
    body: JSON.stringify(id ? payload : {
      ...payload,
      password: studentForm.elements.password.value.trim() || undefined
    })
  });

  closeUserModal();
  await loadUsers();
  await loadParticipants();
  showToast(id ? "Usuario actualizado." : `Usuario creado. Contraseña temporal: ${saved.temporaryPassword}`);
}

document.querySelector("#enrollSelectedUserBtn")?.addEventListener("click", () => {
  enrollSelectedUser().catch(showApiWarning);
});
document.querySelector("#newCohortBtn")?.addEventListener("click", () => {
  createNewCohort().catch(showApiWarning);
});
document.querySelector("#resetPresentationBtn")?.addEventListener("click", () => {
  resetPresentationProgress().catch(showApiWarning);
});
document.querySelector("#newUserBtn")?.addEventListener("click", () => openUserModal());
document.querySelector("#closeStudentModal")?.addEventListener("click", closeUserModal);
document.querySelector("#cancelStudentBtn")?.addEventListener("click", closeUserModal);
document.querySelector("#applyRoleModulesBtn")?.addEventListener("click", applyDefaultModulesForSelectedRole);
studentForm?.elements.role.addEventListener("change", () => {
  if (!studentForm.elements.id.value) applyDefaultModulesForSelectedRole();
});
studentModal?.addEventListener("click", (event) => {
  if (event.target === studentModal) closeUserModal();
});
studentForm?.addEventListener("submit", (event) => {
  event.preventDefault();
  saveUser().catch(showApiWarning);
});

document.querySelector("#addLessonBtn").addEventListener("click", () => {
  openCurriculumModal("lesson-create");
});

document.querySelector("#addModuleBtn").addEventListener("click", () => {
  openCurriculumModal("module-create");
});

function renderModuleList() {
  const list = document.querySelector("#moduleList");
  const sourceModules = getDisplayModules();
  list.innerHTML = sourceModules.map((module, index) => `
    <div class="module-item">
      <div class="module-header">
        <div>
          <strong>${index + 1}. ${module.title}</strong>
          <p>${module.summary}</p>
          <small>${module.lessons.length} lección${module.lessons.length === 1 ? "" : "es"}</small>
        </div>
        <div class="module-actions">
          <button class="mini-button" data-action="module-edit" data-id="${module.id || ""}">Editar</button>
          <button class="mini-button" data-action="lesson-create" data-module-id="${module.id || ""}">Lección</button>
          <button class="mini-button danger" data-action="module-delete" data-id="${module.id || ""}">Eliminar</button>
        </div>
      </div>
      <div class="lesson-list">
        ${module.lessons.map((lesson) => `
          <div class="lesson-row">
            <div>
              <strong>${lesson.title}</strong>
              <span>${lesson.note || "Lección del curso"}</span>
            </div>
            <div class="lesson-actions">
              <button class="mini-button" data-action="lesson-edit" data-id="${lesson.id || ""}">Editar</button>
              <button class="mini-button" data-action="block-create" data-id="${lesson.id || ""}">Contenido</button>
              <button class="mini-button danger" data-action="lesson-delete" data-id="${lesson.id || ""}">Eliminar</button>
            </div>
          </div>
        `).join("")}
      </div>
    </div>
  `).join("");

  list.querySelectorAll("[data-action]").forEach((button) => {
    button.addEventListener("click", () => handleCurriculumAction(button));
  });
}

function flattenLessons() {
  return getDisplayModules().flatMap((module, moduleIndex) => module.lessons.map((lesson, lessonIndex) => ({
    ...lesson,
    module: module.title,
    moduleIndex,
    moduleLessonIndex: lessonIndex,
    moduleLessonTotal: module.lessons.length
  })));
}

function getLessonContext(index = currentLessonIndex) {
  const lessons = flattenLessons();
  const lesson = lessons[Math.max(0, Math.min(index, lessons.length - 1))];
  if (!lesson) {
    return { lesson: null, lessonIndex: 0, lessonTotal: 0, progressPercent: 0, moduleLabel: "Módulo" };
  }
  const lessonIndex = Number(lesson.moduleLessonIndex || 0) + 1;
  const lessonTotal = Math.max(Number(lesson.moduleLessonTotal || 0), 1);
  return {
    lesson,
    lessonIndex,
    lessonTotal,
    progressPercent: Math.round((lessonIndex / lessonTotal) * 100),
    moduleLabel: `Módulo ${Number(lesson.moduleIndex || 0) + 1}`
  };
}

function renderLearningHome() {
  const lessons = flattenLessons();
  if (!lessons.length) return;
  const nextOpenIndex = lessons.findIndex((lesson) => !isLessonCompleted(lesson));
  const isComplete = nextOpenIndex < 0;
  const index = Math.max(0, Math.min(isComplete ? lessons.length - 1 : nextOpenIndex, lessons.length - 1));
  continueLessonIndex = index;
  const lesson = lessons[index];
  const completed = lessons.filter(isLessonCompleted).length;
  const total = lessons.length;
  const progress = Math.round((completed / total) * 100);
  const summary = lesson.note || lesson.summary || "Continúa con la siguiente actividad del curso.";
  const continueButton = document.querySelector("#continueLearningBtn");

  document.querySelector("#homeLessonPosition").textContent = isComplete ? `Curso completo · ${total} lecciones` : `Lección ${index + 1} de ${total}`;
  document.querySelector("#homeLessonTitle").textContent = isComplete ? "Listo para evaluación final" : (lesson.title || "Continuar aprendizaje");
  document.querySelector("#homeLessonSummary").textContent = isComplete
    ? "Terminaste el contenido requerido. El siguiente paso es validar criterio, trazabilidad y aplicación operativa."
    : (summary.length > 92 ? `${summary.slice(0, 89)}...` : summary);
  document.querySelector("#homeLessonCount").textContent = `${completed}/${total}`;
  document.querySelector("#homeLessonProgress").style.width = `${progress}%`;
  document.querySelector("#homeLessonDuration").textContent = isComplete ? "Contenido completado" : `${lesson.durationMinutes || 18} min estimados`;
  if (continueButton) {
    continueButton.textContent = isComplete ? "Iniciar evaluación" : "Continuar";
    continueButton.dataset.courseComplete = String(isComplete);
  }
  renderLearningJourney(index, isComplete);
}

function renderLearningJourney(currentIndex, isCourseComplete) {
  const target = document.querySelector("#homeLearningJourney");
  if (!target) return;

  const displayModules = getDisplayModules().filter((module) => module.lessons?.length);
  let lessonCursor = 0;
  const moduleRows = displayModules.map((module) => {
    const lessons = module.lessons || [];
    const total = lessons.length;
    const completed = lessons.filter(isLessonCompleted).length;
    const startsAt = lessonCursor;
    const endsAt = lessonCursor + total - 1;
    const isCurrent = !isCourseComplete && currentIndex >= startsAt && currentIndex <= endsAt;
    const isComplete = total > 0 && completed >= total;
    lessonCursor += total;

    const status = isComplete
      ? `Completado · ${total} ${total === 1 ? "lección" : "lecciones"}`
      : isCurrent
        ? `En curso · ${completed} de ${total} ${total === 1 ? "lección" : "lecciones"} · estás aquí`
        : `Pendiente · ${total} ${total === 1 ? "lección" : "lecciones"}`;

    return `
      <li class="${isComplete ? "is-complete" : ""} ${isCurrent ? "is-current" : ""}">
        <span></span>
        <div>
          <strong>${escapeHtml(module.title)}</strong>
          <p>${status}</p>
        </div>
      </li>
    `;
  });

  const lessons = flattenLessons();
  const completedLessons = lessons.filter(isLessonCompleted).length;
  const remainingLessons = Math.max(lessons.length - completedLessons, 0);
  const finalAssessmentText = isCourseComplete
    ? "Desbloqueada · lista para iniciar"
    : `Se desbloquea al completar ${remainingLessons} ${remainingLessons === 1 ? "lección" : "lecciones"}.`;

  target.innerHTML = `
    ${moduleRows.join("")}
    <li class="${isCourseComplete ? "is-current" : ""}">
      <span></span>
      <div>
        <strong>Evaluación final</strong>
        <p>${finalAssessmentText}</p>
      </div>
    </li>
  `;
}

function getDisplayModules() {
  if (!course.modules?.length) return modules;
  return course.modules.map((module) => ({
    id: module.id,
    title: module.title,
    summary: module.summary || "Sección del curso cargada desde backend.",
    lessons: module.lessons.map((lesson) => ({
      id: lesson.id,
      title: lesson.title,
      blocks: lesson.contentBlocks || [],
      durationMinutes: lesson.durationMinutes,
      status: lesson.status,
      formula: lesson.contentBlocks?.[0]?.body || "Contenido editable desde backend.",
      note: lesson.summary || "Lección cargada desde PostgreSQL."
    }))
  }));
}

function findModule(id) {
  return getDisplayModules().find((module) => module.id === id);
}

function findLesson(id) {
  return getDisplayModules().flatMap((module) => module.lessons).find((lesson) => lesson.id === id);
}

function handleCurriculumAction(button) {
  const action = button.dataset.action;
  if (action === "module-edit") return openCurriculumModal("module-edit", button.dataset.id);
  if (action === "lesson-create") return openCurriculumModal("lesson-create", button.dataset.moduleId);
  if (action === "lesson-edit") return openCurriculumModal("lesson-edit", button.dataset.id);
  if (action === "block-create") return openCurriculumModal("block-create", button.dataset.id);
  if (action === "module-delete") return deleteCurriculum("module", button.dataset.id);
  if (action === "lesson-delete") return deleteCurriculum("lesson", button.dataset.id);
}

function openCurriculumModal(mode, id = "") {
  if (!apiBackedCourse || !course.id) {
    showProductMessage({
      title: "Backend requerido",
      message: "El editor de estructura necesita el backend activo para guardar módulos, lecciones y bloques.",
      tone: "warning"
    });
    return;
  }

  curriculumForm.reset();
  curriculumForm.elements.mode.value = mode;
  curriculumForm.elements.id.value = id || "";
  curriculumForm.elements.moduleId.innerHTML = getDisplayModules()
    .map((module) => `<option value="${module.id || ""}">${module.title}</option>`)
    .join("");

  const isModule = mode.startsWith("module");
  const isBlock = mode.startsWith("block");
  const moduleSelect = curriculumForm.querySelector('[data-field="moduleSelect"]');
  const contentTypeField = curriculumForm.querySelector('[data-field="contentType"]');
  const assetUrlField = curriculumForm.querySelector('[data-field="assetUrl"]');
  moduleSelect.style.display = isModule || isBlock ? "none" : "grid";
  contentTypeField.style.display = isBlock ? "grid" : "none";
  assetUrlField.style.display = isBlock ? "grid" : "none";
  curriculumForm.elements.durationMinutes.closest(".field").style.display = isModule || isBlock ? "none" : "grid";
  curriculumForm.elements.status.closest(".field").style.display = isModule || isBlock ? "none" : "grid";
  curriculumForm.elements.contentType.value = "note";
  curriculumForm.elements.assetUrl.value = "";
  document.querySelector("#deleteCurriculumBtn").style.display = mode.includes("edit") ? "inline-block" : "none";
  document.querySelector("#curriculumModalTitle").textContent = {
    "module-create": "Agregar sección",
    "module-edit": "Editar sección",
    "lesson-create": "Agregar lección",
    "lesson-edit": "Editar lección",
    "block-create": "Agregar contenido"
  }[mode] || "Editar estructura";

  if (mode === "module-edit") {
    const module = findModule(id);
    curriculumForm.elements.title.value = module?.title || "";
    curriculumForm.elements.summary.value = module?.summary || "";
  }

  if (mode === "lesson-create" && id) {
    curriculumForm.elements.moduleId.value = id;
  }

  if (mode === "lesson-edit") {
    const lesson = findLesson(id);
    curriculumForm.elements.title.value = lesson?.title || "";
    curriculumForm.elements.summary.value = lesson?.note || "";
    curriculumForm.elements.durationMinutes.value = "45";
    curriculumForm.elements.status.value = "published";
  }

  if (mode === "block-create") {
    curriculumForm.elements.title.value = "Resumen técnico";
    curriculumForm.elements.summary.value = "";
    curriculumForm.elements.assetUrl.placeholder = "https://video, imagen, PDF o sistema de práctica";
  }

  curriculumModal.classList.add("is-visible");
  curriculumModal.setAttribute("aria-hidden", "false");
  curriculumForm.elements.title.focus();
}

function closeCurriculumModal() {
  curriculumModal.classList.remove("is-visible");
  curriculumModal.setAttribute("aria-hidden", "true");
}

document.querySelector("#closeCurriculumModal").addEventListener("click", closeCurriculumModal);
curriculumModal.addEventListener("click", (event) => {
  if (event.target === curriculumModal) closeCurriculumModal();
});

document.querySelector("#deleteCurriculumBtn").addEventListener("click", () => {
  const mode = curriculumForm.elements.mode.value;
  const id = curriculumForm.elements.id.value;
  if (mode === "module-edit") return deleteCurriculum("module", id);
  if (mode === "lesson-edit") return deleteCurriculum("lesson", id);
});

curriculumForm.addEventListener("submit", (event) => {
  event.preventDefault();
  saveCurriculum().catch(showApiWarning);
});

async function saveCurriculum() {
  const mode = curriculumForm.elements.mode.value;
  const id = curriculumForm.elements.id.value;
  const title = curriculumForm.elements.title.value.trim();
  const summary = curriculumForm.elements.summary.value.trim();

  if (mode === "module-create") {
    await apiRequest(`/courses/${course.id}/modules`, {
      method: "POST",
      body: JSON.stringify({ title, summary })
    });
  }

  if (mode === "module-edit") {
    await apiRequest(`/modules/${id}`, {
      method: "PUT",
      body: JSON.stringify({ title, summary })
    });
  }

  if (mode === "lesson-create") {
    await apiRequest(`/modules/${curriculumForm.elements.moduleId.value}/lessons`, {
      method: "POST",
      body: JSON.stringify({
        title,
        summary,
        durationMinutes: Number(curriculumForm.elements.durationMinutes.value || 0),
        status: curriculumForm.elements.status.value
      })
    });
  }

  if (mode === "lesson-edit") {
    await apiRequest(`/lessons/${id}`, {
      method: "PUT",
      body: JSON.stringify({
        title,
        summary,
        durationMinutes: Number(curriculumForm.elements.durationMinutes.value || 0),
        status: curriculumForm.elements.status.value
      })
    });
  }

  if (mode === "block-create") {
    const contentType = curriculumForm.elements.contentType.value || "note";
    const assetUrl = curriculumForm.elements.assetUrl.value.trim();
    await apiRequest(`/lessons/${id}/content-blocks`, {
      method: "POST",
      body: JSON.stringify({
        type: contentType,
        title,
        body: summary,
        assetUrl: assetUrl || undefined
      })
    });
  }

  await reloadCourse();
  closeCurriculumModal();
}

async function deleteCurriculum(type, id) {
  if (!id) return;
  const label = type === "module" ? "módulo" : "lección";
  const confirmed = await confirmAction({
    title: `Eliminar ${label}`,
    message: `Esta acción eliminará el ${label} seleccionado de la estructura del curso. Revisa que no sea parte de una sesión o evaluación publicada.`,
    tone: "danger",
    confirmLabel: "Eliminar",
    confirmVariant: "danger"
  });
  if (!confirmed) return;
  await apiRequest(`/${type === "module" ? "modules" : "lessons"}/${id}`, { method: "DELETE" });
  await reloadCourse();
  closeCurriculumModal();
}

async function reloadCourse() {
  const fresh = await apiRequest(`/courses/${course.id}`);
  course = mapApiCourse(fresh);
  await loadCourseProgress();
  await loadLearningResources();
  renderModuleList();
  renderLessonNav();
  renderCourse();
  renderLearningHome();
}

function readFileAsBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || "").split(",")[1] || "");
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

async function loadLearningResources() {
  if (!authToken || !course.id || !isInstructorLike()) {
    learningResources = [];
    renderLearningResources();
    return;
  }
  try {
    learningResources = await apiRequest(`/resources?courseId=${course.id}`);
  } catch {
    learningResources = [];
  }
  renderLearningResources();
}

function resourceTypeLabel(type) {
  return {
    image: "Imagen",
    video: "Video",
    pdf: "PDF",
    document: "Documento",
    spreadsheet: "Hoja de cálculo",
    link: "Enlace",
    demo: "Demo"
  }[type] || "Recurso";
}

function resourceScopeLabel(scope) {
  return {
    course_material: "Material de curso",
    preparation: "Preparación"
  }[scope] || "Material";
}

function renderResourcePreview(resource) {
  if (resource.type === "image") {
    return `<img class="resource-preview-thumb" src="${escapeHtml(resource.url)}" alt="${escapeHtml(resource.title)}" loading="lazy">`;
  }
  if (resource.type === "video") {
    return `<video class="resource-preview-thumb" src="${escapeHtml(resource.url)}" controls muted preload="metadata"></video>`;
  }
  const initials = resource.type === "demo" ? "DEMO" : resource.type === "pdf" ? "PDF" : "DOC";
  return `<div class="resource-preview-file">${initials}</div>`;
}

function renderLearningResources() {
  const list = document.querySelector("#resourceLibraryList");
  const count = document.querySelector("#resourceCount");
  const filteredResources = resourceScopeFilter === "all"
    ? learningResources
    : learningResources.filter((resource) => (resource.scope || "course_material") === resourceScopeFilter);
  if (count) count.textContent = `${filteredResources.length}/${learningResources.length}`;
  document.querySelectorAll("[data-resource-scope-filter]").forEach((button) => {
    button.classList.toggle("is-active", button.dataset.resourceScopeFilter === resourceScopeFilter);
  });
  if (!list) return;
  if (!filteredResources.length) {
    list.innerHTML = `<p class="empty-state">Sube imágenes, videos, PDFs, evidencias o archivos base para reutilizarlos en tus lecciones.</p>`;
    return;
  }
  list.innerHTML = filteredResources.map((resource) => {
    const scope = resource.scope || "course_material";
    const canAttach = scope === "course_material";
    return `
    <article class="resource-library-item ${scope === "preparation" ? "is-private" : ""}">
      ${renderResourcePreview(resource)}
      <div>
        <strong>${escapeHtml(resource.title)}</strong>
        <span>${resourceTypeLabel(resource.type)} · ${resourceScopeLabel(scope)} · v${resource.version || 1} · ${Math.round((resource.sizeBytes || 0) / 1024)} KB</span>
        ${resource.description ? `<p>${escapeHtml(resource.description)}</p>` : ""}
      </div>
      <div class="resource-library-actions">
        <a class="text-button" href="${escapeHtml(resource.url)}" target="_blank" rel="noopener noreferrer">Preview</a>
        <button class="text-button" type="button" data-resource-download-id="${resource.id}">Descargar</button>
        <label class="text-button resource-replace-action">
          Reemplazar
          <input type="file" data-resource-replace="${resource.id}" hidden>
        </label>
        <button class="text-button" type="button" data-resource-scope="${resource.id}" data-next-scope="${scope === "preparation" ? "course_material" : "preparation"}">${scope === "preparation" ? "Promover" : "Mover a preparación"}</button>
        <button class="secondary-button" type="button" data-resource-attach="${resource.id}" ${canAttach ? "" : "disabled title=\"Promueve el recurso para vincularlo\""}>Usar en lección destino</button>
      </div>
    </article>
  `;
  }).join("");
  list.querySelectorAll("[data-resource-attach]").forEach((button) => {
    button.addEventListener("click", () => attachResourceToCurrentLesson(button.dataset.resourceAttach).catch(showApiWarning));
  });
  list.querySelectorAll("[data-resource-download-id]").forEach((button) => {
    button.addEventListener("click", () => downloadResourceById(button.dataset.resourceDownloadId).catch(showApiWarning));
  });
  list.querySelectorAll("[data-resource-scope]").forEach((button) => {
    button.addEventListener("click", () => updateResourceScope(button.dataset.resourceScope, button.dataset.nextScope).catch(showApiWarning));
  });
  list.querySelectorAll("[data-resource-replace]").forEach((input) => {
    input.addEventListener("change", () => replaceResourceFile(input.dataset.resourceReplace, input.files?.[0]).catch(showApiWarning));
  });
}

async function uploadLearningResource(event) {
  event.preventDefault();
  if (!course.id) return;
  const form = event.currentTarget;
  const file = form.elements.file.files?.[0];
  if (!file) {
    showProductMessage({
      title: "Selecciona un archivo",
      message: "El recurso necesita un archivo para poder guardarse en la biblioteca del curso.",
      tone: "warning"
    });
    return;
  }
  const submit = form.querySelector("button[type='submit']");
  const previousText = submit.textContent;
  submit.disabled = true;
  submit.textContent = "Subiendo...";
  try {
    const dataBase64 = await readFileAsBase64(file);
    const resource = await apiRequest("/resources", {
      method: "POST",
      body: JSON.stringify({
        courseId: course.id,
        title: form.elements.title.value.trim() || file.name.replace(/\.[^.]+$/, ""),
        description: form.elements.description.value.trim() || undefined,
        type: form.elements.type.value,
        scope: form.elements.scope.value,
        fileName: file.name,
        mimeType: file.type || "application/octet-stream",
        dataBase64
      })
    });
    learningResources = [resource, ...learningResources];
    form.reset();
    renderLearningResources();
    showToast("Recurso agregado a la biblioteca.");
  } finally {
    submit.disabled = false;
    submit.textContent = previousText;
  }
}

async function updateResourceScope(resourceId, scope) {
  const resource = await apiRequest(`/resources/${resourceId}`, {
    method: "PATCH",
    body: JSON.stringify({ scope })
  });
  learningResources = learningResources.map((item) => item.id === resourceId ? resource : item);
  renderLearningResources();
  await reloadCourse();
  showToast(scope === "course_material" ? "Recurso promovido a material de curso." : "Recurso movido al repositorio de preparación.");
}

async function replaceResourceFile(resourceId, file) {
  if (!resourceId || !file) return;
  const dataBase64 = await readFileAsBase64(file);
  const resource = await apiRequest(`/resources/${resourceId}/file`, {
    method: "PUT",
    body: JSON.stringify({
      fileName: file.name,
      mimeType: file.type || "application/octet-stream",
      dataBase64
    })
  });
  learningResources = learningResources.map((item) => item.id === resourceId ? resource : item);
  renderLearningResources();
  await reloadCourse();
  showToast("Archivo reemplazado y lecciones vinculadas actualizadas.");
}

async function downloadResourceById(resourceId) {
  const resource = learningResources.find((item) => item.id === resourceId);
  const blob = await fetchAuthenticatedBlob(`/resources/${resourceId}/download`, resource?.mimeType || "application/octet-stream");
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = resource?.fileName || "recurso";
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

async function attachResourceToCurrentLesson(resourceId) {
  const targetLessonId = document.querySelector("#resourceTargetLesson")?.value || flattenLessons()[currentLessonIndex]?.id;
  if (!targetLessonId) throw new Error("Selecciona una lección antes de vincular el recurso.");
  await apiRequest("/resources/link", {
    method: "POST",
    body: JSON.stringify({ lessonId: targetLessonId, resourceId })
  });
  await reloadCourse();
  showView("player");
  showToast("Recurso vinculado a la lección.");
}

function renderLessonNav() {
  const lessons = flattenLessons();
  const nav = document.querySelector("#lessonNav");
  nav.innerHTML = lessons.map((lesson, index) => `
    <button class="lesson-button ${index === 0 ? "is-active" : ""} ${isLessonCompleted(lesson) ? "is-complete" : ""}" data-lesson="${index}">
      <strong>${isLessonCompleted(lesson) ? "✓" : String(index + 1).padStart(2, "0")}</strong> ${lesson.title}
    </button>
  `).join("");

  nav.querySelectorAll(".lesson-button").forEach((button) => {
    button.addEventListener("click", () => selectLesson(Number(button.dataset.lesson)));
  });

  selectLesson(Math.min(currentLessonIndex, Math.max(lessons.length - 1, 0)));
}

function getPrimaryLessonBlock(blocks = []) {
  return blocks.find((block) => block.body) || blocks[0];
}

function getLessonBlockKind(block = {}) {
  const title = String(block.title || "").toLowerCase();
  if (title.includes("caso")) return { className: "is-case", label: "Caso operativo" };
  if (title.includes("ejemplo")) return { className: "is-example", label: "Ejemplo aplicado" };
  if (title.includes("error") || title.includes("riesgo")) return { className: "is-risk", label: "Cuidado operativo" };
  if (title.includes("validación") || title.includes("validacion") || title.includes("comprobación") || title.includes("comprobacion")) {
    return { className: "is-check", label: "Validación" };
  }
  if (title.includes("criterio")) return { className: "is-criterion", label: "Criterio experto" };
  return { className: "", label: "Contenido" };
}

function renderLessonBlock(block) {
  const title = escapeHtml(block.title || "Contenido");
  const body = block.body ? `<p>${escapeHtml(block.body)}</p>` : "";
  const assetUrl = block.assetUrl || "";
  const kind = getLessonBlockKind(block);
  const kindBadge = `<span class="lesson-block-kind">${kind.label}</span>`;

  if (block.type === "image" && assetUrl) {
    return `
      <article class="lesson-block media-block ${kind.className}">
        ${kindBadge}
        <strong>${title}</strong>
        <img src="${escapeHtml(assetUrl)}" alt="${title}" loading="lazy">
        ${body}
      </article>
    `;
  }

  if (block.type === "video" && assetUrl) {
    const embedUrl = getVideoEmbedUrl(assetUrl);
    const isDirectVideo = /\.(mp4|webm|ogg)(\?.*)?$/i.test(assetUrl);
    return `
      <article class="lesson-block media-block ${kind.className}">
        ${kindBadge}
        <strong>${title}</strong>
        ${isDirectVideo
          ? `<video controls src="${escapeHtml(assetUrl)}"></video>`
          : `<iframe class="video-frame" src="${escapeHtml(embedUrl)}" title="${title}" loading="lazy" allowfullscreen></iframe>`}
        ${body}
      </article>
    `;
  }

  if (["link", "pdf", "live_demo"].includes(block.type) && assetUrl) {
    const label = block.type === "live_demo" ? "Abrir demo del sistema" : block.type === "pdf" ? "Abrir recurso" : "Abrir enlace";
    return `
      <article class="lesson-block demo-link-card ${kind.className}">
        <div>
          ${kindBadge}
          <strong>${title}</strong>
          ${body}
        </div>
        <a class="resource-link" href="${escapeHtml(assetUrl)}" target="_blank" rel="noopener noreferrer">${label}</a>
      </article>
    `;
  }

  return `
    <article class="lesson-block ${kind.className}">
      ${kindBadge}
      <strong>${title}</strong>
      ${body}
    </article>
  `;
}

function getBlockResourceId(block) {
  return block?.metadataJson?.resourceId || null;
}

function renderLessonResourceMenu(lesson) {
  const menu = document.querySelector("#lessonResourceMenu");
  if (!menu) return;
  const resources = (lesson?.blocks || []).filter((block) => block.assetUrl);
  if (!resources.length) {
    menu.innerHTML = `<span class="lesson-menu-empty">Sin recursos vinculados.</span>`;
    return;
  }
  menu.innerHTML = resources.map((block) => {
    const resourceId = getBlockResourceId(block);
    return `
      <div class="lesson-menu-resource">
        <strong>${escapeHtml(block.title || "Recurso")}</strong>
        <div>
          <a href="${escapeHtml(block.assetUrl)}" target="_blank" rel="noopener noreferrer">Abrir</a>
          ${resourceId ? `<button type="button" data-linked-resource-download="${resourceId}">Descargar</button>` : ""}
        </div>
      </div>
    `;
  }).join("");
  menu.querySelectorAll("[data-linked-resource-download]").forEach((button) => {
    button.addEventListener("click", () => downloadResourceById(button.dataset.linkedResourceDownload).catch(showApiWarning));
  });
}

function selectLesson(index) {
  const lessons = flattenLessons();
  if (!lessons.length) return;
  currentLessonIndex = Math.max(0, Math.min(index, lessons.length - 1));
  currentScriptStepIndex = 0;
  const lesson = lessons[currentLessonIndex];
  const blocks = lesson.blocks || [];
  const primaryBlock = getPrimaryLessonBlock(blocks);
  document.querySelector("#lessonModule").textContent = lesson.module;
  document.querySelector("#lessonTitle").textContent = lesson.title;
  document.querySelector("#lessonSummary").textContent = "Lección del curso Módulo Ofertas enfocada en aplicación práctica y revisión profesional.";
  document.querySelector("#lessonPrimaryBlockTitle").textContent = primaryBlock?.title || "Contenido clave";
  document.querySelector("#lessonFormula").textContent = primaryBlock?.body || lesson.formula;
  document.querySelector("#lessonNote").textContent = lesson.note;
  document.querySelector("#lessonBlocks").innerHTML = blocks
    .filter((block) => block !== primaryBlock)
    .map(renderLessonBlock)
    .join("");
  renderLessonResourceMenu(lesson);
  document.querySelectorAll(".lesson-button").forEach((button) => {
    button.classList.toggle("is-active", Number(button.dataset.lesson) === currentLessonIndex);
  });
  renderResourceTargetLessons();
  renderPlayerProgress(lessons);
  renderLessonNextStep(lessons, lesson);
  renderLessonCompletionState(lesson);
  renderLessonQuickCheck(lesson);
  renderLessonNotes(lesson);
  renderClassModeBar(lesson);
  loadLessonScript(lesson).catch(() => undefined);
  loadLessonLearningState(lesson).then(() => {
    renderLessonQuickCheck(lesson);
    renderLessonNotes(lesson);
  }).catch(() => undefined);
  if (currentUser?.role === "instructor" || currentUser?.role === "admin") {
    publishCurrentLesson().catch(() => undefined);
  }
  markLessonInProgress(lesson).catch(() => undefined);
  renderLiveSessionPanel().catch(() => undefined);
}

function renderLessonNextStep(lessons, lesson) {
  const next = lessons[currentLessonIndex + 1];
  const text = isLessonCompleted(lesson)
    ? next
      ? `Continúa con “${next.title}”.`
      : "Ya completaste el contenido. Puedes presentar la evaluación final."
    : "Completa la lectura, descarga los recursos y responde la comprobación rápida.";
  setText("#lessonNextStep", text);
  const button = document.querySelector("#jumpNextLessonBtn");
  if (button) {
    button.disabled = !next;
    button.textContent = next ? "Ir a la siguiente lección" : "Curso listo para evaluación";
  }
}

function renderLessonCompletionState(lesson) {
  const button = document.querySelector("#completeLessonBtn");
  if (!button) return;
  if (!activeEnrollment) {
    button.textContent = "Vista previa";
    button.disabled = true;
    button.classList.remove("is-complete");
    return;
  }
  const completed = isLessonCompleted(lesson);
  button.textContent = completed ? "Lección completada" : "Marcar completada";
  button.classList.toggle("is-complete", completed);
  button.disabled = completed;
}

function buildLessonCheck(lesson) {
  const text = `${lesson.title || ""} ${lesson.note || ""}`.toLowerCase();
  if (text.includes("oferta por unidad")) {
    return {
      prompt: "CFE envía una actualización de límites a media mañana. ¿Qué haces antes de recalcular la oferta?",
      options: [
        "Confirmar hora, unidad, fuente del archivo y alcance del cambio",
        "Recalcular de inmediato y reemplazar la evidencia anterior",
        "Usar el límite más alto para evitar restricciones"
      ],
      correctIndex: 0,
      feedback: "Correcto. Primero se confirma el impacto operativo y la trazabilidad del insumo."
    };
  }
  if (text.includes("power query") || text.includes("datos") || text.includes("archivo")) {
    return {
      prompt: "Si el archivo CFE cambia de estructura, ¿qué práctica reduce mejor errores antes de cargar la oferta?",
      options: [
        "Conservar una tabla estructurada y transformaciones trazables",
        "Editar cada celda manualmente hasta que cuadre",
        "Eliminar columnas sin documentar el criterio"
      ],
      correctIndex: 0,
      feedback: "Correcto. La trazabilidad del dato fuente y de la transformación es clave."
    };
  }
  if (text.includes("arranque")) {
    return {
      prompt: "Una unidad reporta arranque caliente distinto al esperado. ¿Qué debe explicar el cálculo?",
      options: [
        "Consumos, precio de combustible, energía auxiliar y otros costos",
        "Solo el PML promedio del día",
        "Únicamente el nombre de la unidad"
      ],
      correctIndex: 0,
      feedback: "Bien. El costo debe poder reconstruirse desde sus insumos."
    };
  }
  if (text.includes("reserva") || text.includes("servicios conexos")) {
    return {
      prompt: "La reserva calculada se ve mayor a la capacidad real disponible. ¿Qué la limita normalmente?",
      options: [
        "Rampa, límites operativos y máximos permitidos",
        "El nombre comercial del servicio",
        "La cantidad de pestañas del archivo"
      ],
      correctIndex: 0,
      feedback: "Exacto. La reserva se acota por capacidad real y reglas operativas."
    };
  }
  return {
    prompt: "Antes de cerrar la lección, ¿cuál es la evidencia mínima para defender una oferta?",
    options: [
      "Dato fuente, transformación aplicada y resultado final",
      "Solo el resultado final",
      "Una captura sin explicación técnica"
    ],
    correctIndex: 0,
    feedback: "Correcto. Sin esos tres elementos, la revisión queda débil."
  };
}

async function loadLessonLearningState(lesson) {
  if (!authToken || !lesson?.id) return null;
  const state = await apiRequest(`/learning/lessons/${lesson.id}/state`);
  lessonLearningStateById.set(lesson.id, state);
  return state;
}

function getPersistedLessonCheck(lesson, prompt) {
  const state = lesson?.id ? lessonLearningStateById.get(lesson.id) : null;
  const check = state?.checks?.find((item) => item.prompt === prompt);
  return check ? { index: check.selectedIndex, correct: check.correct, persisted: true } : null;
}

function getLessonNoteFromState(lesson, visibility) {
  const state = lesson?.id ? lessonLearningStateById.get(lesson.id) : null;
  return state?.notes?.find((note) => note.visibility === visibility)?.body || "";
}

function scheduleLessonNoteSave(lesson, visibility, body) {
  if (!lesson?.id || !authToken) return;
  const key = `${lesson.id}:${visibility}`;
  window.clearTimeout(lessonNoteSaveTimers.get(key));
  lessonNoteSaveTimers.set(key, window.setTimeout(() => {
    apiRequest(`/learning/lessons/${lesson.id}/notes`, {
      method: "PUT",
      body: JSON.stringify({ visibility, body })
    })
      .then((note) => {
        const current = lessonLearningStateById.get(lesson.id) || { notes: [], checks: [] };
        const notes = current.notes.filter((item) => item.visibility !== visibility);
        lessonLearningStateById.set(lesson.id, { ...current, notes: [...notes, note] });
      })
      .catch(() => undefined);
  }, 500));
}

async function persistLessonCheckResult(lesson, check, index, correct) {
  if (!lesson?.id || !authToken) return;
  const saved = await apiRequest(`/learning/lessons/${lesson.id}/checks`, {
    method: "POST",
    body: JSON.stringify({
      prompt: check.prompt,
      selectedIndex: index,
      correct,
      feedback: correct ? check.feedback : "Revisa el contenido clave e inténtalo de nuevo."
    })
  });
  const current = lessonLearningStateById.get(lesson.id) || { notes: [], checks: [] };
  const checks = current.checks.filter((item) => item.prompt !== check.prompt);
  lessonLearningStateById.set(lesson.id, { ...current, checks: [saved, ...checks] });
}

function renderLessonQuickCheck(lesson) {
  const check = buildLessonCheck(lesson);
  const persistedCheck = getPersistedLessonCheck(lesson, check.prompt);
  if (persistedCheck && !lessonCheckResults.has(getLessonKey(lesson))) {
    lessonCheckResults.set(getLessonKey(lesson), persistedCheck);
  }
  const savedCheck = localStorage.getItem(getLessonStorageKey(lesson, "quickCheck"));
  if (savedCheck && !lessonCheckResults.has(getLessonKey(lesson))) {
    try {
      lessonCheckResults.set(getLessonKey(lesson), JSON.parse(savedCheck));
    } catch {
      localStorage.removeItem(getLessonStorageKey(lesson, "quickCheck"));
    }
  }
  const result = lessonCheckResults.get(getLessonKey(lesson));
  setText("#lessonCheckPrompt", check.prompt);
  setText("#lessonCheckState", result?.correct ? "Correcta" : result ? "Revisar" : "Pendiente");
  const feedback = document.querySelector("#lessonCheckFeedback");
  if (feedback) {
    feedback.textContent = result ? (result.correct ? check.feedback : "Revisa el contenido clave e inténtalo de nuevo.") : "";
    feedback.classList.toggle("is-correct", Boolean(result?.correct));
  }
  const options = document.querySelector("#lessonCheckOptions");
  if (!options) return;
  options.innerHTML = check.options.map((option, index) => `
    <button type="button" class="${result?.index === index ? "is-selected" : ""}" data-check-option="${index}">
      ${option}
    </button>
  `).join("");
  options.querySelectorAll("[data-check-option]").forEach((button) => {
    button.addEventListener("click", () => {
      const index = Number(button.dataset.checkOption);
      const correct = index === check.correctIndex;
      lessonCheckResults.set(getLessonKey(lesson), { index, correct });
      localStorage.setItem(getLessonStorageKey(lesson, "quickCheck"), JSON.stringify({ index, correct }));
      persistLessonCheckResult(lesson, check, index, correct).catch(() => undefined);
      renderLessonQuickCheck(lesson);
    });
  });
}

function renderLessonNotes(lesson) {
  const participantNotes = document.querySelector("#participantLessonNotes");
  const instructorNotes = document.querySelector("#instructorLessonNotes");
  if (participantNotes) participantNotes.value = getLessonNoteFromState(lesson, "participant") || localStorage.getItem(getLessonStorageKey(lesson, "participantNotes")) || "";
  if (instructorNotes) instructorNotes.value = getLessonNoteFromState(lesson, "instructor") || localStorage.getItem(getLessonStorageKey(lesson, "instructorNotes")) || "";
}

async function loadLessonScript(lesson) {
  if (!authToken || !lesson?.id || !isInstructorLike()) {
    renderLessonScript(lesson);
    return;
  }
  try {
    const steps = await apiRequest(`/lessons/${lesson.id}/script`);
    lessonScriptStepsById.set(lesson.id, steps);
  } catch {
    lessonScriptStepsById.set(lesson.id, []);
  }
  renderLessonScript(lesson);
  renderClassModeBar(lesson);
}

function scriptStepTypeLabel(type) {
  return {
    explain: "Explicar",
    demo: "Demostrar",
    question: "Preguntar",
    exercise: "Ejercicio",
    review: "Revisar"
  }[type] || "Paso";
}

function renderLessonScript(lesson = flattenLessons()[currentLessonIndex]) {
  const list = document.querySelector("#lessonScriptList");
  if (!list) return;
  const steps = lesson?.id ? (lessonScriptStepsById.get(lesson.id) || []) : [];
  currentScriptStepIndex = Math.max(0, Math.min(currentScriptStepIndex, Math.max(steps.length - 1, 0)));
  if (!steps.length) {
    list.innerHTML = `<p class="empty-state">Agrega una secuencia breve para guiar explicación, demo y preguntas durante la sesión.</p>`;
    return;
  }
  list.innerHTML = steps.map((step, index) => `
    <article class="script-step-item" draggable="true" data-script-id="${step.id}">
      <span>${String(index + 1).padStart(2, "0")}</span>
      <div>
        <strong>${escapeHtml(step.title)}</strong>
        <small>${scriptStepTypeLabel(step.stepType)} · ${step.durationMin || 3} min</small>
        ${step.body ? `<p>${escapeHtml(step.body)}</p>` : ""}
      </div>
      <div class="script-step-actions">
        <button class="text-button" type="button" data-script-edit="${step.id}">Editar</button>
        <button class="text-button" type="button" data-script-delete="${step.id}">Quitar</button>
      </div>
    </article>
  `).join("");
  list.querySelectorAll("[data-script-edit]").forEach((button) => {
    button.addEventListener("click", () => editScriptStep(button.dataset.scriptEdit));
  });
  list.querySelectorAll("[data-script-delete]").forEach((button) => {
    button.addEventListener("click", () => deleteScriptStep(button.dataset.scriptDelete).catch(showApiWarning));
  });
  enableScriptDragAndDrop(list, lesson);
}

function getSuggestedClassResource(lesson) {
  const blocks = lesson?.blocks || [];
  return blocks.find((block) => block.assetUrl) || null;
}

function renderClassModeBar(lesson = flattenLessons()[currentLessonIndex]) {
  const title = document.querySelector("#classModeStepTitle");
  const meta = document.querySelector("#classModeStepMeta");
  const resourceLink = document.querySelector("#classModeResourceLink");
  if (!title || !meta || !resourceLink) return;
  const steps = lesson?.id ? (lessonScriptStepsById.get(lesson.id) || []) : [];
  const step = steps[currentScriptStepIndex];
  title.textContent = step?.title || "Guion listo para impartir";
  meta.textContent = step
    ? `${scriptStepTypeLabel(step.stepType)} · ${step.durationMin || 3} min${step.body ? ` · ${step.body}` : ""}`
    : "Crea pasos para acompañar la explicación, demo y preguntas del grupo.";
  const resource = getSuggestedClassResource(lesson);
  if (resource?.assetUrl) {
    resourceLink.textContent = resource.title || "Abrir recurso";
    resourceLink.href = resource.assetUrl;
    resourceLink.classList.remove("is-disabled");
  } else {
    resourceLink.textContent = "Sin recurso";
    resourceLink.href = "#";
    resourceLink.classList.add("is-disabled");
  }
}

function moveClassStep(delta) {
  const lesson = flattenLessons()[currentLessonIndex];
  const steps = lesson?.id ? (lessonScriptStepsById.get(lesson.id) || []) : [];
  if (!steps.length) return;
  currentScriptStepIndex = Math.max(0, Math.min(currentScriptStepIndex + delta, steps.length - 1));
  renderClassModeBar(lesson);
}

async function publishClassStep() {
  const lesson = flattenLessons()[currentLessonIndex];
  const steps = lesson?.id ? (lessonScriptStepsById.get(lesson.id) || []) : [];
  const step = steps[currentScriptStepIndex];
  await publishCurrentLesson();
  updatePresenterStatus(step ? `Publicado: ${step.title}` : "Lección publicada en pantalla.");
  showToast(step ? "Paso publicado en pantalla de audiencia." : "Lección publicada en pantalla de audiencia.");
}

function resetScriptForm() {
  const form = document.querySelector("#scriptInlineForm");
  if (!form) return;
  form.reset();
  form.elements.id.value = "";
  form.elements.durationMin.value = "3";
  form.elements.stepType.value = "explain";
}

function editScriptStep(id) {
  const lesson = flattenLessons()[currentLessonIndex];
  const step = (lessonScriptStepsById.get(lesson?.id) || []).find((item) => item.id === id);
  const form = document.querySelector("#scriptInlineForm");
  if (!step || !form) return;
  form.elements.id.value = step.id;
  form.elements.stepType.value = step.stepType || "explain";
  form.elements.title.value = step.title || "";
  form.elements.durationMin.value = step.durationMin || 3;
  form.elements.body.value = step.body || "";
  form.elements.title.focus();
}

async function saveScriptStep(event) {
  event.preventDefault();
  const lesson = flattenLessons()[currentLessonIndex];
  if (!lesson?.id) throw new Error("Selecciona una lección para agregar guion.");
  const form = event.currentTarget;
  const id = form.elements.id.value;
  const payload = {
    title: form.elements.title.value.trim(),
    body: form.elements.body.value.trim() || undefined,
    stepType: form.elements.stepType.value,
    durationMin: Number(form.elements.durationMin.value || 3)
  };
  if (!payload.title) throw new Error("Escribe un título para el paso.");
  const step = await apiRequest(id ? `/script-steps/${id}` : `/lessons/${lesson.id}/script`, {
    method: id ? "PATCH" : "POST",
    body: JSON.stringify(payload)
  });
  const current = lessonScriptStepsById.get(lesson.id) || [];
  lessonScriptStepsById.set(
    lesson.id,
    id ? current.map((item) => item.id === id ? step : item) : [...current, step]
  );
  resetScriptForm();
  renderLessonScript(lesson);
  renderClassModeBar(lesson);
  showToast(id ? "Paso actualizado." : "Paso agregado al guion.");
}

function enableScriptDragAndDrop(list, lesson) {
  let draggedId = null;
  list.querySelectorAll(".script-step-item").forEach((item) => {
    item.addEventListener("dragstart", () => {
      draggedId = item.dataset.scriptId;
      item.classList.add("is-dragging");
    });
    item.addEventListener("dragend", () => {
      item.classList.remove("is-dragging");
      draggedId = null;
    });
    item.addEventListener("dragover", (event) => {
      event.preventDefault();
      const dragging = list.querySelector(".is-dragging");
      if (!dragging || dragging === item) return;
      const rect = item.getBoundingClientRect();
      const after = event.clientY > rect.top + rect.height / 2;
      list.insertBefore(dragging, after ? item.nextSibling : item);
    });
    item.addEventListener("drop", () => {
      if (!draggedId) return;
      persistScriptOrder(lesson).catch(showApiWarning);
    });
  });
}

async function persistScriptOrder(lesson) {
  if (!lesson?.id) return;
  const orderedIds = Array.from(document.querySelectorAll("#lessonScriptList .script-step-item"))
    .map((item) => item.dataset.scriptId)
    .filter(Boolean);
  if (!orderedIds.length) return;
  const steps = await apiRequest(`/lessons/${lesson.id}/script/reorder`, {
    method: "PATCH",
    body: JSON.stringify({ orderedIds })
  });
  lessonScriptStepsById.set(lesson.id, steps);
  renderLessonScript(lesson);
  renderClassModeBar(lesson);
}

async function addScriptStep() {
  const form = document.querySelector("#scriptInlineForm");
  if (!form) return;
  form.elements.id.value = "";
  form.elements.stepType.value = "demo";
  form.elements.title.value = "Demostrar el módulo en vivo";
  form.elements.durationMin.value = "3";
  form.elements.body.value = "Mostrar pantalla clave y explicar qué debe observar el participante.";
  form.elements.title.focus();
}

async function deleteScriptStep(id) {
  if (!id) return;
  const confirmed = await confirmAction({
    title: "Quitar paso del guion",
    message: "El paso dejará de aparecer en el modo clase de esta lección. Los demás recursos y notas se mantienen.",
    tone: "warning",
    confirmLabel: "Quitar paso"
  });
  if (!confirmed) return;
  const lesson = flattenLessons()[currentLessonIndex];
  await apiRequest(`/script-steps/${id}`, { method: "DELETE" });
  const current = lessonScriptStepsById.get(lesson.id) || [];
  lessonScriptStepsById.set(lesson.id, current.filter((step) => step.id !== id));
  renderLessonScript(lesson);
  renderClassModeBar(lesson);
}

function renderPlayerProgress(lessons = flattenLessons()) {
  const total = Math.max(lessons.length, 1);
  const current = Math.min(currentLessonIndex + 1, total);
  const completed = lessons.filter(isLessonCompleted).length;
  const percent = Math.round((completed / total) * 100);
  const label = document.querySelector("#playerProgressLabel");
  const fill = document.querySelector("#playerProgressFill");
  const percentLabel = document.querySelector("#playerProgressPercent");
  if (label) label.textContent = `Lección ${current} de ${total} · ${completed} completadas`;
  if (fill) fill.style.width = `${percent}%`;
  if (percentLabel) percentLabel.textContent = `${percent}%`;
}

function getCurrentPresentationPayload() {
  const lessons = flattenLessons();
  const lesson = lessons[currentLessonIndex];
  if (!lesson) return null;
  const blocks = lesson.blocks || [];
  const primaryBlock = blocks[0];
  const lessonIndex = currentLessonIndex + 1;
  const lessonTotal = Math.max(lessons.length, 1);
  return {
    courseTitle: course.title,
    moduleTitle: lesson.module,
    lessonTitle: lesson.title,
    lessonSummary: lesson.note || "Contenido de la sesión presencial.",
    primaryBlockTitle: primaryBlock?.title || "Contenido clave",
    primaryBlockBody: primaryBlock?.body || lesson.formula || "Contenido listo para presentar.",
    lessonIndex,
    lessonTotal,
    progressPercent: Math.round((lessonIndex / lessonTotal) * 100),
    blocks: blocks.slice(1).map((block) => ({
      title: block.title || "Contenido",
      body: block.body || ""
    }))
  };
}

function updatePresenterStatus(message) {
  const status = document.querySelector("#presenterStatus");
  if (status) status.textContent = message;
}

async function publishCurrentLesson() {
  const payload = getCurrentPresentationPayload();
  if (!payload) return;
  await apiRequest("/presentation/state", {
    method: "PUT",
    body: JSON.stringify(payload)
  });
  updatePresenterStatus(`Publicado ${new Date().toLocaleTimeString()}`);
  setText("#livePresenterStatus", `Publicado ${new Date().toLocaleTimeString()}`);
  await persistLiveProgress();
  renderLiveAudienceState().catch(() => undefined);
  renderLiveEventLog();
}

function goToRelativeLesson(offset) {
  selectLesson(currentLessonIndex + offset);
}

function downloadTextFile(filename, content, type = "text/plain;charset=utf-8") {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

function downloadLessonResource(kind) {
  const lesson = flattenLessons()[currentLessonIndex];
  if (!lesson) return;
  const slug = slugify(lesson.title || "leccion");
  if (kind === "formula") {
    downloadTextFile(`formulas-${slug}.txt`, `${lesson.title}\n\n${lesson.formula || ""}\n\nNota:\n${lesson.note || ""}`);
    return;
  }
  if (kind === "exercise") {
    downloadTextFile(
      `ejercicio-${slug}.csv`,
      "Concepto,Valor,Comentario\nDato fuente,,Registrar origen del dato\nTransformación,,Documentar regla aplicada\nResultado,,Validar contra criterio operativo\n",
      "text/csv;charset=utf-8"
    );
    return;
  }
  downloadTextFile(
    `guia-${slug}.txt`,
    `Guía de revisión - ${lesson.title}\n\n1. Identifica el dato fuente.\n2. Explica la transformación aplicada.\n3. Valida el resultado final.\n4. Anota dudas para el instructor.\n5. Responde la comprobación rápida.\n`
  );
}

document.querySelector("#publishAudienceBtn")?.addEventListener("click", () => {
  publishCurrentLesson().catch(showApiWarning);
});

document.querySelector("#previousLessonBtn")?.addEventListener("click", () => {
  goToRelativeLesson(-1);
});

document.querySelector("#nextLessonBtn")?.addEventListener("click", () => {
  goToRelativeLesson(1);
});

document.querySelector("#completeLessonBtn")?.addEventListener("click", () => {
  completeCurrentLesson().catch(showApiWarning);
});

document.querySelector("#jumpNextLessonBtn")?.addEventListener("click", () => {
  goToRelativeLesson(1);
});

document.querySelector("#resourceUploadForm")?.addEventListener("submit", (event) => {
  uploadLearningResource(event).catch(showApiWarning);
});

document.querySelectorAll("[data-resource-scope-filter]").forEach((button) => {
  button.addEventListener("click", () => {
    resourceScopeFilter = button.dataset.resourceScopeFilter || "all";
    renderLearningResources();
  });
});

document.querySelector("#scriptInlineForm")?.addEventListener("submit", (event) => {
  saveScriptStep(event).catch(showApiWarning);
});

document.querySelector("#cancelScriptEditBtn")?.addEventListener("click", resetScriptForm);

document.querySelector("#addScriptStepBtn")?.addEventListener("click", () => {
  addScriptStep().catch(showApiWarning);
});

document.querySelector("#previousScriptStepBtn")?.addEventListener("click", () => {
  moveClassStep(-1);
});

document.querySelector("#nextScriptStepBtn")?.addEventListener("click", () => {
  moveClassStep(1);
});

document.querySelector("#publishClassStepBtn")?.addEventListener("click", () => {
  publishClassStep().catch(showApiWarning);
});

document.querySelectorAll("[data-resource-download]").forEach((button) => {
  button.addEventListener("click", () => downloadLessonResource(button.dataset.resourceDownload));
});

document.querySelector("#participantLessonNotes")?.addEventListener("input", (event) => {
  const lesson = flattenLessons()[currentLessonIndex];
  if (lesson) {
    localStorage.setItem(getLessonStorageKey(lesson, "participantNotes"), event.target.value);
    scheduleLessonNoteSave(lesson, "participant", event.target.value);
  }
});

document.querySelector("#instructorLessonNotes")?.addEventListener("input", (event) => {
  const lesson = flattenLessons()[currentLessonIndex];
  if (lesson) {
    localStorage.setItem(getLessonStorageKey(lesson, "instructorNotes"), event.target.value);
    scheduleLessonNoteSave(lesson, "instructor", event.target.value);
  }
});

document.querySelector("#livePublishBtn")?.addEventListener("click", () => {
  publishCurrentLesson()
    .then(() => showToast("Audiencia sincronizada."))
    .catch(showApiWarning);
});

document.querySelector("#liveOpenAudienceBtn")?.addEventListener("click", () => {
  window.open("audience.html", "_blank", "noopener,noreferrer");
});

document.querySelector("#liveStartSessionBtn")?.addEventListener("click", () => {
  startLiveSession().catch(showApiWarning);
});

document.querySelector("#liveCloseSessionBtn")?.addEventListener("click", async () => {
  const confirmed = await confirmAction({
    title: "Cerrar sesión en vivo",
    message: "Se conservarán la bitácora, asistencia, avance y evidencias de la sesión para consulta posterior.",
    tone: "warning",
    confirmLabel: "Cerrar sesión"
  });
  if (!confirmed) return;
  closeLiveSession().catch(showApiWarning);
});

document.querySelector("#livePreviousLessonBtn")?.addEventListener("click", () => {
  goToRelativeLesson(-1);
  renderLiveSessionPanel().catch(() => undefined);
});

document.querySelector("#liveNextLessonBtn")?.addEventListener("click", () => {
  goToRelativeLesson(1);
  renderLiveSessionPanel().catch(() => undefined);
});

document.querySelector("#liveRefreshAudienceBtn")?.addEventListener("click", () => {
  renderLiveSessionPanel().catch(showApiWarning);
});

document.querySelector("#liveRefreshAttemptsBtn")?.addEventListener("click", () => {
  renderLiveSessionPanel().catch(showApiWarning);
});

document.querySelector("#liveRefreshHistoryBtn")?.addEventListener("click", () => {
  selectedLiveSessionReport = null;
  renderLiveSessionPanel().catch(showApiWarning);
});

document.querySelector("#liveStartAssessmentBtn")?.addEventListener("click", () => {
  startAssessment().catch(showApiWarning);
});

async function saveLessonProgress(lesson, status = "in_progress", progressPercent = 25, timeSpentSeconds = 30) {
  if (!authToken || !course.id || !activeEnrollment || !lesson.id) return;
  await apiRequest("/progress/update", {
    method: "POST",
    body: JSON.stringify({
      courseId: course.id,
      lessonId: lesson.id,
      progressPercent,
      timeSpentSeconds,
      status
    })
  });
  await loadCourseProgress();
  renderLearningHome();
  document.querySelectorAll(".lesson-button").forEach((button) => {
    const lessonAtButton = flattenLessons()[Number(button.dataset.lesson)];
    button.classList.toggle("is-complete", isLessonCompleted(lessonAtButton));
    const marker = button.querySelector("strong");
    if (marker && isLessonCompleted(lessonAtButton)) marker.textContent = "✓";
  });
  renderLessonCompletionState(lesson);
}

async function markLessonInProgress(lesson) {
  if (!lesson?.id || isLessonCompleted(lesson)) return;
  await saveLessonProgress(lesson, "in_progress", Math.max(Number(lessonProgressById.get(lesson.id)?.progressPercent || 0), 25), 15);
}

async function completeCurrentLesson() {
  const lesson = flattenLessons()[currentLessonIndex];
  if (!lesson) return;
  await saveLessonProgress(lesson, "completed", 100, 60);
  showToast("Lección marcada como completada.");
  renderLessonNextStep(flattenLessons(), lesson);
}

let productDialogResolver = null;

function openProductDialog({
  title = "Confirmar acción",
  message = "Esta acción quedará registrada.",
  eyebrow = "Training Hub",
  tone = "info",
  confirmLabel = "Confirmar",
  cancelLabel = "Cancelar",
  showCancel = true,
  confirmVariant = ""
} = {}) {
  const dialog = document.querySelector("#productDialog");
  if (!dialog) {
    if (!showCancel) showToast(message);
    return Promise.resolve(false);
  }

  const titleNode = dialog.querySelector("#productDialogTitle");
  const messageNode = dialog.querySelector("#productDialogMessage");
  const eyebrowNode = dialog.querySelector("#productDialogEyebrow");
  const markNode = dialog.querySelector("#productDialogMark");
  const confirmButton = dialog.querySelector("#productDialogConfirm");
  const cancelButton = dialog.querySelector("#productDialogCancel");

  titleNode.textContent = title;
  messageNode.textContent = message;
  eyebrowNode.textContent = eyebrow;
  markNode.textContent = tone === "danger" ? "!" : tone === "warning" ? "!" : "i";
  dialog.dataset.tone = tone;
  confirmButton.textContent = confirmLabel;
  cancelButton.textContent = cancelLabel;
  cancelButton.hidden = !showCancel;
  confirmButton.classList.toggle("is-danger", confirmVariant === "danger");
  confirmButton.classList.toggle("is-muted", confirmVariant === "muted");

  dialog.classList.add("is-visible");
  dialog.setAttribute("aria-hidden", "false");
  confirmButton.focus();

  return new Promise((resolve) => {
    productDialogResolver = resolve;
  });
}

function closeProductDialog(result = false) {
  const dialog = document.querySelector("#productDialog");
  if (!dialog) return;
  dialog.classList.remove("is-visible");
  dialog.setAttribute("aria-hidden", "true");
  dialog.removeAttribute("data-tone");
  if (productDialogResolver) {
    productDialogResolver(result);
    productDialogResolver = null;
  }
}

function confirmAction(options) {
  return openProductDialog(options);
}

function showProductMessage(options) {
  return openProductDialog({
    confirmLabel: "Entendido",
    showCancel: false,
    confirmVariant: "muted",
    ...options
  });
}

document.querySelector("#productDialogConfirm")?.addEventListener("click", () => closeProductDialog(true));
document.querySelector("#productDialogCancel")?.addEventListener("click", () => closeProductDialog(false));
document.querySelector("#productDialog")?.addEventListener("click", (event) => {
  if (event.target === event.currentTarget) closeProductDialog(false);
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && document.querySelector("#productDialog")?.classList.contains("is-visible")) {
    closeProductDialog(false);
  }
});

function showApiWarning(error) {
  console.warn(error);
  const message = String(error?.message || "");
  if (message.includes("Attempts limit reached")) {
    showProductMessage({
      title: "Intentos agotados",
      message: "Solicita al instructor una revalidación. Puede otorgar un intento extra, reabrir o anular un intento desde Gestión de intentos.",
      tone: "warning"
    });
    return;
  }
  showProductMessage({
    title: "No se pudo completar la acción",
    message: message ? `Detalle técnico: ${message}` : "El backend no devolvió un detalle del error. Intenta nuevamente o revisa la sesión.",
    tone: "danger"
  });
}

function showToast(message) {
  const toast = document.querySelector("#appToast");
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add("is-visible");
  window.clearTimeout(showToast.timeoutId);
  showToast.timeoutId = window.setTimeout(() => {
    toast.classList.remove("is-visible");
  }, 2600);
}

async function bootstrapApi(session) {
  authToken = session.accessToken;
  currentUser = session.user;
  renderSession();
  applyModuleAccess();

  availableCourses = await apiRequest("/courses");
  if (availableCourses.length > 0) {
    apiBackedCourse = true;
    course = mapApiCourse(availableCourses[0]);
    renderCourseCatalog();
  }

  await loadCourseProgress();
  await loadLearningResources();
  renderCourseWorkspace();
  await loadAssessmentData();
  await loadAnalyticsAndCertificates();
  await loadUsers();
  await loadParticipants();
}

async function login(email, password) {
  if (loginMessage) loginMessage.textContent = "";
  document.querySelector(".user-menu")?.removeAttribute("open");
  const session = await apiRequest("/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password })
  });
  persistSession(session);
  await bootstrapApi(session);
  showView(firstAccessibleView());
  showToast(`Bienvenido, ${session.user.name}.`);
}

async function loadAnalyticsAndCertificates() {
  if (!authToken || !course.id) return;
  const [analytics, issuedCertificates] = await Promise.all([
    canAccessModule("analytics") ? apiRequest(`/analytics/courses/${course.id}`) : Promise.resolve(null),
    canAccessModule("certificates") ? apiRequest("/certificates/me") : Promise.resolve([])
  ]);
  analyticsData = analytics;
  certificates = issuedCertificates;
  renderAnalytics();
  renderCertificates();
}

async function loadAssessmentData() {
  if (!authToken) return;
  questions = canAccessModule("bank") ? await apiRequest(course.id ? `/questions?courseId=${course.id}` : "/questions") : [];
  assessments = await apiRequest("/assessments");
  activeAssessment =
    assessments.find((assessment) => assessment.courseId === course.id && assessment.status === "published") ||
    assessments.find((assessment) => assessment.courseId === course.id) ||
    assessments.find((assessment) => assessment.status === "published" && assessment.title.includes("Módulo Ofertas")) ||
    assessments.find((assessment) => assessment.title.includes("Módulo Ofertas")) ||
    assessments[0] ||
    null;
  await renderAssessmentBank();
  renderLearningHome();
}

async function renderAssessmentBank() {
  const body = document.querySelector("#questionTableBody");
  if (!body) return;

  body.innerHTML = questions.map((question) => `
    <tr>
      <td>${formatQuestionPrompt(question.prompt)}</td>
      <td>${question.bank?.topic || question.bank?.category || "General"}</td>
      <td>${translateQuestionType(question.type)}</td>
      <td>${translateDifficulty(question.difficulty)}</td>
      <td>${question.usageCount || 0}</td>
      <td><button class="mini-button" data-question-edit="${question.id}">Editar</button></td>
    </tr>
  `).join("");

  body.querySelectorAll("[data-question-edit]").forEach((button) => {
    button.addEventListener("click", () => openQuestionModal(button.dataset.questionEdit));
  });

  if (activeAssessment) {
    document.querySelector("#assessmentTitle").textContent = activeAssessment.title;
    document.querySelector("#assessmentDescription").textContent = activeAssessment.description || "Evaluación del curso";
    document.querySelector("#assessmentMeta").innerHTML = `
      <span>${activeAssessment.timeLimitMinutes} min</span>
      <span>${activeAssessment.attemptsLimit} intentos</span>
      <span>${Number(activeAssessment.passingScore)}% mínimo</span>
      <span>${activeAssessment.questions.length} preguntas</span>
      <span>${translateSecurityLevel(activeAssessment.securityLevel)}</span>
      <span>${translateAssessmentStatus(activeAssessment.status)}</span>
    `;
    const canStart = activeAssessment.status === "published";
    document.querySelector("#startAssessmentBtn").disabled = !canStart;
    document.querySelector("#startPlayerAssessmentBtn").disabled = !canStart;
  }

  await renderAttemptHistory();
  await renderAttemptOperations();
  renderLiveSessionPanel().catch(() => undefined);
}

async function renderAttemptOperations() {
  const body = document.querySelector("#attemptOpsTableBody");
  const panel = document.querySelector(".attempt-operations");
  if (!body || !panel) return;
  const canManage = Boolean(activeAssessment && ["admin", "instructor"].includes(currentUser?.role) && canAccessModule("bank"));
  panel.hidden = !canManage;
  if (!canManage) {
    renderLiveSessionPanel().catch(() => undefined);
    return;
  }
  try {
    assessmentAttempts = await apiRequest(`/assessments/${activeAssessment.id}/attempts`);
  } catch (error) {
    body.innerHTML = `<tr><td colspan="6">No se pudieron cargar los intentos.</td></tr>`;
    renderLiveSessionPanel().catch(() => undefined);
    return;
  }
  if (!assessmentAttempts.length) {
    body.innerHTML = `<tr><td colspan="6">Aún no hay intentos registrados para esta evaluación.</td></tr>`;
    renderLiveSessionPanel().catch(() => undefined);
    return;
  }
  body.innerHTML = assessmentAttempts.map((attempt) => `
    <tr class="${attempt.voidedAt ? "is-muted" : ""}">
      <td>
        <strong>${attempt.user?.name || "Participante"}</strong>
        <span>${attempt.user?.email || ""}</span>
      </td>
      <td>${translateAttemptStatus(attempt.status)}${attempt.voidedAt ? " · Anulado" : ""}</td>
      <td>${new Date(attempt.startedAt).toLocaleString()}</td>
      <td>${attempt.score == null ? "Sin resultado" : `${Number(attempt.score).toFixed(2)}%`}</td>
      <td>${attempt.suspiciousEventCount || 0}</td>
      <td>
        <div class="row-actions">
          <button class="mini-button" data-attempt-reopen="${attempt.id}" ${attempt.voidedAt ? "disabled" : ""}>Reabrir</button>
          <button class="mini-button" data-attempt-grant="${attempt.userId}">Intento extra</button>
          <button class="mini-button danger" data-attempt-void="${attempt.id}" ${attempt.voidedAt ? "disabled" : ""}>Anular</button>
        </div>
      </td>
    </tr>
  `).join("");
  bindAttemptActionButtons(body);
  renderLiveSessionPanel().catch(() => undefined);
}

function bindAttemptActionButtons(root = document) {
  root.querySelectorAll("[data-attempt-reopen]").forEach((button) => {
    button.addEventListener("click", () => reopenAttempt(button.dataset.attemptReopen));
  });
  root.querySelectorAll("[data-attempt-void]").forEach((button) => {
    button.addEventListener("click", () => voidAttempt(button.dataset.attemptVoid));
  });
  root.querySelectorAll("[data-attempt-grant]").forEach((button) => {
    button.addEventListener("click", () => grantExtraAttempt(button.dataset.attemptGrant));
  });
}

function openExceptionModal({ mode, title, note, showExtension = false, showAttempts = false }) {
  if (!exceptionModal || !exceptionForm) return Promise.resolve(null);
  document.querySelector("#exceptionModalTitle").textContent = title || "Registrar excepción";
  document.querySelector("#exceptionModalNote").textContent = note || "Esta acción quedará registrada en auditoría.";
  exceptionForm.reset();
  exceptionForm.elements.mode.value = mode || "";
  exceptionForm.elements.extensionMinutes.value = "30";
  exceptionForm.elements.attemptsGranted.value = "1";
  exceptionForm.querySelector('[data-exception-field="extensionMinutes"]').hidden = !showExtension;
  exceptionForm.querySelector('[data-exception-field="attemptsGranted"]').hidden = !showAttempts;
  exceptionModal.classList.add("is-visible");
  exceptionModal.setAttribute("aria-hidden", "false");
  exceptionForm.elements.reason.focus();
  return new Promise((resolve) => {
    pendingExceptionResolver = resolve;
  });
}

function closeExceptionModal(result = null) {
  if (!exceptionModal || !exceptionForm) return;
  exceptionModal.classList.remove("is-visible");
  exceptionModal.setAttribute("aria-hidden", "true");
  const resolver = pendingExceptionResolver;
  pendingExceptionResolver = null;
  if (resolver) resolver(result);
}

function buildExceptionPayload() {
  const reason = exceptionForm.elements.reason.value.trim();
  if (reason.length < 5) {
    showApiWarning(new Error("El motivo debe tener al menos 5 caracteres."));
    return null;
  }
  return {
    reason,
    extensionMinutes: Number(exceptionForm.elements.extensionMinutes.value || 30),
    attemptsGranted: Number(exceptionForm.elements.attemptsGranted.value || 1)
  };
}

document.querySelector("#closeExceptionModal")?.addEventListener("click", () => closeExceptionModal());
document.querySelector("#cancelExceptionBtn")?.addEventListener("click", () => closeExceptionModal());
exceptionModal?.addEventListener("click", (event) => {
  if (event.target === exceptionModal) closeExceptionModal();
});
exceptionForm?.addEventListener("submit", (event) => {
  event.preventDefault();
  const payload = buildExceptionPayload();
  if (!payload) return;
  closeExceptionModal(payload);
});

async function reopenAttempt(attemptId) {
  const exception = await openExceptionModal({
    mode: "reopen",
    title: "Reabrir intento",
    note: "Úsalo para casos presenciales justificados, por ejemplo una emergencia operativa durante la evaluación.",
    showExtension: true
  });
  if (!exception) return;
  await apiRequest(`/assessments/attempts/${attemptId}/reopen`, {
    method: "POST",
    body: JSON.stringify({ reason: exception.reason, extensionMinutes: exception.extensionMinutes })
  });
  showToast("Intento reabierto. El participante puede continuar con el tiempo adicional registrado.");
  await renderAttemptOperations();
  await renderLiveSessionPanel();
}

async function voidAttempt(attemptId) {
  const exception = await openExceptionModal({
    mode: "void",
    title: "Anular intento",
    note: "El intento dejará de contar contra el límite, pero quedará registrado para auditoría."
  });
  if (!exception) return;
  await apiRequest(`/assessments/attempts/${attemptId}/void`, {
    method: "POST",
    body: JSON.stringify({ reason: exception.reason })
  });
  showToast("Intento anulado. Ya no cuenta contra el límite del participante.");
  await renderAttemptOperations();
  await renderLiveSessionPanel();
}

async function grantExtraAttempt(userId) {
  if (!activeAssessment) return;
  const exception = await openExceptionModal({
    mode: "grant",
    title: "Otorgar intento extra",
    note: "Registra por qué este participante necesita una oportunidad adicional.",
    showAttempts: true
  });
  if (!exception) return;
  await apiRequest(`/assessments/${activeAssessment.id}/grants`, {
    method: "POST",
    body: JSON.stringify({ userId, attemptsGranted: exception.attemptsGranted, reason: exception.reason })
  });
  showToast("Intento extra otorgado. El participante ya puede iniciar nuevamente.");
  await renderAttemptOperations();
  await renderLiveSessionPanel();
}

function renderAnalytics() {
  if (!analyticsData) return;
  document.querySelector("#analyticsPassRate").textContent = `${Math.round(analyticsData.passRate || 0)}%`;
  document.querySelector("#analyticsAttempts").textContent = `${analyticsData.totalAttempts || 0} intentos enviados`;
  document.querySelector("#analyticsFailedTopic").textContent = analyticsData.mostFailedQuestion?.topic || "-";
  document.querySelector("#analyticsFailedQuestion").textContent = analyticsData.mostFailedQuestion?.prompt
    ? formatQuestionPrompt(analyticsData.mostFailedQuestion.prompt)
    : "Sin datos";
  document.querySelector("#analyticsTime").textContent = `${analyticsData.timeSpentMinutes || 0} min`;
  document.querySelector("#analyticsCompletion").textContent = `${Math.round(analyticsData.completionRate || 0)}%`;
  document.querySelector("#analyticsEnrollment").textContent = `${analyticsData.enrollmentCount || 0} participantes`;

  const riskContainer = document.querySelector("#analyticsRiskAreas");
  if (!riskContainer) return;
  const areas = analyticsData.riskAreas || [];
  if (!areas.length) {
    riskContainer.innerHTML = "<p>Sin intentos suficientes para detectar riesgos.</p>";
    return;
  }
  riskContainer.innerHTML = areas.map((area) => {
    const rate = Math.round(area.successRate || 0);
    return `
      <div>
        <strong>${area.topic}</strong>
        <span>${rate >= 75 ? "Buen desempeño" : rate >= 50 ? "Requiere seguimiento" : "Requiere refuerzo"}</span>
        <div class="progress-line ${rate < 55 ? "warning" : ""}"><span style="width: ${rate}%"></span></div>
      </div>
    `;
  }).join("");
}

function renderCertificates() {
  const certificate = certificates[0];
  const title = document.querySelector("#certificateCourseTitle");
  const status = document.querySelector("#certificateStatus");
  const verification = document.querySelector("#certificateVerificationId");
  const intro = document.querySelector("#certificateIntro");
  if (!title || !status || !verification || !intro) return;

  if (!certificate) {
    title.textContent = course.title;
    status.textContent = "Aún no hay certificado emitido para esta cuenta.";
    verification.textContent = "Pendiente";
    intro.textContent = "Emisión automática al aprobar la evaluación final.";
    return;
  }

  title.textContent = certificate.course?.title || course.title;
  status.textContent = `Emitido el ${new Date(certificate.issuedAt).toLocaleDateString()} con ${Number(certificate.score || 0).toFixed(2)}%.`;
  verification.textContent = certificate.verificationId;
  intro.textContent = "Certificado generado automáticamente desde el resultado aprobado.";
}

function translateQuestionType(type) {
  return {
    multiple_choice: "Opción múltiple",
    true_false: "Verdadero/Falso",
    numeric: "Numérica"
  }[type] || type;
}

function formatQuestionPrompt(prompt) {
  const text = String(prompt || "")
    .trim()
    .replace(/^¿\s*/, "")
    .replace(/\s*\?$/, "")
    .replace(/\s*\.$/, "")
    .trim();

  return text ? `¿${text}?` : "";
}

function translateAssessmentStatus(status) {
  return {
    draft: "Borrador",
    published: "Publicada",
    inactive: "Inactiva"
  }[status] || "Publicada";
}

function translateAttemptStatus(status) {
  return {
    in_progress: "En curso",
    submitted: "Enviado",
    expired: "Vencido",
    suspicious: "Sospechoso"
  }[status] || status;
}

function translateSecurityLevel(level) {
  return {
    basic: "Básico",
    controlled: "Controlado",
    certification: "Certificación"
  }[level] || "Básico";
}

function openAssessmentEditorModal() {
  const assessment = activeAssessment;
  assessmentEditorForm.reset();
  assessmentEditorForm.elements.id.value = assessment?.id || "";
  assessmentEditorForm.elements.title.value = assessment?.title || "Evaluación final - Módulo Ofertas";
  assessmentEditorForm.elements.description.value = assessment?.description || "";
  assessmentEditorForm.elements.timeLimitMinutes.value = assessment?.timeLimitMinutes || 45;
  assessmentEditorForm.elements.attemptsLimit.value = assessment?.attemptsLimit || 3;
  assessmentEditorForm.elements.passingScore.value = Number(assessment?.passingScore || 80);
  assessmentEditorForm.elements.status.value = assessment?.status || "draft";
  assessmentEditorForm.elements.randomization.checked = assessment?.randomization ?? true;
  assessmentEditorForm.elements.securityLevel.value = assessment?.securityLevel || "basic";
  assessmentEditorForm.elements.suspiciousEventLimit.value = assessment?.suspiciousEventLimit || 3;
  assessmentEditorForm.elements.questionSelectionMode.value = assessment?.questionSelectionMode || "fixed";
  assessmentEditorForm.elements.questionCount.value = assessment?.questionCount || "";
  assessmentEditorForm.elements.topicFilter.value = assessment?.topicFilter || "";
  assessmentEditorForm.elements.difficultyFilter.value = assessment?.difficultyFilter || "";
  renderAssessmentQuestionPicker(assessment?.questions || []);
  assessmentEditorModal.classList.add("is-visible");
  assessmentEditorModal.setAttribute("aria-hidden", "false");
  assessmentEditorForm.elements.title.focus();
}

function closeAssessmentEditorModal() {
  assessmentEditorModal.classList.remove("is-visible");
  assessmentEditorModal.setAttribute("aria-hidden", "true");
}

function renderAssessmentQuestionPicker(selectedItems = []) {
  const selected = new Map(selectedItems.map((item) => [item.question?.id || item.questionId || item.id, Number(item.points || 1)]));
  const picker = document.querySelector("#assessmentQuestionPicker");
  picker.innerHTML = questions.map((question) => `
    <label class="question-picker-item">
      <input type="checkbox" name="assessmentQuestionId" value="${question.id}" ${selected.has(question.id) ? "checked" : ""}>
      <span>
        <strong>${formatQuestionPrompt(question.prompt)}</strong>
        <span>${question.bank?.topic || "General"} · ${translateQuestionType(question.type)} · ${translateDifficulty(question.difficulty)}</span>
      </span>
      <span class="question-points-control">
        <small>Puntos</small>
        <input type="number" name="assessmentQuestionPoints" data-question-points="${question.id}" min="0.01" max="1000" step="0.01" value="${selected.get(question.id) || 1}" ${selected.has(question.id) ? "" : "disabled"}>
      </span>
      <span>${question.usageCount || 0} usos</span>
    </label>
  `).join("");
  picker.querySelectorAll("input").forEach((input) => {
    input.addEventListener("change", () => {
      if (input.name === "assessmentQuestionId") {
        const pointsInput = picker.querySelector(`[data-question-points="${input.value}"]`);
        if (pointsInput) pointsInput.disabled = !input.checked;
      }
      updateSelectedQuestionCount();
    });
  });
  updateSelectedQuestionCount();
}

function updateSelectedQuestionCount() {
  const checked = Array.from(assessmentEditorForm.querySelectorAll('[name="assessmentQuestionId"]:checked'));
  const totalPoints = checked.reduce((sum, input) => {
    const pointsInput = assessmentEditorForm.querySelector(`[data-question-points="${input.value}"]`);
    return sum + Number(pointsInput?.value || 1);
  }, 0);
  document.querySelector("#selectedQuestionCount").textContent = `${checked.length} preguntas · ${totalPoints.toFixed(2)} pts`;
}

function buildAssessmentPayload() {
  const questionItems = Array.from(assessmentEditorForm.querySelectorAll('[name="assessmentQuestionId"]:checked'))
    .map((input) => {
      const pointsInput = assessmentEditorForm.querySelector(`[data-question-points="${input.value}"]`);
      return {
        questionId: input.value,
        points: Number(pointsInput?.value || 1)
      };
    });
  return {
    courseId: course.id,
    title: assessmentEditorForm.elements.title.value.trim(),
    description: assessmentEditorForm.elements.description.value.trim(),
    timeLimitMinutes: Number(assessmentEditorForm.elements.timeLimitMinutes.value),
    attemptsLimit: Number(assessmentEditorForm.elements.attemptsLimit.value),
    passingScore: Number(assessmentEditorForm.elements.passingScore.value),
    randomization: assessmentEditorForm.elements.randomization.checked,
    securityLevel: assessmentEditorForm.elements.securityLevel.value,
    questionSelectionMode: assessmentEditorForm.elements.questionSelectionMode.value,
    questionCount: assessmentEditorForm.elements.questionCount.value ? Number(assessmentEditorForm.elements.questionCount.value) : null,
    topicFilter: assessmentEditorForm.elements.topicFilter.value.trim() || null,
    difficultyFilter: assessmentEditorForm.elements.difficultyFilter.value || null,
    suspiciousEventLimit: Number(assessmentEditorForm.elements.suspiciousEventLimit.value || 3),
    status: assessmentEditorForm.elements.status.value,
    questionIds: questionItems.map((item) => item.questionId),
    questionItems
  };
}

async function saveAssessmentEditor() {
  const id = assessmentEditorForm.elements.id.value;
  const payload = buildAssessmentPayload();
  if (!payload.courseId) throw new Error("No hay curso activo.");
  if (!payload.questionItems.length) throw new Error("Selecciona al menos una pregunta.");
  const saved = await apiRequest(id ? `/assessments/${id}` : "/assessments", {
    method: id ? "PUT" : "POST",
    body: JSON.stringify(payload)
  });
  await loadAssessmentData();
  activeAssessment = assessments.find((assessment) => assessment.id === saved.id) || activeAssessment;
  closeAssessmentEditorModal();
  showToast(id ? "Evaluación actualizada." : "Evaluación creada.");
}

document.querySelector("#editAssessmentBtn")?.addEventListener("click", openAssessmentEditorModal);
document.querySelector("#refreshAttemptOpsBtn")?.addEventListener("click", () => {
  renderAttemptOperations().catch(showApiWarning);
});
document.querySelector("#groupExtensionForm")?.addEventListener("submit", (event) => {
  event.preventDefault();
  if (!activeAssessment) return;
  const form = event.currentTarget;
  const payload = {
    extensionMinutes: Number(form.elements.extensionMinutes.value || 30),
    reason: form.elements.reason.value.trim(),
    includeExpired: form.elements.includeExpired.checked
  };
  if (payload.reason.length < 5) {
    showApiWarning(new Error("Indica un motivo para extender al grupo."));
    return;
  }
  apiRequest(`/assessments/${activeAssessment.id}/group-extension`, {
    method: "POST",
    body: JSON.stringify(payload)
  })
    .then((result) => {
      showToast(`Extensión aplicada a ${result.updated || 0} intento(s) activo(s) o vencido(s).`);
      form.elements.reason.value = "";
      return renderAttemptOperations();
    })
    .catch(showApiWarning);
});
document.querySelector("#closeAssessmentEditorModal")?.addEventListener("click", closeAssessmentEditorModal);
document.querySelector("#cancelAssessmentEditorBtn")?.addEventListener("click", closeAssessmentEditorModal);
assessmentEditorModal?.addEventListener("click", (event) => {
  if (event.target === assessmentEditorModal) closeAssessmentEditorModal();
});
assessmentEditorForm?.addEventListener("submit", (event) => {
  event.preventDefault();
  saveAssessmentEditor().catch(showApiWarning);
});

function openQuestionModal(questionId = "") {
  const question = questions.find((item) => item.id === questionId);
  questionForm.reset();
  questionForm.elements.id.value = question?.id || "";
  questionForm.elements.topic.value = question?.bank?.topic || "Ofertas de venta por unidad";
  questionForm.elements.category.value = question?.bank?.category || "Operación comercial";
  questionForm.elements.type.value = question?.type || "multiple_choice";
  questionForm.elements.difficulty.value = question?.difficulty || "intermediate";
  questionForm.elements.prompt.value = question ? formatQuestionPrompt(question.prompt) : "";
  questionForm.elements.explanation.value = question?.explanation || "";
  document.querySelector("#questionModalTitle").textContent = question ? "Editar pregunta" : "Nueva pregunta";
  renderQuestionOptionEditor(questionForm.elements.type.value, question?.options || []);
  questionModal.classList.add("is-visible");
  questionModal.setAttribute("aria-hidden", "false");
  questionForm.elements.prompt.focus();
}

function closeQuestionModal() {
  questionModal.classList.remove("is-visible");
  questionModal.setAttribute("aria-hidden", "true");
}

function renderQuestionOptionEditor(type, existingOptions = []) {
  const container = document.querySelector("#questionOptions");
  const defaults = {
    multiple_choice: ["", "", "", ""],
    true_false: ["Verdadero", "Falso"],
    numeric: [""]
  }[type];
  const values = existingOptions.length ? existingOptions.map((option) => option.labelText) : defaults;
  const correctIndex = Math.max(0, existingOptions.findIndex((option) => option.isCorrect));
  const inputType = type === "numeric" ? "number" : "text";
  container.innerHTML = `
    <span class="question-options-title">${type === "numeric" ? "Respuesta correcta" : "Opciones y respuesta correcta"}</span>
    ${values.map((value, index) => `
      <label class="question-option-row">
        <input type="radio" name="correctOption" value="${index}" ${index === correctIndex ? "checked" : ""}>
        <input type="${inputType}" name="optionText" value="${value || ""}" ${type === "true_false" ? "readonly" : ""} ${type === "numeric" ? "step=\"0.01\"" : ""} required>
      </label>
    `).join("")}
  `;
}

function buildQuestionPayload() {
  const optionInputs = Array.from(questionForm.querySelectorAll('[name="optionText"]'));
  const selectedCorrect = questionForm.querySelector('[name="correctOption"]:checked');
  const correctIndex = Number(selectedCorrect?.value || 0);
  const options = optionInputs
    .map((input, index) => ({
      labelText: input.value.trim(),
      isCorrect: index === correctIndex
    }))
    .filter((option) => option.labelText);

  return {
    bank: {
      courseId: course.id,
      name: `Banco ${course.title || "del curso"}`,
      category: questionForm.elements.category.value.trim(),
      topic: questionForm.elements.topic.value.trim()
    },
    type: questionForm.elements.type.value,
    prompt: formatQuestionPrompt(questionForm.elements.prompt.value),
    explanation: questionForm.elements.explanation.value.trim(),
    difficulty: questionForm.elements.difficulty.value,
    weight: 1,
    options
  };
}

async function saveQuestion() {
  const id = questionForm.elements.id.value;
  const payload = buildQuestionPayload();
  const path = id ? `/questions/${id}` : "/questions";
  const method = id ? "PUT" : "POST";
  await apiRequest(path, {
    method,
    body: JSON.stringify(payload)
  });
  await loadAssessmentData();
  closeQuestionModal();
  showToast(id ? "Pregunta actualizada." : "Pregunta creada.");
}

document.querySelector("#newQuestionBtn")?.addEventListener("click", () => openQuestionModal());
document.querySelector("#closeQuestionModal")?.addEventListener("click", closeQuestionModal);
document.querySelector("#cancelQuestionBtn")?.addEventListener("click", closeQuestionModal);
questionModal?.addEventListener("click", (event) => {
  if (event.target === questionModal) closeQuestionModal();
});
questionForm?.elements.type.addEventListener("change", () => {
  renderQuestionOptionEditor(questionForm.elements.type.value);
});
questionForm?.addEventListener("submit", (event) => {
  event.preventDefault();
  saveQuestion().catch(showApiWarning);
});

async function renderAttemptHistory() {
  const container = document.querySelector("#attemptHistory");
  if (!container || !authToken) return;
  const results = await apiRequest("/assessments/results");
  if (!results.length) {
    container.innerHTML = "<p>Sin intentos registrados.</p>";
    return;
  }
  container.innerHTML = results.slice(0, 5).map((attempt) => `
    <div class="history-item">
      <strong>${Number(attempt.score || 0).toFixed(2)}% · ${attempt.passed ? "Aprobado" : "No aprobado"}</strong>
      <span>${new Date(attempt.startedAt).toLocaleString()}</span>
    </div>
  `).join("");
}

document.querySelector("#startAssessmentBtn").addEventListener("click", () => {
  startAssessment().catch(showApiWarning);
});

document.querySelector("#startPlayerAssessmentBtn")?.addEventListener("click", () => {
  startAssessment().catch(showApiWarning);
});

document.querySelector("#closeAssessmentModal").addEventListener("click", closeAssessmentModal);
document.querySelector("#cancelAssessmentBtn").addEventListener("click", closeAssessmentModal);
assessmentModal.addEventListener("click", (event) => {
  if (event.target === assessmentModal) closeAssessmentModal();
});

assessmentForm.addEventListener("submit", (event) => {
  event.preventDefault();
  submitAssessment().catch(showApiWarning);
});

async function startAssessment() {
  if (!activeAssessment) throw new Error("No hay evaluación configurada.");
  const payload = await apiRequest("/assessments/start", {
    method: "POST",
    body: JSON.stringify({ assessmentId: activeAssessment.id })
  });
  activeAttempt = payload.attempt;
  activeAssessment = payload.assessment;
  assessmentStartedAt = new Date(activeAttempt.startedAt || Date.now());
  lastAssessmentResult = null;
  assessmentModal.classList.remove("is-reviewing");
  currentAssessmentStep = 0;
  document.querySelector("#assessmentModalTitle").textContent = activeAssessment.title;
  document.querySelector("#assessmentAttemptMeta").textContent = `${activeAssessment.questions.length} preguntas · ${activeAssessment.timeLimitMinutes} minutos · ${Number(activeAssessment.passingScore)}% mínimo · Nivel ${translateSecurityLevel(activeAssessment.securityLevel)}.`;
  document.querySelector("#assessmentPassingScore").textContent = `${Number(activeAssessment.passingScore)}%`;
  document.querySelector("#assessmentForm").hidden = false;
  document.querySelector("#assessmentResult").classList.remove("is-visible");
  renderAssessmentQuestions(activeAssessment.questions);
  startAssessmentTimer();
  updateAssessmentProgress();
  setupAssessmentSecurity();
  document.body.classList.add("assessment-open");
  assessmentModal.classList.add("is-visible");
  assessmentModal.setAttribute("aria-hidden", "false");
}

function closeAssessmentModal() {
  stopAssessmentTimer();
  cleanupAssessmentSecurity();
  document.body.classList.remove("assessment-open");
  assessmentModal.classList.remove("is-reviewing");
  assessmentModal.classList.remove("is-visible");
  assessmentModal.setAttribute("aria-hidden", "true");
}

function renderAssessmentQuestions(items) {
  const lockNavigation = Boolean(activeAssessment?.securityPolicy?.lockNavigation);
  document.querySelector("#assessmentQuestions").innerHTML = items.map((item, index) => {
    const question = item.question;
    const options = question.type === "numeric"
      ? `<input class="numeric-answer" type="number" step="0.01" name="${question.id}" placeholder="Escribe tu respuesta" required>`
      : `<div class="option-list">
          ${question.options.map((option) => `
            <label>
              <input type="radio" name="${question.id}" value="${option.id}" required>
              <span>${option.labelText}</span>
            </label>
          `).join("")}
        </div>`;
    return `
      <article class="assessment-question" data-question-id="${question.id}" data-type="${question.type}" data-step="${index}">
        <div class="assessment-question-head">
          <span>Pregunta ${index + 1}</span>
          <small>${Number(item.points || 1).toFixed(2)} puntos</small>
        </div>
        <strong>${formatQuestionPrompt(question.prompt)}</strong>
        ${options}
        ${lockNavigation && index < items.length - 1 ? `<button type="button" class="secondary-button assessment-next-button" data-assessment-next="${index}">Siguiente pregunta</button>` : ""}
      </article>
    `;
  }).join("");
  document.querySelectorAll("#assessmentQuestions input").forEach((input) => {
    input.addEventListener("input", markAssessmentDraftSaved);
    input.addEventListener("change", markAssessmentDraftSaved);
  });
  document.querySelectorAll("[data-assessment-next]").forEach((button) => {
    button.addEventListener("click", () => goToNextAssessmentQuestion());
  });
  assessmentModal.classList.toggle("is-step-locked", lockNavigation);
  updateAssessmentStepVisibility();
}

function startAssessmentTimer() {
  stopAssessmentTimer();
  updateAssessmentTimer();
  assessmentTimerInterval = window.setInterval(updateAssessmentTimer, 1000);
}

function stopAssessmentTimer() {
  if (!assessmentTimerInterval) return;
  window.clearInterval(assessmentTimerInterval);
  assessmentTimerInterval = null;
}

function updateAssessmentTimer() {
  const timer = document.querySelector("#assessmentTimer");
  if (!timer || !activeAssessment || !assessmentStartedAt) return;
  const limitSeconds = Number(activeAssessment.timeLimitMinutes || 0) * 60;
  const elapsed = Math.floor((Date.now() - assessmentStartedAt.getTime()) / 1000);
  const remaining = Math.max(0, limitSeconds - elapsed);
  const minutes = Math.floor(remaining / 60);
  const seconds = remaining % 60;
  timer.textContent = `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
  timer.classList.toggle("is-warning", remaining <= 300);
  if (remaining <= 0) {
    stopAssessmentTimer();
    document.querySelector("#assessmentAutosaveState").textContent = "Tiempo agotado";
    submitAssessment(true).catch(showApiWarning);
  }
}

function markAssessmentDraftSaved(event) {
  const state = document.querySelector("#assessmentAutosaveState");
  if (state) state.textContent = "Guardado local";
  updateAssessmentProgress();
  const questionElement = event?.target?.closest?.(".assessment-question");
  const questionId = questionElement?.dataset.questionId;
  if (questionId && activeAssessment?.securityPolicy?.autosave) scheduleAssessmentAutosave(questionId);
}

function updateAssessmentStepVisibility() {
  if (!activeAssessment?.securityPolicy?.lockNavigation) return;
  document.querySelectorAll(".assessment-question").forEach((question) => {
    question.classList.toggle("is-current", Number(question.dataset.step) === currentAssessmentStep);
  });
}

function goToNextAssessmentQuestion() {
  const current = document.querySelector(`.assessment-question[data-step="${currentAssessmentStep}"]`);
  const answer = getAssessmentAnswers().find((item) => item.questionId === current?.dataset.questionId);
  if (!answer || !isAnswered(answer)) {
    showToast("Responde esta pregunta antes de avanzar.");
    return;
  }
  scheduleAssessmentAutosave(answer.questionId, true);
  currentAssessmentStep = Math.min(currentAssessmentStep + 1, activeAssessment.questions.length - 1);
  updateAssessmentStepVisibility();
  document.querySelector(`.assessment-question[data-step="${currentAssessmentStep}"]`)?.scrollIntoView({ behavior: "smooth", block: "start" });
}

function scheduleAssessmentAutosave(questionId, immediate = false) {
  if (!activeAttempt?.id) return;
  if (assessmentAutosaveTimers.has(questionId)) window.clearTimeout(assessmentAutosaveTimers.get(questionId));
  const save = () => {
    const answer = getAssessmentAnswers().find((item) => item.questionId === questionId);
    if (!answer || !isAnswered(answer)) return;
    apiRequest("/assessments/answer", {
      method: "POST",
      body: JSON.stringify({ attemptId: activeAttempt.id, ...answer })
    })
      .then(() => {
        const state = document.querySelector("#assessmentAutosaveState");
        if (state) state.textContent = "Guardado automático";
      })
      .catch(() => {
        const state = document.querySelector("#assessmentAutosaveState");
        if (state) state.textContent = "Pendiente de guardar";
      });
  };
  if (immediate) {
    save();
    return;
  }
  assessmentAutosaveTimers.set(questionId, window.setTimeout(save, 450));
}

function setupAssessmentSecurity() {
  cleanupAssessmentSecurity();
  const policy = activeAssessment?.securityPolicy || {};
  assessmentModal.classList.toggle("blocks-selection", Boolean(policy.blockTextSelection));
  if (policy.requireFullscreen) {
    assessmentModal.requestFullscreen?.().catch(() => {
      recordAssessmentEvent("fullscreen_denied");
      showToast("Esta evaluación requiere pantalla completa.");
    });
  }
  const bind = (target, type, handler, options) => {
    target.addEventListener(type, handler, options);
    assessmentEventCleanup.push(() => target.removeEventListener(type, handler, options));
  };
  if (policy.trackFocusEvents) {
    bind(document, "visibilitychange", () => {
      if (document.hidden) recordAssessmentEvent("visibility_hidden");
    });
    bind(window, "blur", () => recordAssessmentEvent("window_blur"));
    bind(document, "fullscreenchange", () => {
      if (!document.fullscreenElement && assessmentModal.classList.contains("is-visible")) {
        recordAssessmentEvent("fullscreen_exit");
        showToast("Se registró salida de pantalla completa.");
      }
    });
    bind(window, "beforeunload", () => {
      recordAssessmentEvent("reload_or_exit", { keepalive: true });
    });
  }
  if (policy.blockCopyPaste) {
    ["copy", "cut", "paste", "contextmenu"].forEach((type) => {
      bind(assessmentModal, type, (event) => {
        event.preventDefault();
        recordAssessmentEvent(type === "contextmenu" ? "context_menu" : type);
        showToast("Acción bloqueada durante la evaluación.");
      });
    });
  }
  if (policy.blockTextSelection) {
    bind(assessmentModal, "selectstart", (event) => event.preventDefault());
  }
}

function cleanupAssessmentSecurity() {
  assessmentAutosaveTimers.forEach((timer) => window.clearTimeout(timer));
  assessmentAutosaveTimers.clear();
  assessmentEventCleanup.forEach((cleanup) => cleanup());
  assessmentEventCleanup = [];
  assessmentModal.classList.remove("blocks-selection", "is-step-locked");
  if (document.fullscreenElement === assessmentModal) document.exitFullscreen?.().catch(() => undefined);
}

function recordAssessmentEvent(type, detail = {}) {
  if (!activeAttempt?.id) return Promise.resolve();
  return apiRequest("/assessments/event", {
    method: "POST",
    body: JSON.stringify({ attemptId: activeAttempt.id, type, detail })
  })
    .then((result) => {
      if (result.status === "suspicious") {
        stopAssessmentTimer();
        showToast("El intento fue marcado como sospechoso por eventos de seguridad.");
        document.querySelector("#assessmentForm").hidden = true;
        assessmentModal.classList.add("is-reviewing");
        document.querySelector("#assessmentAttemptMeta").textContent = "Intento cerrado por eventos de seguridad.";
        const panel = document.querySelector("#assessmentResult");
        panel.innerHTML = `
          <div class="assessment-review-summary is-failed">
            <span>Intento en revisión</span>
            <strong>Seguridad</strong>
            <p>El intento fue marcado como sospechoso por salir del flujo permitido.</p>
          </div>
        `;
        panel.classList.add("is-visible");
      }
      return result;
    })
    .catch(() => undefined);
}

function getAssessmentAnswers() {
  return Array.from(document.querySelectorAll(".assessment-question")).map((element) => {
    const questionId = element.dataset.questionId;
    const type = element.dataset.type;
    if (type === "numeric") {
      const input = element.querySelector("input");
      return { questionId, value: input.value === "" ? null : Number(input.value) };
    }
    const selected = element.querySelector("input:checked");
    return { questionId, selectedOptionId: selected?.value };
  });
}

function isAnswered(answer) {
  return Boolean(answer.selectedOptionId || answer.value === 0 || answer.value);
}

function updateAssessmentProgress() {
  const answers = getAssessmentAnswers();
  const answered = answers.filter(isAnswered).length;
  const total = answers.length;
  const percent = total ? Math.round((answered / total) * 100) : 0;
  document.querySelector("#assessmentProgressText").textContent = `${answered} de ${total}`;
  document.querySelector("#assessmentProgressBar").style.width = `${percent}%`;
  document.querySelector("#assessmentSubmitProgress").textContent = answered === total
    ? "Todas las preguntas tienen respuesta."
    : `Faltan ${total - answered} preguntas por responder.`;
}

async function submitAssessment(expired = false) {
  const answers = getAssessmentAnswers().filter(isAnswered);

  const result = await apiRequest("/assessments/submit", {
    method: "POST",
    body: JSON.stringify({ attemptId: activeAttempt.id, answers })
  });
  lastAssessmentResult = result;
  stopAssessmentTimer();
  renderAssessmentReview(result, expired);
  await renderAttemptHistory();
  await loadAnalyticsAndCertificates();
  if (result.certificate) showToast("Certificado emitido.");
}

function renderAssessmentReview(result, expired = false) {
  const panel = document.querySelector("#assessmentResult");
  const answerMap = new Map((result.answers || []).map((answer) => [answer.questionId, answer]));
  panel.innerHTML = `
    <div class="assessment-review-summary ${result.passed ? "is-passed" : "is-failed"}">
      <span>${expired ? "Tiempo agotado" : "Resultado"}</span>
      <strong>${Number(result.score || 0).toFixed(2)}%</strong>
      <p>${result.passed ? "Aprobaste la evaluación." : "No alcanzaste el puntaje mínimo."}</p>
    </div>
    <div class="assessment-review-list">
      ${activeAssessment.questions.map((item, index) => renderReviewQuestion(item, answerMap.get(item.question.id), index)).join("")}
    </div>
    ${result.certificate ? `<p>Certificado emitido: <strong>${result.certificate.verificationId}</strong></p>` : ""}
  `;
  panel.classList.add("is-visible");
  assessmentModal.classList.add("is-reviewing");
  document.querySelector("#assessmentForm").hidden = true;
  document.querySelector("#assessmentAttemptMeta").textContent = "Revisión del intento enviado.";
}

function renderReviewQuestion(item, answer, index) {
  const question = answer?.question || item.question;
  const isNumeric = question.type === "numeric";
  const selectedValue = answer?.responseJson?.value;
  const selectedOptionId = answer?.selectedOptionId;
  const options = isNumeric
    ? `<div class="review-text-answer">Tu respuesta: <strong>${selectedValue ?? "Sin respuesta"}</strong></div>`
    : `<div class="option-list review-options">
        ${question.options.map((option) => {
          const isSelected = option.id === selectedOptionId;
          const selectedClass = isSelected && answer?.isCorrect ? "is-correct" : isSelected ? "is-selected" : "";
          return `
            <label class="${selectedClass}">
              <input type="radio" disabled ${isSelected ? "checked" : ""}>
              <span>${option.labelText}</span>
              ${isSelected ? "<em>Tu elección</em>" : ""}
            </label>
          `;
        }).join("")}
      </div>`;

  return `
    <article class="assessment-question review-question">
      <div class="assessment-question-head">
        <span>Pregunta ${index + 1}</span>
        <small>${answer?.isCorrect ? "Correcta" : "Incorrecta"}</small>
      </div>
      <strong>${formatQuestionPrompt(question.prompt)}</strong>
      ${options}
      ${question.explanation ? `<p class="review-explanation">${question.explanation}</p>` : ""}
    </article>
  `;
}

loginForm?.addEventListener("submit", (event) => {
  event.preventDefault();
  const submitButton = loginForm.querySelector('button[type="submit"]');
  submitButton.disabled = true;
  submitButton.textContent = "Entrando...";
  login(loginForm.elements.email.value.trim(), loginForm.elements.password.value)
    .catch((error) => {
      if (loginMessage) loginMessage.textContent = error.message === "Invalid credentials"
        ? "Correo o contraseña incorrectos."
        : error.message;
    })
    .finally(() => {
      submitButton.disabled = false;
      submitButton.textContent = "Entrar";
    });
});

document.querySelector("#logoutBtn")?.addEventListener("click", () => {
  clearSession();
});

async function init() {
  renderModuleList();
  renderLessonNav();
  renderCourse();
  renderCourseCatalog();
  renderAssessmentBank().catch(() => undefined);
  renderAnalytics();
  renderCertificates();
  renderSession();

  const session = readPersistedSession();
  if (!session) return;

  try {
    await bootstrapApi(session);
  } catch (error) {
    clearSession();
    apiBackedCourse = false;
    console.warn("Stored session unavailable, please login again.", error);
  }
}

init();
