# QA Smoke Tests

Pruebas rápidas para validar que Training Hub sigue funcionando después de cambios de backend, frontend o datos semilla.

## Requisito

El stack full debe estar arriba:

```powershell
docker compose -f docker-compose.fullstack.yml up -d
```

## Ejecutar

Desde la raíz del repositorio:

```powershell
node tools\qa\smoke-api.cjs
```

## E2E De Revalidacion De Intentos

Valida el caso presencial completo: un participante agota intentos, el instructor otorga excepcion y el participante puede retomar o iniciar nuevamente.

```powershell
npm.cmd run qa:revalidation
```

Este flujo crea datos QA aislados:

- Participante temporal.
- Pregunta temporal.
- Evaluacion temporal con limite de un intento.
- Intentos, revalidacion, reapertura y anulacion.

Al terminar, el E2E ejecuta limpieza automatica de sus datos QA. Si necesitas conservarlos para inspeccionar una falla:

```powershell
$env:TRAINING_HUB_QA_AUTOCLEAN="false"
npm.cmd run qa:revalidation
```

Tambien puedes usar:

```powershell
node tools\qa\revalidation-e2e.cjs --skip-cleanup
```

Validaciones principales:

- El participante queda bloqueado por `Attempts limit reached`.
- El intento extra permite iniciar nuevamente.
- La reapertura permite retomar el mismo intento con tiempo adicional.
- La anulacion libera capacidad para un nuevo intento.
- La trazabilidad conserva motivo, reapertura y anulacion para el instructor.

## Limpieza De Datos QA

Para ver que borraria la limpieza sin modificar la base:

```powershell
npm.cmd run qa:cleanup:dry
```

Para limpiar datos temporales de pruebas:

```powershell
npm.cmd run qa:cleanup
```

La limpieza corre dentro del contenedor `training-hub-api` y solo elimina datos con prefijos generados por QA:

- Usuarios `qa.revalidacion.*`.
- Evaluaciones `QA ...`.
- Bancos y preguntas `QA ...`.
- Recursos `QA Smoke...`.
- Sesiones en vivo `QA Smoke...`.

No expone endpoints de borrado en la aplicacion.

## QA Visual

Instala dependencias una vez:

```powershell
$env:PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD="1"
npm.cmd install
```

Ejecuta la auditoría visual:

```powershell
npm.cmd run qa:visual
```

Modo con navegador visible:

```powershell
npm.cmd run qa:visual:headed
```

Abrir reporte HTML:

```powershell
npm.cmd run qa:visual:report
```

Por defecto usa Microsoft Edge instalado en el sistema mediante el canal `msedge`. Puedes cambiarlo:

```powershell
$env:TRAINING_HUB_QA_BROWSER_CHANNEL="chrome"
npm.cmd run qa:visual
```

Por defecto apunta a:

```text
http://localhost:3000
```

Puedes cambiar la URL:

```powershell
$env:TRAINING_HUB_API_URL="http://localhost:3000"
node tools\qa\smoke-api.cjs
```

## Modo sin mutaciones

Para validar permisos, login, evaluaciones y consultas sin crear recursos ni sesiones de prueba:

```powershell
$env:TRAINING_HUB_QA_MUTATIONS="false"
node tools\qa\smoke-api.cjs
```

## Qué Cubre

- Salud del backend.
- Login de admin, instructor y participante.
- Permisos por rol.
- Consulta de cursos e inscripciones.
- Banco de preguntas.
- Evaluaciones publicadas.
- Sanitización de respuestas correctas para participantes.
- Inicio de intento por admin y participante.
- Autosave de respuesta y evento de evaluación.
- Persistencia de progreso y notas.
- Recursos del curso.
- Sesión en vivo: inicio, avance, bitácora, exportación y cierre.
- Analítica protegida.
- Certificados del participante.

## Qué Cubre QA Visual

- Login por rol.
- Inicio del participante.
- Player del participante.
- Certificados cuando el módulo está visible.
- Inicio del instructor.
- Sesión en vivo.
- Editor de curso.
- Player del instructor.
- Banco de preguntas.
- Administración de usuarios.
- Analítica.

Viewports:

- `1366x768`.
- `1920x1080`.
- `1280x800`.

Validaciones:

- Sin overflow horizontal.
- Controles visibles dentro del marco horizontal.
- Header sin tapar títulos.
- Controles interactivos sin encimarse.
- Botones, links, inputs y selects sin texto recortado.
- Riesgo controlado de scroll doble.

## Criterio De Éxito

El resultado esperado es:

```text
0 FAIL
```

Los `WARN` son aceptables cuando se ejecuta en modo sin mutaciones o cuando faltan datos opcionales.

En QA visual, un `FAIL` puede significar una regresión real de interfaz. Revisa:

```text
tools/qa/test-results
tools/qa/playwright-report
```

## Usuarios Semilla

```text
admin@traininghub.local
instructor@traininghub.local
luis.mercado@traininghub.local
```

Contraseña:

```text
TrainingHub123!
```
