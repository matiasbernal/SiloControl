# Aleph Hackathon Rosario 2026: agro

Proyecto para el hackathon de Aleph en Rosario (organiza Crecimiento). Tema: tecnología aplicada al agro.
Idioma de trabajo: español rioplatense (código e identificadores en inglés).

## Datos del evento (verificados el 27/11/2026, pueden cambiar)
- **Fecha:** sábado 28/11/2026. Sede: UAI, Av. Carlos Pellegrini 1620, Rosario. Híbrido: al menos 1 integrante presencial.
- **Agenda:** 9:00 check-in · 10:00 bienvenida · 10:30 arranca · **18:00 cierre de entregas en Hacki** · ~18:40/19:00 pitches en vivo ante jurado · 19:50 ganadores.
- **Tracks:** `Logística` (granos, hacienda, leche, insumos; caminos rurales, puerto, fletes, acopio) · `Finanzas` (cobros, financiamiento, coberturas, acuerdos) · `General` (trazabilidad, clima, gestión de campo, etc.).
- **Premio:** pozo de 300 USD + mentoría de Crecimiento. Criterios de jurado no publicados.
- **Entrega:** subir a Hacki con link a repo, prototipo o página (hardware: fotos o video corto). Pitch en vivo.
- **Reglas:** equipos de hasta 4. Sin tecnología obligatoria; se permiten APIs públicas y asistentes de IA. **Solo cuenta lo hecho durante el hackathon** → no escribir código del producto antes de las 10:30 del sábado.

## Cómo trabajamos el día del hackathon
- El tiempo es el recurso escaso (~7,5 h). Priorizar una **demo que funcione de punta a punta** sobre la cobertura de features.
- Cortar el alcance agresivamente; usar datos mock o cacheados si una API externa falla o tarda.
- Hito de **deploy a las 15:00** (aunque sea feo) y **feature freeze a las 17:00**. 17:00–18:00: README, pulir demo y entrega.
- Commits chicos y frecuentes; push a GitHub seguido (repo público para la entrega).
- Antes de terminar cada paso, verificar que corre (abrir en el browser, probar el flujo de la demo).

## Stack por defecto (salvo que la idea pida otra cosa)
- Web: Next.js + TypeScript + Tailwind, deploy en Vercel (o un HTML estático simple si alcanza).
- Datos y ML: Python (FastAPI si hace falta API).
- IA: Claude API (`claude-opus-5-5` / `claude-sonnet-5-5`; `claude-haiku-5-5` para tareas baratas y rápidas).
- Mapas: Leaflet + OpenStreetMap.
- Herramientas instaladas: git, gh (logueado), node 24, npm, python 3.14, docker. No instalados: pnpm, uv, vercel CLI.

## Material de referencia
- [docs/ideas.md](docs/ideas.md): banco de ideas por track.
- [docs/datos.md](docs/datos.md): fuentes de datos y APIs del agro argentino.
- [docs/checklist.md](docs/checklist.md): checklist para el día y plantilla del pitch.
