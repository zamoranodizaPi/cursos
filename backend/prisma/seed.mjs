import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

function normalizeText(value) {
  return String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

function formatQuestionPrompt(prompt) {
  const text = String(prompt || "")
    .trim()
    .replace(/^¿\s*/, "")
    .replace(/\s*\?$/, "")
    .replace(/\s*\.$/, "")
    .trim();

  return `¿${text}?`;
}

async function findCourseModule(courseId, title) {
  const modules = await prisma.courseModule.findMany({ where: { courseId } });
  return modules.find((module) => normalizeText(module.title) === normalizeText(title));
}

async function findLesson(moduleId, title) {
  const lessons = await prisma.lesson.findMany({ where: { moduleId } });
  return lessons.find((lesson) => normalizeText(lesson.title) === normalizeText(title));
}

async function findContentBlock(lessonId, title) {
  const blocks = await prisma.contentBlock.findMany({ where: { lessonId } });
  return blocks.find((block) => normalizeText(block.title) === normalizeText(title));
}

async function findQuestion(bankId, prompt) {
  const formattedPrompt = formatQuestionPrompt(prompt);
  const questions = await prisma.question.findMany({ where: { bankId } });
  return questions.find((question) => normalizeText(formatQuestionPrompt(question.prompt)) === normalizeText(formattedPrompt));
}

async function findAssessment(courseId, title) {
  const assessments = await prisma.assessment.findMany({ where: { courseId } });
  return assessments.find((assessment) => normalizeText(assessment.title) === normalizeText(title));
}

async function findLearningResource(courseId, title) {
  const resources = await prisma.learningResource.findMany({ where: { courseId } });
  return resources.find((resource) => normalizeText(resource.title) === normalizeText(title));
}

async function findScriptStep(lessonId, title) {
  const steps = await prisma.lessonScriptStep.findMany({ where: { lessonId } });
  return steps.find((step) => normalizeText(step.title) === normalizeText(title));
}

function expertBlocksForLesson(moduleTitle, lessonTitle) {
  const topic = `${moduleTitle}: ${lessonTitle}`;
  return [
    {
      title: "Criterio experto",
      body:
        `En una sesión ejecutiva, esta lección debe conectar el cálculo con una decisión operativa. No basta con obtener el número: el participante debe poder explicar qué dato lo limita, qué supuesto lo sostiene y qué riesgo aparecería si el insumo fuera incorrecto. Para ${topic}, enfatiza la relación entre evidencia, criterio técnico y defendibilidad ante revisión.`
    },
    {
      title: "Riesgos de implementación",
      body:
        "Los errores más frecuentes en ofertas no ocurren por desconocer una fórmula, sino por mezclar fechas, horas, unidades, combustibles, límites o parámetros de otra condición operativa. Antes de cerrar una oferta, valida consistencia temporal, fuente del dato, unidad de medida y criterio de negocio aplicado."
    },
    {
      title: "Mini comprobación",
      body:
        "Pide al participante identificar: 1. Qué dato de entrada manda el resultado. 2. Qué restricción limita la oferta. 3. Qué evidencia guardaría para explicar el cálculo. Si no puede responder esos tres puntos, conviene reforzar la lección antes de avanzar."
    }
  ];
}

function defaultScriptForLesson(moduleTitle, lessonTitle, durationMinutes) {
  const shortDuration = Math.max(3, Math.min(8, Math.round((durationMinutes || 30) / 6)));
  return [
    {
      title: "Abrir contexto operativo",
      stepType: "explain",
      durationMin: 4,
      body:
        `Ubica la lección dentro del flujo completo de ofertas. Explica por qué ${lessonTitle} importa para operación comercial, despacho, revisión interna y trazabilidad.`
    },
    {
      title: "Explicar el criterio técnico",
      stepType: "explain",
      durationMin: shortDuration,
      body:
        `Presenta la idea central de ${lessonTitle}. Conecta fórmula, parámetro o validación con una decisión real del mercado eléctrico mexicano.`
    },
    {
      title: "Demostrar con el sistema o archivo",
      stepType: "demo",
      durationMin: 6,
      body:
        "Muestra la pantalla, hoja o insumo relacionado. Señala exactamente dónde se captura el dato, dónde se transforma y dónde se revisa el resultado."
    },
    {
      title: "Verificar comprensión del grupo",
      stepType: "question",
      durationMin: 3,
      body:
        "Pregunta qué restricción o parámetro controlaría el resultado en un caso límite. Espera una respuesta operativa, no solo una definición."
    },
    {
      title: "Cerrar con evidencia esperada",
      stepType: "review",
      durationMin: 3,
      body:
        "Resume qué debe quedar documentado: fuente, supuesto, fórmula, resultado y criterio de aceptación. Publica a audiencia si el grupo debe conservar el punto clave."
    }
  ];
}

async function upsertExpertBlocks(lesson, moduleTitle, lessonTitle, startingPosition) {
  await prisma.contentBlock.deleteMany({
    where: {
      lessonId: lesson.id,
      OR: [
        { title: { startsWith: "Riesgos" } },
        { title: { startsWith: "Mini" } }
      ]
    }
  });
  const blocks = professionalBlocksForLesson(moduleTitle, lessonTitle);
  for (const [index, blockData] of blocks.entries()) {
    const existingBlock = await findContentBlock(lesson.id, blockData.title);
    const data = {
      lessonId: lesson.id,
      type: "note",
      title: blockData.title,
      body: blockData.body,
      position: startingPosition + index + 1
    };

    if (existingBlock) {
      await prisma.contentBlock.update({ where: { id: existingBlock.id }, data });
    } else {
      await prisma.contentBlock.create({ data });
    }
  }
}

function professionalBlocksForLesson(moduleTitle, lessonTitle) {
  const topic = `${moduleTitle}: ${lessonTitle}`;
  return [
    {
      title: "Caso de operación",
      body:
        `CFE entrega un archivo actualizado a media mañana y el equipo debe confirmar si el cambio altera la oferta de la unidad. Antes de recalcular, identifica qué dato cambió, qué hora afecta, qué parámetro queda condicionado y qué evidencia guardarías para defender la modificación. En ${topic}, el objetivo es decidir con trazabilidad, no solo repetir una fórmula.`
    },
    {
      title: "Criterio experto",
      body:
        `Conecta el cálculo con una decisión operativa. No basta con obtener el número: el participante debe poder explicar qué dato lo limita, qué supuesto lo sostiene y qué riesgo aparecería si el insumo fuera incorrecto. Para ${topic}, enfatiza la relación entre evidencia, criterio técnico y defendibilidad ante revisión.`
    },
    {
      title: "Ejemplo aplicado",
      body:
        "Trabaja con una unidad, una hora y un insumo dominante. Pide al participante estimar qué pasaría si el límite, rampa, precio de combustible o parámetro horario cambia 10%. Después valida el resultado con la hoja o sistema. La intención es que el especialista anticipe el comportamiento antes de ver el cálculo final."
    },
    {
      title: "Error común",
      body:
        "Los errores más frecuentes en ofertas no ocurren por desconocer una fórmula, sino por mezclar fechas, horas, unidades, combustibles, límites o parámetros de otra condición operativa. Antes de cerrar una oferta, valida consistencia temporal, fuente del dato, unidad de medida y criterio de negocio aplicado."
    },
    {
      title: "Validación rápida",
      body:
        "Antes de avanzar, el participante debe responder tres puntos: qué dato manda el resultado, qué restricción limita la oferta y qué evidencia guardaría para explicar el cálculo. Si no puede responderlos con seguridad, conviene reforzar la lección antes de pasar al siguiente tema."
    }
  ];
}

async function upsertLessonScript(lesson, instructorId, moduleTitle, lessonTitle, durationMinutes) {
  const steps = defaultScriptForLesson(moduleTitle, lessonTitle, durationMinutes);
  for (const [index, stepData] of steps.entries()) {
    const existingStep = await findScriptStep(lesson.id, stepData.title);
    const data = {
      lessonId: lesson.id,
      authorId: instructorId,
      title: stepData.title,
      body: stepData.body,
      stepType: stepData.stepType,
      durationMin: stepData.durationMin,
      position: index
    };

    if (existingStep) {
      await prisma.lessonScriptStep.update({ where: { id: existingStep.id }, data });
    } else {
      await prisma.lessonScriptStep.create({ data });
    }
  }
}

async function seedReusableResources(courseId, uploaderId) {
  const resources = [
    {
      title: "Plantilla de cálculo de oferta por unidad",
      description: "Hoja de trabajo para practicar precio incremental, servicios conexos, arranque y revisión de supuestos.",
      type: "spreadsheet",
      fileName: "plantilla-oferta-unidad.xlsx",
      mimeType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      url: "/training-resources/plantilla-oferta-unidad.xlsx"
    },
    {
      title: "Guía de revisión ejecutiva de ofertas",
      description: "Checklist para validar fuente, periodo, parámetro, fórmula, resultado y evidencia de soporte.",
      type: "pdf",
      fileName: "guia-revision-ofertas.pdf",
      mimeType: "application/pdf",
      url: "/training-resources/guia-revision-ofertas.pdf"
    },
    {
      title: "Mapa del flujo Power Query PCI-CFE",
      description: "Referencia visual para explicar importación, transformación, validación y actualización de archivos CFE-DWH.",
      type: "image",
      fileName: "mapa-power-query-pci-cfe.png",
      mimeType: "image/png",
      url: "/training-resources/mapa-power-query-pci-cfe.png"
    },
    {
      title: "Demostración guiada en sistema",
      description: "Recurso tipo demo para recordar al instructor cuándo alternar del curso al sistema operativo en vivo.",
      type: "demo",
      fileName: "demo-sistema-ofertas.url",
      mimeType: "text/uri-list",
      url: "#demo-sistema-ofertas"
    }
  ];

  const saved = [];
  for (const resource of resources) {
    const existingResource = await findLearningResource(courseId, resource.title);
    const data = {
      courseId,
      uploaderId,
      title: resource.title,
      description: resource.description,
      type: resource.type,
      scope: "course_material",
      fileName: resource.fileName,
      mimeType: resource.mimeType,
      sizeBytes: 0,
      storageKey: null,
      version: 1,
      url: resource.url
    };

    saved.push(existingResource
      ? await prisma.learningResource.update({ where: { id: existingResource.id }, data })
      : await prisma.learningResource.create({ data }));
  }
  return saved;
}

async function linkSuggestedResources(lesson, resources) {
  const namesByLesson = normalizeText(lesson.title).includes("power query")
    ? ["Mapa del flujo Power Query PCI-CFE", "Guía de revisión ejecutiva de ofertas"]
    : normalizeText(lesson.title).includes("caso")
      ? ["Plantilla de cálculo de oferta por unidad", "Guía de revisión ejecutiva de ofertas", "Demostración guiada en sistema"]
      : ["Guía de revisión ejecutiva de ofertas", "Plantilla de cálculo de oferta por unidad"];

  const existingBlocks = await prisma.contentBlock.findMany({ where: { lessonId: lesson.id } });
  let nextPosition = existingBlocks.reduce((max, block) => Math.max(max, block.position), 0) + 1;

  for (const name of namesByLesson) {
    const resource = resources.find((item) => item.title === name);
    if (!resource) continue;
    const title = `Recurso sugerido: ${resource.title}`;
    const existingBlock = existingBlocks.find((block) => normalizeText(block.title) === normalizeText(title));
    const data = {
      lessonId: lesson.id,
      type: resource.type === "image" ? "image" : resource.type === "demo" ? "live_demo" : "pdf",
      title,
      body: resource.description,
      assetUrl: resource.url,
      metadataJson: { resourceId: resource.id, mimeType: resource.mimeType, originalFileName: resource.fileName },
      position: nextPosition++
    };

    if (existingBlock) {
      await prisma.contentBlock.update({ where: { id: existingBlock.id }, data });
    } else {
      await prisma.contentBlock.create({ data });
    }
  }
}

async function main() {
  const passwordHash = await bcrypt.hash("TrainingHub123!", 12);

  const instructor = await prisma.user.upsert({
    where: { email: "instructor@traininghub.local" },
    update: {},
    create: {
      name: "Instructor PCI",
      email: "instructor@traininghub.local",
      passwordHash,
      role: "instructor"
    }
  });

  await prisma.user.upsert({
    where: { email: "admin@traininghub.local" },
    update: {},
    create: {
      name: "Admin Training Hub",
      email: "admin@traininghub.local",
      passwordHash,
      role: "admin"
    }
  });

  for (const person of [
    { name: "Ana Operación", email: "ana.operacion@traininghub.local" },
    { name: "Luis Mercado", email: "luis.mercado@traininghub.local" },
    { name: "María Control", email: "maria.control@traininghub.local" }
  ]) {
    await prisma.user.upsert({
      where: { email: person.email },
      update: {
        name: person.name,
        role: "student",
        deletedAt: null
      },
      create: {
        name: person.name,
        email: person.email,
        passwordHash,
        role: "student"
      }
    });
  }

  const course = await prisma.course.upsert({
    where: { slug: "modulo-ofertas" },
    update: {
      title: "Módulo Ofertas",
      description:
        "Entrenamiento profesional para preparar, validar y explicar ofertas de venta por unidad con criterios de mercado, trazabilidad y soporte técnico.",
      category: "Operación comercial",
      difficulty: "intermediate",
      durationMinutes: 360,
      status: "published",
      instructorId: instructor.id
    },
    create: {
      title: "Módulo Ofertas",
      slug: "modulo-ofertas",
      description:
        "Entrenamiento profesional para preparar, validar y explicar ofertas de venta por unidad con criterios de mercado, trazabilidad y soporte técnico.",
      category: "Operación comercial",
      difficulty: "intermediate",
      durationMinutes: 360,
      status: "published",
      instructorId: instructor.id
    }
  });
  const reusableResources = await seedReusableResources(course.id, instructor.id);

  const courseBlueprint = [
    {
      title: "Fundamentos de ofertas de venta",
      summary: "Contexto operativo para construir ofertas de venta por unidad con trazabilidad técnica.",
      lessons: [
        {
          title: "Qué es una oferta de venta por unidad",
          summary: "Base conceptual para entender qué datos alimentan una oferta y cómo se valida.",
          durationMinutes: 35,
          blocks: [
            {
              title: "Teoría",
              body:
                "Una oferta de venta por unidad integra parámetros técnicos, límites operativos, costos variables, tarifas y capacidades disponibles. Su objetivo es expresar cuánto puede entregar una unidad y a qué precio, conservando una explicación clara de cada insumo."
            },
            {
              title: "Marco conceptual",
              body:
                "En términos operativos, una oferta no es solamente una lista de precios. Es la traducción comercial de las condiciones físicas de una unidad: cuánto puede subir, cuánto puede sostener, qué restricciones tiene, qué costos enfrenta y bajo qué condiciones puede comprometer capacidad."
            },
            {
              title: "Por qué importa",
              body:
                "Una oferta mal construida puede provocar resultados inconsistentes: precios que no cubren costos, capacidades que la unidad no puede entregar, servicios conexos sobreestimados o evidencia insuficiente ante revisión. Por eso el cálculo debe ser reproducible y defendible."
            },
            {
              title: "Ejemplo",
              body:
                "Si la unidad 03VDR-PM1 tiene Limmin de 80 MW y Limmax de 180 MW, el rango ofertable es de 100 MW. Ese rango se puede dividir en escalones para calcular precios incrementales y revisar la capacidad disponible para servicios conexos."
            },
            {
              title: "Checklist",
              body:
                "Antes de validar una oferta confirma: fecha de operación, unidad, Limmin, Limmax, rampas, costos de combustible, O&M, tarifas CENACE/transmisión, PML promedio y restricciones de servicios conexos."
            }
          ]
        },
        {
          title: "Trazabilidad de insumos",
          summary: "Cómo documentar de dónde sale cada parámetro usado en la oferta.",
          durationMinutes: 30,
          blocks: [
            {
              title: "Teoría",
              body:
                "La trazabilidad permite responder por qué un precio o una capacidad fue calculada de cierta forma. Cada resultado debe relacionarse con un dato de entrada verificable y una fórmula conocida."
            },
            {
              title: "Principio de auditoría",
              body:
                "Todo resultado debe poder reconstruirse desde tres elementos: dato fuente, transformación aplicada y resultado final. Si alguno de esos tres puntos no está documentado, la oferta queda débil ante una revisión técnica o administrativa."
            },
            {
              title: "Ejemplo",
              body:
                "Para explicar un valor de RR10m no basta con mostrar el resultado. Deben conservarse la rampa incremental, Limmin, Limmax y el máximo permitido de RR10m."
            },
            {
              title: "Criterio de validación",
              body:
                "Cuando un valor calculado cambia entre versiones, identifica si cambió el dato de entrada, la fórmula, el período horario o una restricción. Esa separación evita corregir resultados sin entender la causa."
            }
          ]
        }
      ]
    },
    {
      title: "Precio incremental $/MWh",
      summary: "Cálculo de precios incrementales por escalón usando coeficientes, combustible, O&M y tarifas.",
      lessons: [
        {
          title: "Escalones incrementales",
          summary: "Dividir el rango operativo en diez incrementos para construir la curva de oferta.",
          durationMinutes: 45,
          blocks: [
            {
              title: "Fórmula",
              body: "MWincr = (Limmax - Limmin) / 10"
            },
            {
              title: "Teoría",
              body:
                "El precio incremental representa cómo evoluciona el costo de producir energía adicional dentro del rango operativo. Dividir el rango en escalones permite construir una curva ordenada, donde cada bloque de potencia tiene un precio asociado."
            },
            {
              title: "Curva de oferta",
              body:
                "La curva de oferta debe crecer de forma razonable conforme aumenta la potencia evaluada. Si los precios bajan sin explicación o saltan de forma abrupta, conviene revisar coeficientes, combustible, tarifas o capturas horarias."
            },
            {
              title: "Ejemplo",
              body:
                "Si Limmin = 80 MW y Limmax = 180 MW, entonces MWincr = (180 - 80) / 10 = 10 MW. El escalón 1 evalúa Limmin + 1 * MWincr; el escalón 10 evalúa Limmin + 10 * MWincr."
            },
            {
              title: "Interpretación",
              body:
                "El escalón incremental no cambia la capacidad total de la unidad; solo ordena el rango para calcular precios de forma granular."
            }
          ]
        },
        {
          title: "Fórmula térmica de precio incremental",
          summary: "Aplicación de coeficientes de combustible, costos variables y tarifas.",
          durationMinutes: 60,
          blocks: [
            {
              title: "Fórmula",
              body:
                "PrecioIncremental = [(2 * CoefA * (Limmin + #incr * MWincr) + CoefB) * PrecioCombustible + O&M] * PorcentajeCombustible + TarifaCENACE + TarifaTransmision"
            },
            {
              title: "Lectura de la fórmula",
              body:
                "La parte entre corchetes estima el componente variable de generación. Los coeficientes técnicos modelan el comportamiento de la unidad; el precio del combustible convierte consumo en costo; O&M agrega el costo variable de operación; y las tarifas incorporan cargos externos necesarios para expresar el precio final."
            },
            {
              title: "Costo marginal vs precio total",
              body:
                "El precio incremental se aproxima al costo de entregar energía adicional en un escalón específico. No debe confundirse con el costo total de operar la unidad durante toda la hora; es una señal por bloque incremental."
            },
            {
              title: "Ejemplo guiado",
              body:
                "Supongamos CoefA = 0.002, CoefB = 1.8, PrecioCombustible = 95, O&M = 30, PorcentajeCombustible = 1, TarifaCENACE = 12 y TarifaTransmision = 18. Para Limmin 80 MW, MWincr 10 MW y escalón 3: potencia evaluada = 110 MW. El componente térmico es [(2*0.002*110 + 1.8)*95 + 30] = 242.8. Al sumar tarifas, el precio incremental es 272.8 $/MWh."
            },
            {
              title: "Error común",
              body:
                "No mezcles el precio de combustible de una hora con límites de otra hora. Si la hoja cambia precio por bloque horario, el cálculo debe respetar ese período."
            }
          ]
        }
      ]
    },
    {
      title: "Servicios conexos MW",
      summary: "Cálculo de capacidades disponibles para RRS, RR10m, RNR10m, RRSup y RNRSup.",
      lessons: [
        {
          title: "Reserva rodante de 10 minutos",
          summary: "Capacidad disponible por rampa, margen operativo y máximo permitido.",
          durationMinutes: 45,
          blocks: [
            {
              title: "Fórmula",
              body: "MWRR10m = min(RampaIncremental * 10, Limmax - Limmin, RR10mmax)"
            },
            {
              title: "Teoría",
              body:
                "Los servicios conexos miden capacidad de respuesta, no solo energía. Para ofertarlos se debe revisar si la unidad puede moverse lo suficientemente rápido, si tiene margen dentro de sus límites y si existe un máximo permitido por configuración o regulación."
            },
            {
              title: "Regla del mínimo",
              body:
                "El uso de min() expresa una regla conservadora: la capacidad ofertable queda definida por la restricción más exigente. Aunque la rampa permita mucho, el margen operativo o el máximo del servicio pueden limitar la oferta."
            },
            {
              title: "Ejemplo",
              body:
                "Si RampaIncremental = 4 MW/min, Limmax = 180, Limmin = 80 y RR10mmax = 35, entonces los candidatos son 40, 100 y 35. El resultado es 35 MW porque el máximo permitido limita la oferta."
            },
            {
              title: "Interpretación",
              body:
                "La reserva rodante no se define por el mayor valor posible, sino por el menor límite aplicable entre rampa, margen disponible y restricción máxima."
            }
          ]
        },
        {
          title: "Reserva no rodante por tiempo de notificación",
          summary: "Uso del tiempo de notificación para determinar disponibilidad en ventanas de 10 y 30 minutos.",
          durationMinutes: 45,
          blocks: [
            {
              title: "Fórmula 10 minutos",
              body: "MWRNR10m = min(max(10 - TiempoNotificacion, 0) * RampaIncremental, Limmax, RNR10mmax)"
            },
            {
              title: "Teoría",
              body:
                "En reservas no rodantes, el tiempo de notificación es central porque la unidad no necesariamente está entregando energía en ese momento. La pregunta técnica es si puede estar disponible dentro de la ventana requerida."
            },
            {
              title: "Fórmula suplementaria",
              body: "MWRNRSup = min(max(30 - TiempoNotificacion, 0) * RampaIncremental, Limmax, RNRSupmax)"
            },
            {
              title: "Interpretación operativa",
              body:
                "Si el tiempo de notificación es igual o mayor que la ventana del producto, no queda tiempo útil para entregar capacidad dentro de esa ventana. Por eso se usa max(ventana - tiempo, 0)."
            },
            {
              title: "Ejemplo",
              body:
                "Si TiempoNotificacion = 6 minutos y RampaIncremental = 5 MW/min, la ventana útil para RNR10m es 4 minutos. Capacidad por rampa = 20 MW. Ese valor se compara contra Limmax y RNR10mmax."
            }
          ]
        },
        {
          title: "Regulación secundaria RRS",
          summary: "Cálculo de RRS con rampa AGC, límites operativos y escalón AGC.",
          durationMinutes: 40,
          blocks: [
            {
              title: "Fórmula",
              body: "MWRRS = min(RampaAGC * 10, min(RRSmax, Limmax) - max(RRSmin, Limmin), EscalonAGC) / 2"
            },
            {
              title: "Teoría",
              body:
                "La regulación secundaria se relaciona con la capacidad de la unidad para seguir instrucciones automáticas de control. A diferencia de una reserva simple, aquí importa la respuesta dentro del rango AGC y la capacidad simétrica de subir y bajar."
            },
            {
              title: "Interpretación",
              body:
                "La división entre dos representa que la regulación debe contemplar capacidad simétrica para subir y bajar dentro del rango permitido."
            }
          ]
        }
      ]
    },
    {
      title: "Costos de arranque",
      summary: "Cálculo de arranque frío, tibio y caliente con combustible, energía eléctrica y otros costos.",
      lessons: [
        {
          title: "Estructura del costo de arranque",
          summary: "Componentes que explican el costo de iniciar una unidad.",
          durationMinutes: 45,
          blocks: [
            {
              title: "Fórmula",
              body:
                "CostoArranque = PrecioCombustible * ConsumoCombustibleArranque + PromedioPML * ConsumoElectricoArranque + OtrosCostosArranque"
            },
            {
              title: "Teoría",
              body:
                "El costo de arranque busca recuperar los costos necesarios para llevar una unidad desde un estado no operativo hasta una condición disponible. No representa energía vendida directamente, sino el costo de habilitar la operación."
            },
            {
              title: "Estados de arranque",
              body:
                "Arranque frío, tibio y caliente suelen diferenciarse por la condición térmica de la unidad y el tiempo que ha estado fuera de operación. Mientras más exigente sea el arranque, mayores pueden ser los consumos y costos asociados."
            },
            {
              title: "Ejemplo",
              body:
                "Si PrecioCombustible = 95, ConsumoCombustibleArranque = 120, PromedioPML = 850, ConsumoElectricoArranque = 2.5 y OtrosCostos = 4,000, entonces CostoArranque = 11,400 + 2,125 + 4,000 = 17,525."
            },
            {
              title: "Aplicación",
              body:
                "La misma estructura aplica para arranque frío, tibio o caliente. Lo que cambia son los consumos y costos específicos según la condición de la unidad."
            }
          ]
        }
      ]
    },
    {
      title: "Precios de servicios conexos",
      summary: "Derivacion de precios para servicios conexos térmicos e hidroeléctricos.",
      lessons: [
        {
          title: "Precios para unidades térmicas",
          summary: "Uso de RRS cómo base para derivar precios de otros servicios.",
          durationMinutes: 45,
          blocks: [
            {
              title: "Fórmulas",
              body:
                "$RRS = 2% * ($/MWhIncremental10 - TarifaCENACE - TarifaTransmision)\n$RR10m = 75% * $RRS\n$RNR10m = 70% * $RRS\n$RRSup = 65% * $RRS\n$RNRSup = 60% * $RRS"
            },
            {
              title: "Teoría",
              body:
                "Los precios de servicios conexos se derivan de una referencia económica de la unidad. En térmicas, la base suele relacionarse con el precio incremental neto de tarifas, y los demás productos se calculan cómo proporciones de esa referencia."
            },
            {
              title: "Criterio económico",
              body:
                "Al descontar tarifas CENACE y transmisión se busca aislar la señal económica asociada a la unidad antes de aplicar porcentajes para servicios conexos."
            },
            {
              title: "Ejemplo",
              body:
                "Si el precio incremental del escalón 10 es 900 $/MWh, TarifaCENACE = 12 y TarifaTransmision = 18, entonces $RRS = 0.02 * (900 - 12 - 18) = 17.40. A partir de ahí: RR10m = 13.05, RNR10m = 12.18, RRSup = 11.31 y RNRSup = 10.44."
            }
          ]
        },
        {
          title: "Precios para unidades hidroeléctricas",
          summary: "Uso del costo de oportunidad cómo base de precios.",
          durationMinutes: 35,
          blocks: [
            {
              title: "Fórmulas",
              body:
                "$RRS = 1.0% * CostoOportunidad\n$RR10m = 0.8% * CostoOportunidad\n$RNR10m = 0.5% * CostoOportunidad\n$RRSup = 0.8% * CostoOportunidad\n$RNRSup = 0.5% * CostoOportunidad"
            },
            {
              title: "Teoría",
              body:
                "En hidroeléctricas, el costo de oportunidad refleja el valor de usar el recurso hídrico ahora en lugar de conservarlo para otro momento. Por eso el precio del servicio se relaciona con esa oportunidad económica."
            },
            {
              title: "Ejemplo",
              body:
                "Si el costo de oportunidad es 1,200, entonces RRS = 12.00, RR10m = 9.60, RNR10m = 6.00, RRSup = 9.60 y RNRSup = 6.00."
            }
          ]
        }
      ]
    },
    {
      title: "Power Query para PCI-CFE",
      summary: "Uso práctico de Power Query para integrar, transformar y validar archivos CSV extraídos de CFE-DWH.",
      lessons: [
        {
          title: "Objetivo y contexto de Power Query",
          summary: "Comprender para qué sirve Power Query dentro del flujo PCI-CFE.",
          durationMinutes: 35,
          blocks: [
            {
              title: "Teoría",
              body:
                "Power Query es una herramienta de preparación de datos en Excel. Permite importar, limpiar, transformar y consolidar información de distintas fuentes sin depender de fórmulas complejas o macros."
            },
            {
              title: "Contexto PCI-CFE",
              body:
                "En el contexto PCI-CFE, Power Query se usa para trabajar con archivos extraídos de CFE-DWH. El objetivo es convertir varios CSV en una tabla estructurada, validada y lista para análisis o conciliación."
            },
            {
              title: "Por qué importa",
              body:
                "Cuando el proceso se hace manualmente, aumenta el riesgo de errores por copiar/pegar, encabezados inconsistentes, formatos distintos o subtotales no deseados. Power Query permite guardar la transformación como un proceso repetible."
            },
            {
              title: "Resultado esperado",
              body:
                "Al terminar el proceso, el usuario debe contar con una sola tabla consolidada, con formatos estandarizados, registros limpios y estructura consistente para análisis posterior."
            }
          ]
        },
        {
          title: "Flujo del proceso de preparación",
          summary: "Preparar origen, combinar archivos, transformar columnas y validar resultados.",
          durationMinutes: 45,
          blocks: [
            {
              title: "Flujo general",
              body:
                "El flujo recomendado es: 1. Preparación del origen. 2. Combinar y cargar. 3. Transformar. 4. Validar. Este orden ayuda a separar captura, limpieza, transformación y control de calidad."
            },
            {
              title: "Preparación del origen",
              body:
                "Los archivos CSV deben estar organizados en carpetas por temática y período. La carpeta debe contener archivos con la misma estructura, mismos encabezados y sin filas adicionales antes del encabezado."
            },
            {
              title: "Transformación",
              body:
                "Durante la transformación se pueden estandarizar fechas, textos, montos y nombres de columnas. También se pueden eliminar registros innecesarios o errores de origen antes de cargar la tabla final."
            },
            {
              title: "Validación",
              body:
                "Antes de usar la tabla consolidada, valida número de archivos integrados, encabezados, conteo de registros, formatos de fecha, montos y ausencia de subtotales manuales."
            }
          ]
        },
        {
          title: "Actualización periódica y buenas prácticas",
          summary: "Cómo mantener un proceso reutilizable cuando llegan nuevos archivos.",
          durationMinutes: 40,
          blocks: [
            {
              title: "Teoría",
              body:
                "Una ventaja central de Power Query es que la transformación queda guardada como proceso. Cuando se agregan nuevos archivos con la misma estructura, la consulta puede actualizarse sin rehacer pasos manuales."
            },
            {
              title: "Buenas prácticas",
              body:
                "No modificar manualmente los CSV originales. Mantener estructura estándar desde el origen. Usar carpetas por temática y período. Nombrar correctamente la consulta. Documentar cualquier cambio en el origen."
            },
            {
              title: "Riesgos comunes",
              body:
                "La calidad del resultado depende de la estructura del origen. Si aparecen encabezados distintos, filas previas al encabezado, subtotales manuales o columnas con tipos mezclados, la actualización puede producir resultados incorrectos."
            },
            {
              title: "Checklist",
              body:
                "Antes de actualizar: 1. Verifica que todos los CSV pertenecen al mismo período o temática. 2. Revisa encabezados. 3. Confirma que no hay subtotales. 4. Actualiza consulta. 5. Compara conteos contra archivos origen."
            }
          ]
        },
        {
          title: "Caso práctico con archivos CFE-DWH",
          summary: "Ejercicio guiado para consolidar archivos descargados desde CFE-DWH.",
          durationMinutes: 50,
          blocks: [
            {
              title: "Escenario",
              body:
                "Se cuenta con varios archivos CSV descargados desde CFE-DWH. Cada archivo contiene información de un período o vista específica. El objetivo es integrarlos en una tabla única para análisis."
            },
            {
              title: "Actividad",
              body:
                "1. Coloca los CSV en una carpeta de trabajo. 2. Importa desde carpeta con Power Query. 3. Combina los archivos. 4. Revisa encabezados. 5. Estandariza tipos de datos. 6. Elimina registros no válidos. 7. Carga la tabla consolidada."
            },
            {
              title: "Criterios de éxito",
              body:
                "El ejercicio es correcto si la tabla final conserva todos los registros esperados, no contiene filas de subtotal, mantiene encabezados consistentes y puede actualizarse al agregar un nuevo CSV de la misma estructura."
            }
          ]
        }
      ]
    },
    {
      title: "Parámetros de ofertas a nivel unidad",
      summary: "Configuración de parámetros que ajustan el cálculo de ofertas según unidad, sistema, combustible, AGC y arranque.",
      lessons: [
        {
          title: "Propósito de los parámetros",
          summary: "Entender por qué existen parámetros de oferta y cómo afectan el cálculo.",
          durationMinutes: 35,
          blocks: [
            {
              title: "Teoría",
              body:
                "El sistema utiliza parámetros a distintos niveles para definir comportamiento de cálculo, visualización y operación. En ofertas a nivel unidad, los parámetros permiten adaptar el cálculo a las condiciones específicas de cada unidad."
            },
            {
              title: "Ejemplos de uso",
              body:
                "Un parámetro puede definir el sistema de trabajo, como SIN o BCA. Otros pueden definir combustible de operación, tipo de arranque, comportamiento de ciclo combinado o forma de aplicar AGC."
            },
            {
              title: "Idea clave",
              body:
                "Los parámetros no son datos decorativos. Cambian la lógica del cálculo. Por eso deben revisarse antes de interpretar resultados de oferta."
            }
          ]
        },
        {
          title: "Modo, fuelmix dashboard y AGC",
          summary: "Parámetros que dependen del tablero de insumos ofertas.",
          durationMinutes: 50,
          blocks: [
            {
              title: "Modo",
              body:
                "Cuando una unidad de ciclo combinado usa modo Horario, el detalle de operación se define por hora en el tablero de insumos ofertas. Esto permite que el comportamiento cambie dentro del día."
            },
            {
              title: "Oferta combustible",
              body:
                "Si el parámetro oferta combustible usa Fuelmix dashboard, la mezcla de combustibles se toma del tablero de insumos ofertas. Esto permite reflejar una mezcla horaria o configurada fuera del parámetro general."
            },
            {
              title: "AGC",
              body:
                "AGC es fundamental para unidades que participan en control automático de generación. Si se selecciona Sí, considera todas las horas en AGC. Si se selecciona NO, no considera ninguna. Si se selecciona Horario, revisa el tablero de insumos ofertas para identificar qué horas aplican."
            },
            {
              title: "Validación",
              body:
                "Cuando un resultado depende de Modo, Fuelmix dashboard o AGC, valida el parámetro y también el tablero de insumos ofertas. El parámetro puede indicar que la definición final está por hora."
            }
          ]
        },
        {
          title: "Parámetros de arranque",
          summary: "Arranque horas y arranque costo como controles de flexibilidad del cálculo.",
          durationMinutes: 45,
          blocks: [
            {
              title: "Arranque horas",
              body:
                "El parámetro arranque horas permite elegir qué precio usar en el cálculo de arranque. Si se selecciona Estándar, para gas toma el precio de la hora 10; para líquidos es irrelevante. La otra opción permite tomar la hora 1."
            },
            {
              title: "Interpretación",
              body:
                "Este parámetro da flexibilidad para usar el precio que mejor represente la oferta. En unidades con gas, la elección de hora puede impactar directamente el costo de arranque."
            },
            {
              title: "Arranque costo",
              body:
                "El parámetro arranque costo permite omitir el cálculo de costo de arranque para unidades que normalmente CENACE no despacha cuando se tienen programadas pruebas. La intención es aumentar la posibilidad de asignación en esa situación."
            },
            {
              title: "Criterio de revisión",
              body:
                "Antes de justificar un costo de arranque alto o bajo, revisa: tipo de arranque, precio horario usado, combustible aplicable y si el parámetro arranque costo está omitiendo el cálculo."
            }
          ]
        },
        {
          title: "Potencia mínima y mezcla de combustibles",
          summary: "Uso de mezcla específica para costo de operación a potencia mínima.",
          durationMinutes: 45,
          blocks: [
            {
              title: "Teoría",
              body:
                "El parámetro potencia mínima se creó para casos donde el costo de operación a potencia mínima puede requerir una mezcla o combustible diferente al de operación normal."
            },
            {
              title: "Tablero de insumos ofertas",
              body:
                "Para el modo Horario, el tablero de insumos ofertas incluye una sección específica de mezcla de combustibles para costo a potencia mínima. Esta sección permite definir el comportamiento por hora."
            },
            {
              title: "Ejemplo",
              body:
                "Una unidad de ciclo combinado puede operar con una mezcla de combustibles para su condición normal, pero requerir otra mezcla al evaluar costo a potencia mínima. El parámetro permite reflejar esa diferencia en el cálculo."
            },
            {
              title: "Validación",
              body:
                "Si el costo a potencia mínima no parece consistente con el costo de operación, revisa si existe mezcla específica en el tablero y si el parámetro potencia mínima está activando esa lógica."
            }
          ]
        }
      ]
    },
    {
      title: "Caso práctico",
      summary: "Aplicación completa con unidad 03VDR-PM1 y revisión de resultados.",
      lessons: [
        {
          title: "Caso 03VDR-PM1",
          summary: "Ejercicio integral para preparar una oferta y validar sus resultados.",
          durationMinutes: 60,
          blocks: [
            {
              title: "Escenario",
              body:
                "Usa la unidad 03VDR-PM1 para construir una oferta de venta por unidad. Captura límites, rampas, combustible, costos variables, tarifas y parámetros de servicios conexos."
            },
            {
              title: "Método de trabajo",
              body:
                "Trabaja en orden: primero valida datos de entrada, luego calcula energía incremental, después capacidades de servicios conexos, posteriormente precios y finalmente revisa consistencia. Separar esas etapas reduce errores y facilita explicar el resultado."
            },
            {
              title: "Actividad",
              body:
                "1. Calcula MWincr.\n2. Calcula el precio incremental para diez escalones.\n3. Calcula MWRRS, MWRR10m, MWRNR10m, MWRRSup y MWRNRSup.\n4. Calcula costo de arranque.\n5. Documenta los supuestos usados."
            },
            {
              title: "Criterios de revisión",
              body:
                "El resultado es aceptable si cada valor puede rastrearse a su fórmula, cada fórmula usa los datos horarios correctos y las capacidades respetan mínimos, máximos y rampas."
            },
            {
              title: "Preguntas de cierre",
              body:
                "1. Qué restricción limitó cada servicio conexo?\n2. El precio incremental crece de forma consistente?\n3. Los costos de arranque usan el estado correcto?\n4. La evidencia permite reconstruir el cálculo sin depender de memoria del analista?"
            }
          ]
        }
      ]
    }
  ];

  for (const [moduleIndex, moduleData] of courseBlueprint.entries()) {
    const existingModule = await findCourseModule(course.id, moduleData.title);

    const module = existingModule
      ? await prisma.courseModule.update({
          where: { id: existingModule.id },
          data: {
            title: moduleData.title,
            summary: moduleData.summary,
            position: moduleIndex + 1,
            deletedAt: null
          }
        })
      : await prisma.courseModule.create({
          data: {
            courseId: course.id,
            title: moduleData.title,
            summary: moduleData.summary,
            position: moduleIndex + 1
          }
        });

    for (const [lessonIndex, lessonData] of moduleData.lessons.entries()) {
      const existingLesson = await findLesson(module.id, lessonData.title);

      const lesson = existingLesson
        ? await prisma.lesson.update({
            where: { id: existingLesson.id },
            data: {
              title: lessonData.title,
              summary: lessonData.summary,
              durationMinutes: lessonData.durationMinutes,
              position: lessonIndex + 1,
              status: "published",
              deletedAt: null
            }
          })
        : await prisma.lesson.create({
            data: {
              moduleId: module.id,
              title: lessonData.title,
              summary: lessonData.summary,
              durationMinutes: lessonData.durationMinutes,
              position: lessonIndex + 1,
              status: "published"
            }
          });

      for (const [blockIndex, blockData] of lessonData.blocks.entries()) {
        const existingBlock = await findContentBlock(lesson.id, blockData.title);

        if (existingBlock) {
          await prisma.contentBlock.update({
            where: { id: existingBlock.id },
            data: {
              title: blockData.title,
              body: blockData.body,
              type: "note",
              position: blockIndex + 1
            }
          });
        } else {
          await prisma.contentBlock.create({
            data: {
              lessonId: lesson.id,
              type: "note",
              title: blockData.title,
              body: blockData.body,
              position: blockIndex + 1
            }
          });
        }
      }

      await upsertExpertBlocks(lesson, moduleData.title, lessonData.title, lessonData.blocks.length);
      await upsertLessonScript(lesson, instructor.id, moduleData.title, lessonData.title, lessonData.durationMinutes);
      await linkSuggestedResources(lesson, reusableResources);
    }

    await prisma.lesson.updateMany({
      where: {
        moduleId: module.id,
        title: { startsWith: "Lección " },
        NOT: { title: { in: moduleData.lessons.map((lesson) => lesson.title) } }
      },
      data: { deletedAt: new Date() }
    });
  }

  await seedAssessment(course.id);
}

async function seedAssessment(courseId) {
  const bank = await prisma.questionBank.upsert({
    where: { id: "00000000-0000-4000-8000-000000000001" },
    update: {
      courseId,
      name: "Banco Módulo Ofertas",
      category: "Operación comercial",
      topic: "Ofertas de venta por unidad"
    },
    create: {
      id: "00000000-0000-4000-8000-000000000001",
      courseId,
      name: "Banco Módulo Ofertas",
      category: "Operación comercial",
      topic: "Ofertas de venta por unidad"
    }
  });

  const questions = [
    {
      type: "multiple_choice",
      topic: "Power Query",
      prompt: "Cuál es el objetivo principal de usar Power Query con archivos CFE-DWH?",
      explanation: "Power Query permite consolidar, transformar y validar archivos CSV en una tabla lista para análisis.",
      options: [
        ["Modificar manualmente cada CSV original", false],
        ["Consolidar y transformar archivos en una tabla estructurada", true],
        ["Sustituir los parámetros de oferta", false],
        ["Calcular automáticamente el PML", false]
      ]
    },
    {
      type: "true_false",
      topic: "Power Query",
      prompt: "Power Query modifica los archivos CSV originales durante la transformación.",
      explanation: "Power Query conserva los archivos originales; la transformación queda como proceso.",
      options: [["Verdadero", false], ["Falso", true]]
    },
    {
      type: "multiple_choice",
      topic: "Power Query",
      prompt: "Qué validación debe hacerse antes de actualizar una consulta basada en carpeta?",
      explanation: "Los archivos deben conservar estructura, encabezados y no incluir filas adicionales o subtotales manuales.",
      options: [
        ["Qué los CSV tengan encabezados consistentes", true],
        ["Qué cada archivo tenga macros", false],
        ["Qué los archivos estén en PDF", false],
        ["Qué no existan fechas", false]
      ]
    },
    {
      type: "numeric",
      topic: "Precio incremental",
      prompt: "Si Limmin = 80 y Limmax = 180, cuál es MWincr al dividir en 10 escalones?",
      explanation: "MWincr = (180 - 80) / 10 = 10.",
      options: [["10", true]]
    },
    {
      type: "multiple_choice",
      topic: "Precio incremental",
      prompt: "Qué representa el precio incremental dentro de la oferta?",
      explanation: "Representa una señal económica por bloque adicional dentro del rango operativo.",
      options: [
        ["El costo total anual de la unidad", false],
        ["El costo de entregar energía adicional en un escalón", true],
        ["La capacidad máxima de AGC", false],
        ["El precio fijo de arranque", false]
      ]
    },
    {
      type: "true_false",
      topic: "Precio incremental",
      prompt: "La curva de oferta deberia revisarse si los precios bajan o saltan sin explicación.",
      explanation: "Cambios abruptos pueden indicar errores de captura, coeficientes, combustible o tarifas.",
      options: [["Verdadero", true], ["Falso", false]]
    },
    {
      type: "multiple_choice",
      topic: "Servicios conexos",
      prompt: "En la fórmula MWRR10m = min(RampaIncremental*10, Limmax-Limmin, RR10mmax), qué expresa el uso de min()?",
      explanation: "La capacidad queda limitada por la restricción más exigente.",
      options: [
        ["Qué se toma siempre la rampa mayor", false],
        ["Qué se toma la restricción más limitante", true],
        ["Qué se ignora el máximo permitido", false],
        ["Qué Limmin no importa", false]
      ]
    },
    {
      type: "numeric",
      topic: "Servicios conexos",
      prompt: "Si RampaIncremental = 4, Limmax-Limmin = 100 y RR10mmax = 35, cuál es MWRR10m?",
      explanation: "min(40, 100, 35) = 35.",
      options: [["35", true]]
    },
    {
      type: "multiple_choice",
      topic: "AGC",
      prompt: "Qué significa seleccionar AGC = Horario?",
      explanation: "El sistema revisa en el tablero de insumos ofertas qué horas tienen AGC asignado.",
      options: [
        ["Todas las horas se consideran en AGC", false],
        ["Ninguna hora se considera en AGC", false],
        ["Se revisa el tablero por hora", true],
        ["Se elimina la reserva secundaria", false]
      ]
    },
    {
      type: "true_false",
      topic: "AGC",
      prompt: "La regulación secundaria requiere considerar capacidad simétrica para subir y bajar.",
      explanation: "Por eso la fórmula de RRS puede dividir entre dos.",
      options: [["Verdadero", true], ["Falso", false]]
    },
    {
      type: "multiple_choice",
      topic: "Arranque",
      prompt: "Qué permite el parámetro arranque horas?",
      explanation: "Permite elegir qué precio horario usar para el cálculo de arranque.",
      options: [
        ["Elegir el precio de hora aplicable al arranque", true],
        ["Eliminar siempre el costo de combustible", false],
        ["Cambiar el Limmax", false],
        ["Crear archivos CSV", false]
      ]
    },
    {
      type: "multiple_choice",
      topic: "Arranque",
      prompt: "Para qué sirve el parámetro arranque costo?",
      explanation: "Permite omitir el cálculo de costo de arranque en casos específicos de pruebas programadas.",
      options: [
        ["Omitir el costo de arranque en casos específicos", true],
        ["Duplicar el costo de arranque", false],
        ["Cambiar el sistema de SIN a BCA", false],
        ["Calcular MWincr", false]
      ]
    },
    {
      type: "multiple_choice",
      topic: "Fuelmix",
      prompt: "Si oferta combustible usa Fuelmix dashboard, de dónde toma la mezcla de combustibles?",
      explanation: "La mezcla se toma del tablero de insumos ofertas.",
      options: [
        ["Del tablero de insumos ofertas", true],
        ["De un PDF manual", false],
        ["Del histórico de certificados", false],
        ["Del resultado de Power Query", false]
      ]
    },
    {
      type: "true_false",
      topic: "Potencia mínima",
      prompt: "El parámetro potencia mínima puede activar una mezcla distinta para costo a potencia mínima.",
      explanation: "Se usa para reflejar una mezcla o combustible diferente al de operación normal.",
      options: [["Verdadero", true], ["Falso", false]]
    },
    {
      type: "multiple_choice",
      topic: "Trazabilidad",
      prompt: "Cuáles son los tres elementos mínimos para reconstruir un resultado?",
      explanation: "Dato fuente, transformación aplicada y resultado final.",
      options: [
        ["Usuario, color y fecha", false],
        ["Dato fuente, transformación y resultado final", true],
        ["PDF, macro y gráfica", false],
        ["Limmax, password y certificado", false]
      ]
    }
  ];

  const createdQuestions = [];
  for (const item of questions) {
    let question = await findQuestion(bank.id, item.prompt);
    if (!question) {
      question = await prisma.question.create({
        data: {
          bankId: bank.id,
          type: item.type,
          prompt: formatQuestionPrompt(item.prompt),
          explanation: item.explanation,
          difficulty: "intermediate",
          weight: 1
        }
      });
    } else {
      question = await prisma.question.update({
        where: { id: question.id },
        data: {
          type: item.type,
          prompt: formatQuestionPrompt(item.prompt),
          explanation: item.explanation,
          difficulty: "intermediate",
          weight: 1
        }
      });
    }

    await prisma.questionOption.deleteMany({ where: { questionId: question.id } });
    await prisma.questionOption.createMany({
      data: item.options.map(([labelText, isCorrect], index) => ({
        questionId: question.id,
        labelText,
        isCorrect,
        position: index + 1
      }))
    });
    createdQuestions.push(question);
  }

  let assessment = await findAssessment(courseId, "Evaluación final - Módulo Ofertas");

  if (!assessment) {
    assessment = await prisma.assessment.create({
      data: {
        courseId,
        title: "Evaluación final - Módulo Ofertas",
        description: "Evaluación final sobre Power Query, parámetros de oferta, precio incremental, AGC, arranque y servicios conexos.",
        timeLimitMinutes: 45,
        attemptsLimit: 3,
        passingScore: 80,
        randomization: true
      }
    });
  } else {
    assessment = await prisma.assessment.update({
      where: { id: assessment.id },
      data: {
        title: "Evaluación final - Módulo Ofertas",
        description: "Evaluación final sobre Power Query, parámetros de oferta, precio incremental, AGC, arranque y servicios conexos.",
        timeLimitMinutes: 45,
        attemptsLimit: 3,
        passingScore: 80,
        randomization: true
      }
    });
  }

  for (const [index, question] of createdQuestions.entries()) {
    await prisma.assessmentQuestion.upsert({
      where: {
        assessmentId_questionId: {
          assessmentId: assessment.id,
          questionId: question.id
        }
      },
      update: {
        points: 1,
        position: index + 1
      },
      create: {
        assessmentId: assessment.id,
        questionId: question.id,
        points: 1,
        position: index + 1
      }
    });
  }
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
