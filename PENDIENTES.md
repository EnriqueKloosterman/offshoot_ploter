# Pendientes de PlotWeaver

Origen: revisión de código del 2026-12-08. Los puntos 1 a 3 de seguridad (`resetLink`, seed por defecto, `JWT_SECRET`) ya están resueltos y con tests.

## Seguridad
- [x] **Subida de SVG sin sanitizar.** Hecho: SVG prohibido, verificación de firma de imagen (`verifyImageContent`) y SVG antiguos servidos sin scripts. Pendiente de commit.
- [x] **Auth sin validación Zod ni rate limit propio.** Hecho: esquemas Zod en las 4 rutas, límites en `middleware/rateLimiters.ts` (login 10 fallos/15 min, register 10/h, reset 5/h) y mínimo de 6 en `register`. Pendiente de commit. Enunciado original: Aplicar a `register`, `login`, `forgot-password` y `reset-password`, con un límite más estricto para login. Exigir un mínimo de contraseña también en `register`.
- [x] **Token de reset guardado en claro.** Hecho: se guarda el SHA-256; los enlaces emitidos antes del cambio dejan de valer. Pendiente de commit.
- [x] **Token JWT en `localStorage`.** Hecho: cookie httpOnly `plotweaver_token` (SameSite=Lax, `secure` en producción), `POST /api/auth/logout`, comprobación de `Origin` contra CSRF (`middleware/csrf.ts`) y cliente con `credentials: 'include'`. Sin `cookie-parser`. Si cliente y API acaban en sitios distintos en producción habrá que usar `SameSite=None; Secure`. Pendiente de commit.

## Robustez
- [ ] **IDs frágiles.** Cambiar `proj_${Date.now()}` y `auth_${Date.now()}_${Math.random()}` por `crypto.randomUUID()`.
- [ ] **PUT de proyecto sin control de concurrencia.** Con dos pestañas, la última que guarda pisa a la otra. Añadir control optimista con `version` o `lastModified`.
- [ ] **`saveProject` descarta guardados en silencio** si ya hay uno en curso (`client/src/context/ProjectContext.tsx`). Los cambios hechos durante el guardado pueden quedar sin reprogramar.
- [ ] **`Content-Disposition` en exportaciones.** Un título con `"` o saltos de línea rompe la cabecera. Sanitizar el nombre de archivo.
- [ ] **Validación débil del `data` de los nodos.** Hoy es `z.record(z.unknown())` en `server/src/middleware/schemas.ts`.

## Cosas a medias
- [ ] **Recuperación de contraseña en producción.** Ahora no hay forma de resetearla porque no hay servicio de email. Integrar uno (por ejemplo nodemailer). Añade una dependencia: requiere aprobación.
- [ ] **Actualizar `AGENTS.md`.** Dice 134 tests en 12 archivos y ahora son 147 en 13. Documentar también `NODE_ENV=production`, `SEED_PASSWORD` y el comportamiento de `JWT_SECRET`.
- [ ] **Desplegar con `NODE_ENV=production`.** Sin eso no se activan las protecciones de `JWT_SECRET`, seed y `resetLink`.

## Mantenimiento
- [x] **Archivos compilados junto al código fuente.** Hecho: `outDir: dist` y `rootDir: src` en `server/tsconfig.json`, `dist/` ignorado y los `.d.ts.map` viejos borrados. Ya no hace falta el `Remove-Item` antes de los tests.
- [x] **Simplificar los `if (!authReq.user)`** repetidos en los controllers. Hecho: helper `requireUser` en `server/src/middleware/requireUser.ts`, usado en project, snapshot, user, auth (`me`) y los `fetchProject` de AI y export.
- [x] **Quitar `.agents/skills/` del repo.** Hecho: 141 archivos sacados del índice (`.agents/` y `client/.agents/`), `.agents/` en `.gitignore`. Siguen en disco; `skills-lock.json` queda versionado para reinstalarlos.
- [x] **Dividir archivos grandes.** Hecho. `InkStudioView.tsx` 774 → 484 líneas (hook `useInkPlayer` con tests y subcomponentes `InkPlayerPanel`, `InkNodeSidebar`, `InkDiagnosticsPanel`). `CanvasArea.tsx` 640 → 367 (estado único `activeView`, `CanvasToolbar`, `CanvasActiveView`, `useCanvasShortcuts` y conversores en `canvasFlow.ts`, todo con tests). Si se quiere seguir: extraer de `InkStudioView` el editor CodeMirror y el autoguardado a un hook, y de `CanvasArea` la sincronización de nodos/aristas con el proyecto.

## Funcionalidades nuevas
Ordenadas por prioridad sugerida. Antes de empezar cada una, comprobar qué cubren ya `StoryBibleView` y `StoryFlowView`.

- [ ] **1. Plantillas de estructura (opcionales).** Tres actos, viaje del héroe, Save the Cat, etc. Al crear un proyecto el autor elige: **proyecto en blanco** (opción por defecto) o una plantilla que precarga capítulos y beats. Nunca se impone. Valorar también aplicarla a un proyecto ya existente, sin pisar su contenido.
- [ ] **2. Estado y progreso de la escritura.** Estado por escena o capítulo (idea, borrador, revisado, final) con colores en el lienzo y en el esquema. Objetivos de palabras por capítulo y contador diario con racha.
- [ ] **3. Comparar snapshots.** Diff entre dos versiones, o entre una versión y el estado actual, antes de restaurar.
- [ ] **4. Matriz personajes × capítulos.** Vista de quién aparece dónde, a partir de `characterTags`. Detecta personajes que desaparecen y muestra el arco de cada uno.
- [ ] **5. Búsqueda y reemplazo global.** En manuscrito, notas y Ink. La búsqueda actual solo atenúa nodos en el lienzo.
- [ ] **6. Mundo y lugares.** Fichas de localizaciones, objetos y facciones, enlazables a escenas como los personajes.
- [ ] **7. Línea temporal en tiempo de la historia.** Fechas internas y vista por época, independiente del orden de los capítulos (flashbacks, varias líneas).
- [ ] **8. IA más contextual.** Continuar o reescribir un párrafo desde el editor, con el tono de cada personaje. Respuestas en streaming. Revisión de continuidad apoyada en fichas de personajes y lugares.
- [ ] **9. Validación de la historia interactiva (Ink).** Ramas inalcanzables, finales sin salida y variables nunca usadas. El compilador solo detecta errores de sintaxis.
- [ ] **10. Importar manuscritos.** Markdown, DOCX y Fountain, para completar el ciclo con la exportación.

### Ideas a más largo plazo
- [ ] Compartir en solo lectura con enlace para beta-lectores, con comentarios por capítulo.
- [ ] Modo concentración en el editor (máquina de escribir, ocultar paneles).
- [ ] Tablero de referencias: imágenes y notas sueltas por proyecto.

## Estado del repositorio
- Hay cambios sin commit: la división de `CanvasArea.tsx` y este archivo.

## Orden sugerido (técnico)
1. Rate limit y validación de auth
2. IDs
3. Concurrencia del PUT
