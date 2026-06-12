const modules = [
  {
    title: "Contexto e insumos de oferta",
    description: "Unidad, hora, limites, fuentes de datos y lectura del ejercicio.",
    lessons: ["Contexto operativo", "Fuentes de insumo", "Estructura del Excel"]
  },
  {
    title: "Precio incremental",
    description: "Coeficientes, combustible, O&M y tarifas aplicadas al segmento incremental.",
    lessons: ["Formula termica", "Segmentos horarios", "Validacion en Excel"]
  },
  {
    title: "MW para servicios conexos",
    description: "Calculo de RRSec, RR10m, RNR10m, RRSup y RNRSup.",
    lessons: ["MW RRSec", "MW RR10m", "MW no rodante"]
  },
  {
    title: "Costos de arranque",
    description: "Arranque frio, tibio y caliente con combustible, electricidad y otros costos.",
    lessons: ["Arranque frio", "Arranque tibio", "Arranque caliente"]
  },
  {
    title: "Precios de reserva",
    description: "Factores de precio y diferencias entre termicas e hidros.",
    lessons: ["Precio RRSec", "Precios 10m y sup", "Reglas hidroelectricas"]
  },
  {
    title: "Validacion practica",
    description: "Checklist para reproducir y auditar resultados de ofertas.",
    lessons: ["Errores comunes", "Auditoria de resultados"]
  }
];

const moduleList = document.querySelector("#moduleList");
const lessonNav = document.querySelector("#lessonNav");

moduleList.innerHTML = modules.map((module, index) => `
  <article class="module-card">
    <div>
      <h3>${index + 1}. ${module.title}</h3>
      <p>${module.description}</p>
    </div>
    <button class="ghost">${module.lessons.length} lessons</button>
  </article>
`).join("");

lessonNav.innerHTML = modules.flatMap((module, moduleIndex) =>
  module.lessons.map((lesson, lessonIndex) => `
    <span class="lesson-link ${moduleIndex === 1 && lessonIndex === 0 ? "active" : ""}">
      ${moduleIndex + 1}.${lessonIndex + 1} ${lesson}
    </span>
  `)
).join("");

