# PCI Training Hub

Base LMS full-stack para capacitacion profesional en energia. El proyecto evoluciono de un prototipo frontend con `localStorage` hacia una arquitectura SaaS modular con backend, PostgreSQL, Prisma, JWT y RBAC.

## Estado Actual

- `frontend/`: UI existente conservada sin romper el diseno.
- `backend/`: API modular con Express, JWT, RBAC, Prisma y Swagger inicial.
- `database/`: espacio para scripts, seeds y soporte de migracion.
- `shared/`: contratos compartidos entre frontend y backend.
- `docs/`: arquitectura, API, schema y curso Modulo Ofertas.

## Docker

Frontend actual:

```powershell
docker compose up --build -d
```

Full-stack preparado:

```powershell
docker compose -f docker-compose.fullstack.yml up --build -d
```

El full-stack requiere instalar dependencias Node dentro de la imagen y generar Prisma Client.

## QA

Con el stack full arriba, ejecuta la prueba rápida de API y permisos:

```powershell
node tools\qa\smoke-api.cjs
```

Prueba visual con Playwright:

```powershell
npm.cmd install
npm.cmd run qa:visual
```

Documentación completa:

- `tools/qa/README.md`
- `docs/qa-plan.md`

## Endpoints Iniciales

- `POST /auth/register`
- `POST /auth/login`
- `POST /auth/refresh`
- `GET /courses`
- `POST /courses`
- `GET /courses/:id`
- `PUT /courses/:id`
- `POST /courses/:id/enroll` placeholder fase 2
- `POST /progress/update` placeholder fase 2
- `POST /assessments/start` placeholder fase 3
- `GET /questions` placeholder fase 3

## Fases

### Fase 1

Backend, autenticacion, roles, schema PostgreSQL y Courses API.

### Fase 2

Inscripciones, progreso y reemplazo de `localStorage` por API.

### Fase 3

Banco de preguntas y motor de evaluaciones.

### Fase 4

Certificados, analitica y auditoria.
