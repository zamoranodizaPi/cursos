import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  console.log("Use seed.mjs as the production/local seed source.");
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

async function legacyMain() {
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

  const course = await prisma.course.upsert({
    where: { slug: "modulo-ofertas" },
    update: {},
    create: {
      title: "Modulo Ofertas",
      slug: "modulo-ofertas",
      description:
        "Entrenamiento profesional para preparar, validar y explicar ofertas de venta por unidad con criterios de mercado, trazabilidad y soporte tecnico.",
      category: "Operacion comercial",
      difficulty: "intermediate",
      durationMinutes: 360,
      status: "published",
      instructorId: instructor.id
    }
  });

  const moduleTitles = [
    "Fundamentos de ofertas de venta",
    "Precio incremental $/MWh",
    "Servicios conexos MW",
    "Costos de arranque",
    "Precios de servicios conexos",
    "Caso practico"
  ];

  for (const [index, title] of moduleTitles.entries()) {
    const module = await prisma.courseModule.create({
      data: {
        courseId: course.id,
        title,
        summary: "Modulo base generado desde la documentacion de ofertas.",
        position: index + 1
      }
    });

    await prisma.lesson.create({
      data: {
        moduleId: module.id,
        title: `Leccion ${index + 1}: ${title}`,
        summary: "Contenido inicial para capacitacion presencial y futura modalidad asincrona.",
        durationMinutes: 45,
        position: 1,
        status: "published",
        contentBlocks: {
          create: {
            type: "note",
            title: "Resumen tecnico",
            body: "Contenido base listo para reemplazarse por bloques editables desde Course Studio.",
            position: 1
          }
        }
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
