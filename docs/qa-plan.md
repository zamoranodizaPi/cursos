# Plan QA Training Hub

Este plan nace de la auditoría técnica realizada sobre el stack Docker local el 2026-06-11.

## Estado Actual

La capa API pasó una batería inicial de smoke tests sobre flujos críticos:

- Autenticación.
- Roles y permisos.
- Cursos e inscripciones.
- Progreso.
- Notas.
- Recursos.
- Banco de preguntas.
- Evaluaciones.
- Sesiones en vivo.
- Analítica.
- Certificados.

El riesgo principal ya no está en permisos o persistencia básica, sino en regresiones de experiencia visual, estados UI complejos y falta de pruebas repetibles en CI.

## Fase 1: Smoke Test API

Objetivo: detectar regresiones funcionales de alto impacto en menos de un minuto.

Incluye:

- Script `tools/qa/smoke-api.cjs`.
- Ejecución local contra `http://localhost:3000`.
- Validación de permisos por rol.
- Confirmación de que las evaluaciones no exponen claves correctas al participante.
- Validación de sesiones en vivo y exportaciones.

Criterio de salida:

- `0 FAIL`.
- El script puede correrse antes de cada entrega funcional.

## Fase 2: QA Visual Con Playwright

Objetivo: detectar controles encimados, espacios desperdiciados y regresiones visuales.

Estado: implementado como primera versión en `tools/qa/visual/layout.spec.cjs`.

Pantallas mínimas:

- Login.
- Inicio del participante.
- Player de lección.
- Evaluación en curso.
- Resultado de evaluación.
- Vista instructor.
- Sesión en vivo.
- Biblioteca de recursos.
- Banco de preguntas.

Viewports:

- `1366x768`.
- `1440x900`.
- `1920x1080`.
- `1280x800`.

Validaciones:

- No hay scroll doble en evaluación.
- El header no tapa títulos.
- Botones no se enciman.
- Menús flotantes no quedan abiertos al cambiar de vista.
- La barra de progreso muestra valores reales.
- La ruta de aprendizaje se actualiza con el estado del curso.

Hallazgos actuales de la primera corrida:

- Participante y administrador pasan en los viewports probados.
- Instructor falla en editor/player por problemas reales de proporción.
- El selector de lección destino en recursos recorta texto largo.
- La barra/panel de modo clase del instructor encierra controles y links en un espacio demasiado estrecho.
- En `1280x800` algunos botones del editor de curso quedan con texto recortado.

Acción recomendada:

- Rediseñar el bloque `modo clase` como barra de control responsive.
- Convertir el selector de lección destino a control de búsqueda/combobox ancho.
- Revisar botón `Editar curso` en layouts compactos.
- Reejecutar `npm.cmd run qa:visual` hasta tener `0 FAIL`.

## Fase 3: Pruebas De Evaluación

Objetivo: endurecer el motor de evaluación presencial/certificación.

Casos:

- Intento nuevo.
- Intento expirado.
- Intento enviado.
- Reapertura por instructor.
- Intento extra otorgado.
- Evento sospechoso.
- Límite de eventos sospechosos.
- Participante sin inscripción.
- Participante con inscripción completada.
- Admin sin límite de intentos.

Criterio de salida:

- El participante nunca ve claves correctas después del intento.
- El instructor sí puede revisar trazabilidad.
- Los estados `in_progress`, `submitted`, `expired`, `suspicious` y `voided` se comportan sin ambigüedad.

## Fase 4: Pruebas De Datos Y Limpieza

Objetivo: evitar contaminación por datos QA.

Acciones:

- Marcar todos los datos de prueba con prefijo `QA Smoke`.
- Agregar endpoint o script administrativo de limpieza.
- Separar ambiente demo de ambiente capacitación real.
- Evitar que el seed reinicie contenido operativo por accidente.

## Fase 5: CI Local Y Pre-Entrega

Objetivo: tener una rutina estable antes de mostrar cambios.

Comandos esperados:

```powershell
docker compose -f docker-compose.fullstack.yml up --build -d
node tools\qa\smoke-api.cjs
```

Pendiente recomendado:

- Agregar etapa Docker o script para correr `npm run build` del backend sin entrar al contenedor runtime.
- Agregar lint/format.
- Agregar Playwright cuando se permita instalar dependencias.

## Hallazgos A Vigilar

- El frontend usa varios `alert` y `confirm`; conviene migrarlos a modales del producto.
- Hay uso amplio de `innerHTML`; se debe mantener escape explícito para todo contenido de usuario.
- Existen estados en `localStorage`; son útiles como fallback, pero el backend debe ser la fuente principal.
- La CSS tiene muchas zonas con `fixed`, `sticky`, `overflow` y grids densos; requiere regresión visual.
- El contenedor runtime del backend no trae TypeScript, correcto para producción, pero no ideal para QA manual.

## Próxima Fase Recomendada

Implementar QA visual con Playwright y capturas por rol. Esa fase atacará directamente los problemas que más has detectado: controles encimados, espacios mal aprovechados, navegación poco clara y estados visuales congelados.
