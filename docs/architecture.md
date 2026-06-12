# Arquitectura del Sistema

Training Hub esta pensado como un LMS modular, con una experiencia visual de SaaS profesional y una arquitectura preparada para crecer hacia cursos en linea, pagos, multi-instructor y multi-tenant.

## Diagrama General

```text
┌────────────────────────────────────────────────────────────┐
│                      Web App / Dashboard                   │
│  Dashboard, Course Player, Instructor Studio, Analytics    │
└─────────────────────────────┬──────────────────────────────┘
                              │ HTTPS / JSON
┌─────────────────────────────▼──────────────────────────────┐
│                          API Layer                         │
│  Auth, RBAC, Validation, Rate Limits, Audit, Versioning     │
└──────────────┬──────────────┬──────────────┬───────────────┘
               │              │              │
┌──────────────▼───┐ ┌────────▼──────┐ ┌─────▼──────────────┐
│ Course Service   │ │ Learning Svc  │ │ Assessment Service │
│ Courses, modules │ │ enrollments,  │ │ banks, questions,  │
│ lessons, content │ │ progress      │ │ attempts, scoring  │
└──────────────┬───┘ └────────┬──────┘ └─────┬──────────────┘
               │              │              │
┌──────────────▼───┐ ┌────────▼──────┐ ┌─────▼──────────────┐
│ Analytics Svc    │ │ Certificate   │ │ Notification Svc   │
│ events, reports  │ │ PDF, verify   │ │ email, reminders   │
└──────────────┬───┘ └────────┬──────┘ └─────┬──────────────┘
               │              │              │
┌──────────────▼──────────────▼──────────────▼───────────────┐
│                    Relational Database                     │
│ Users, Courses, Lessons, Progress, Questions, Attempts     │
└─────────────────────────────┬──────────────────────────────┘
                              │
┌─────────────────────────────▼──────────────────────────────┐
│                     Object/File Storage                    │
│ PDFs, videos, certificates, attachments, resources          │
└────────────────────────────────────────────────────────────┘
```

## Servicios

### Course Service

Responsable de cursos, modulos, lecciones y bloques de contenido. No contiene preguntas directamente; solo referencia evaluaciones cuando una leccion o curso las requiere.

### Learning Service

Controla inscripciones, avance, reanudacion de curso, notas del alumno, recursos vistos y trazabilidad de aprendizaje.

### Assessment Service

Motor de evaluaciones con banco de preguntas independiente, seleccion aleatoria, intentos, tiempo limite, calificacion ponderada y retroalimentacion.

### Analytics Service

Consolida eventos para paneles de instructor y administrador: avance, aprobacion, preguntas falladas, tiempo por leccion y tendencias de desempeno.

### Certification Service

Genera certificados al cumplir criterios de aprobacion, asigna identificador unico y prepara una URL verificable para futuras versiones.

## Principios

- El curso no almacena preguntas de forma directa; las consume desde bancos reutilizables.
- La experiencia del alumno se separa de la administracion del contenido.
- Las analiticas se alimentan desde eventos, no desde consultas rigidas de pantalla.
- El diseno permite agregar multi-tenant sin reescribir el dominio.
