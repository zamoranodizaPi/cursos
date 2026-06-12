const modules = [
  {
    title: "Fundamentos de ofertas de venta",
    summary: "Datos requeridos, estructura por unidad y criterios de revision para mercados de energia.",
    lessons: [
      {
        title: "Oferta por unidad",
        formula: "Unidad + fecha + limites + rampas + costos + precios = oferta trazable",
        note: "La oferta debe poder explicarse desde sus insumos, no solo desde el resultado final."
      },
      {
        title: "Datos horarios",
        formula: "Limmin, Limmax, RampaIncremental, TiempoNotificacion, Tarifas",
        note: "Los errores mas frecuentes aparecen cuando se mezclan datos horarios con parametros fijos."
      }
    ]
  },
  {
    title: "Precio incremental $/MWh",
    summary: "Calculo de escalones incrementales para unidades termicas.",
    lessons: [
      {
        title: "Formula termica",
        formula: "[(2 * CoefA * (Limmin + #incr * MWincr) + CoefB) * PrecioComb + O&M] * %Comb\n+ Tarifa CENACE + Tarifa Transmision",
        note: "El precio incremental refleja el costo marginal por escalon dentro del rango operativo."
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
        note: "El valor final queda acotado por capacidad operativa, rampa y maximo permitido."
      },
      {
        title: "Reserva no rodante",
        formula: "MWRNR10m = min((10 - TiempoNotificacion) * RampaIncremental, Limmax, RNR10mmax)",
        note: "Solo aplica cuando el tiempo de notificacion permite disponibilidad dentro de la ventana."
      }
    ]
  },
  {
    title: "Costos de arranque",
    summary: "Arranque frio, tibio y caliente.",
    lessons: [
      {
        title: "Costo de arranque",
        formula: "CostoArranque = PrecioCombustible * ConsumoCombustible\n+ PromedioPML * ConsumoElectrico\n+ OtrosCostos",
        note: "La misma estructura se aplica a arranque frio, tibio y caliente cambiando consumos e insumos."
      }
    ]
  },
  {
    title: "Precios de servicios conexos",
    summary: "Porcentajes de referencia para termicas e hidroelectricas.",
    lessons: [
      {
        title: "Precios termicos",
        formula: "$RRS = 2% * ($/MWhIncremental10 - TarifaCENACE - TarifaTransmision)\n$RR10m = 75% * $RRS\n$RNR10m = 70% * $RRS\n$RRSup = 65% * $RRS\n$RNRSup = 60% * $RRS",
        note: "Primero se obtiene RRS y despues se derivan los servicios relacionados."
      }
    ]
  },
  {
    title: "Caso practico",
    summary: "Aplicacion completa con unidad 03VDR-PM1.",
    lessons: [
      {
        title: "Revision del caso",
        formula: "Unidad: 03VDR-PM1\nFecha: 26/05/2026\nSalida esperada: oferta validada con evidencia",
        note: "El caso practico debe cerrar con evidencia suficiente para auditoria, soporte operativo y explicabilidad."
      }
    ]
  }
];

const defaultCourse = {
  title: "Modulo Ofertas",
  description: "Entrenamiento profesional para preparar, validar y explicar ofertas de venta por unidad con criterios de mercado, trazabilidad y soporte tecnico.",
  category: "Operacion comercial",
  difficulty: "Intermedia",
  duration: "6 horas",
  instructor: "Equipo tecnico",
  status: "Borrador revisable"
};

let course = loadCourse();

const navButtons = document.querySelectorAll(".nav-item");
const views = document.querySelectorAll(".view");
const jumpButtons = document.querySelectorAll("[data-jump]");
const courseModal = document.querySelector("#courseModal");
const courseForm = document.querySelector("#courseForm");

function showView(viewId) {
  views.forEach((view) => view.classList.toggle("is-visible", view.id === viewId));
  navButtons.forEach((button) => button.classList.toggle("is-active", button.dataset.view === viewId));
}

navButtons.forEach((button) => {
  button.addEventListener("click", () => showView(button.dataset.view));
});

