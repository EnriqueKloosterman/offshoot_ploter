# Pendientes de PlotWeaver

Origen: revisión de código del 2026-12-08. Los puntos 1 a 3 de seguridad (`resetLink`, seed por defecto, `JWT_SECRET`) ya están resueltos y con tests.

## Seguridad
- [ ] **Subida de SVG sin sanitizar** (`server/src/routes/uploadRoutes.ts`). Quitar SVG de la lista permitida o sanitizarlo. Validar también el contenido real del archivo, no solo la extensión.
- [ ] **Auth sin validación Zod ni rate limit propio.** Aplicar a `register`, `login`, `forgot-password` y `reset-password`, con un límite más estricto para login. Exigir un mínimo de contraseña también en `register`.
- [ ] **Token de reset guardado en claro.** Guardar su hash en la base de datos.
- [ ] **Token JWT en `localStorage`.** Valorar cookie httpOnly (opcional, más esfuerzo).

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
- [ ] **Archivos compilados junto al código fuente.** Los `.d.ts.map` conviven con los `.ts`. Configurar un `outDir` separado y evitar el `Remove-Item` manual antes de los tests.
- [ ] **Simplificar los `if (!authReq.user)`** repetidos en los controllers, con un helper o un router tipado.
- [ ] **Quitar `.agents/skills/` del repo.** Hay cientos de archivos duplicados en la raíz y en `client/`. Añadirlos al `.gitignore`.
- [ ] **Dividir archivos grandes.** `InkStudioView.tsx` (774 líneas) y `CanvasArea.tsx` (640) pueden separarse en hooks y subcomponentes.

## Estado del repositorio
- Hay cambios sin commit: `server/` (auth, `app.ts`, seed, `.env.example`, tests nuevos) y `.gitignore`.

## Orden sugerido
1. SVG
2. Rate limit y validación de auth
3. IDs
4. Concurrencia del PUT
