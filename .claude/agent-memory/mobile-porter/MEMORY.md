# Memoria de mobile-porter

- Aquí se registra una línea por juego: qué comprobaste del patrón móvil de la spec 11 y qué cambiaste, para no repetir auditorías ni decisiones.
- Formato: `AAAA-MM-DD · <id> · touch: <botones activos> · escalado canvas ✅/❌ · puntuación en canvas ✅/❌ · notas`.
- 2026-12-15 · asteroids · touch: up, left, right, a · referencia de la spec 11 · B y ▼ deshabilitados.
- 2026-12-15 · tetris · touch: up, down, left, right, a, b · referencia de la spec 11 · ▲ y B rotan, A caída instantánea.
- 2026-12-15 · arkanoid · touch: left, right · referencia de la spec 11 · sin arrastre del dedo (fuera de alcance).
- 2026-12-15 · snake · touch: up, down, left, right · referencia de la spec 11 · A y B deshabilitados.
- 2026-12-17 · frogger · touch: up, down, left, right · escalado canvas ✅ · puntuación/vidas/nivel en canvas ✅ · sin cambios de código; verificado a 375×812 con Chrome vía CDP (no hay Playwright MCP): 1 keydown no repetido por toque, repeticiones ignoradas por e.repeat; el motor guarda 1 salto pendiente (HOP_MS 120 ms).