jumpButtons.forEach((button) => {
  button.addEventListener("click", () => showView(button.dataset.jump));
});

function loadCourse() {
  try {
    return { ...defaultCourse, ...JSON.parse(localStorage.getItem("trainingHub.course") || "{}") };
  } catch {
    return { ...defaultCourse };
  }
}

function saveCourse(nextCourse) {
  course = { ...course, ...nextCourse };
  localStorage.setItem("trainingHub.course", JSON.stringify(course));
  renderCourse();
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

function openCourseModal() {
  courseForm.elements.title.value = course.title;
  courseForm.elements.description.value = course.description;
  courseForm.elements.category.value = course.category;
  courseForm.elements.difficulty.value = course.difficulty;
  courseForm.elements.duration.value = course.duration;
  courseForm.elements.instructor.value = course.instructor;
  courseForm.elements.status.value = course.status;
  courseModal.classList.add("is-visible");
  courseModal.setAttribute("aria-hidden", "false");
  courseForm.elements.title.focus();
}

function closeCourseModal() {
  courseModal.classList.remove("is-visible");
  courseModal.setAttribute("aria-hidden", "true");
}

document.querySelector("#editCourseBtn").addEventListener("click", openCourseModal);
document.querySelector("#closeCourseModal").addEventListener("click", closeCourseModal);
courseModal.addEventListener("click", (event) => {
  if (event.target === courseModal) closeCourseModal();
});

document.querySelector("#publishCourseBtn").addEventListener("click", () => {
  saveCourse({ status: "Publicado" });
});

document.querySelector("#resetCourseBtn").addEventListener("click", () => {
  localStorage.removeItem("trainingHub.course");
  course = { ...defaultCourse };
  renderCourse();
  openCourseModal();
});

courseForm.addEventListener("submit", (event) => {
  event.preventDefault();
  saveCourse({
    title: courseForm.elements.title.value.trim(),
    description: courseForm.elements.description.value.trim(),
    category: courseForm.elements.category.value.trim(),
    difficulty: courseForm.elements.difficulty.value,
    duration: courseForm.elements.duration.value.trim(),
    instructor: courseForm.elements.instructor.value.trim(),
    status: courseForm.elements.status.value
  });
  closeCourseModal();
});

document.querySelector("#addLessonBtn").addEventListener("click", () => {
  showView("player");
});

function renderModuleList() {
  const list = document.querySelector("#moduleList");
  list.innerHTML = modules.map((module, index) => `
    <div class="module-item">
      <strong>${index + 1}. ${module.title}</strong>
      <p>${module.summary}</p>
      <small>${module.lessons.length} leccion${module.lessons.length === 1 ? "" : "es"}</small>
    </div>
  `).join("");
}

function flattenLessons() {
  return modules.flatMap((module) => module.lessons.map((lesson) => ({ ...lesson, module: module.title })));
}

function renderLessonNav() {
  const lessons = flattenLessons();
  const nav = document.querySelector("#lessonNav");
  nav.innerHTML = lessons.map((lesson, index) => `
    <button class="lesson-button ${index === 0 ? "is-active" : ""}" data-lesson="${index}">
      <strong>${String(index + 1).padStart(2, "0")}</strong> ${lesson.title}
    </button>
  `).join("");

  nav.querySelectorAll(".lesson-button").forEach((button) => {
    button.addEventListener("click", () => selectLesson(Number(button.dataset.lesson)));
  });

  selectLesson(0);
}

function selectLesson(index) {
  const lesson = flattenLessons()[index];
  document.querySelector("#lessonModule").textContent = lesson.module;
  document.querySelector("#lessonTitle").textContent = lesson.title;
  document.querySelector("#lessonSummary").textContent = "Leccion del curso Modulo Ofertas enfocada en aplicacion practica y revision profesional.";
  document.querySelector("#lessonFormula").textContent = lesson.formula;
  document.querySelector("#lessonNote").textContent = lesson.note;
  document.querySelectorAll(".lesson-button").forEach((button) => {
    button.classList.toggle("is-active", Number(button.dataset.lesson) === index);
  });
}

renderModuleList();
renderLessonNav();
renderCourse();
