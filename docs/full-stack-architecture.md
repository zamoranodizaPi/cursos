# Training Hub Full-Stack Architecture

## Objetivo

Evolucionar de una interfaz estatica con `localStorage` a una base SaaS LMS con backend real, PostgreSQL, autenticacion, roles, cursos, progreso, evaluaciones y certificaciones.

## Estructura objetivo

```text
training-hub/
  frontend/   UI existente conservada
  backend/    API modular Express/Nest-ready
  database/   soporte de esquema, seeds y migraciones
  docker/     orquestacion futura
  shared/     contratos compartidos FE/BE
```

## Arquitectura

```text
┌───────────────────────────────────────┐
│ Frontend                              │
│ Dashboard, Course Studio, Player      │
└───────────────────┬───────────────────┘
                    │ REST JSON + JWT
┌───────────────────▼───────────────────┐
│ Backend API                            │
│ Auth, RBAC, Validation, Swagger        │
├───────────────────┬───────────────────┤
│ Modules           │ Services          │
│ Auth              │ Business Logic    │
│ Courses           │ DTO Validation    │
│ Enrollment        │ Access Rules      │
│ Progress          │                   │
│ Assessments       │                   │
│ Questions         │                   │
│ Certificates      │                   │
└───────────────────┬───────────────────┘
                    │ Prisma ORM
┌───────────────────▼───────────────────┐
│ PostgreSQL                            │
│ Normalized LMS domain schema          │
└───────────────────────────────────────┘
```

## Fases

### Fase 1

- Backend inicial.
- Auth con JWT.
- RBAC.
- Courses API.
- Prisma/Postgres schema.

### Fase 2

- Inscripciones.
- Progreso.
- Integracion frontend API.
- Eliminacion de `localStorage`.

### Fase 3

- Banco de preguntas.
- Motor de evaluaciones.
- Intentos, calificacion y resultados.

### Fase 4

- Certificados.
- Analitica base.
- Auditoria y eventos.
