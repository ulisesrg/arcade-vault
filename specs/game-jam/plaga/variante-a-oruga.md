# SPEC JAM plaga-A — PLAGA: la oruga por casillas

> **Status:** Borrador
> **Depends on:** SPEC 05, SPEC 06, SPEC 07, SPEC 10, SPEC 11
> **Date:** 2026-12-17
> **Objective:** Diseñar PLAGA, un shooter fijo contra un gusano segmentado que desciende por una cuadrícula entre cristales y se parte al recibir disparos, como motor TypeScript con canvas, jugable en `/juegos/plaga/jugar` dentro de `GamePlayer` (añadiendo una entrada al registro de motores), con 3 vidas y su puntuación guardada en Supabase y visible en el leaderboard de `/juegos/plaga` y en `/salon`.

## Por qué existe este spec

Es la primera variante de la jam de PLAGA, un juego del apartado Pendientes de `references/game-suggestions-to-do.md` (SHOOTER, `cyan`, 3 vidas, "insecto segmentado que desciende entre obstáculos y se parte al recibir disparos; evitar nombres y arte de clásicos"). Es un **juego diseñado desde cero**: no hay código ni assets de referencia, así que las reglas, el HUD y el arte se definen aquí. Todo el arte son primitivas del canvas y no hay sonido.

Se toma la mecánica de género (un gusano de varios segmentos recorre filas, baja al chocar y se divide al ser alcanzado) y se evita cualquier copia: título, criatura ("oruga" de segmentos redondos con aspecto de cristal), obstáculos ("cristales" con tres puntos de resistencia), nave del jugador y valores de puntos son propios.

Esta variante es la **clásica por casillas**: el gusano y sus refuerzos avanzan **por pasos de una casilla** (como la víbora de la spec 10), mientras que el jugador y los disparos se mueven con `dt` continuo (como Asteroids). El jugador se mueve en las cuatro direcciones dentro de una zona inferior y **puede morir por contacto** con el gusano, que a su vez entra en esa zona y rebota en ella. Se pierde por quedarse sin vidas y se gana al superar el nivel 8.

Entra como **entrada nueva** `plaga` en `games` (`sort_order = 5`: tras `frogger = 4`). El motor tiene la forma de la spec 05 con un canvas de 800×600 y los callbacks `onScore`, `onLives`, `onLevel` y `onGameOver`. Respecto a la spec 10 se añaden el registro con `touch` (spec 11) y las skins (`clasico`, `neon`, `retro`).

## Scope

**In:**

- Entrada nueva `plaga` en `games` (PLAGA, `SHOOTER`, `cover-plaga`, `cyan`, `sort_order = 5`) mediante la migración `supabase/migrations/YYYYMMDDHHMMSS_plaga.sql` (la versión real la fija `apply_migration`), que también amplía la política de insert de `scores` a `plaga`.
- `plaga` en `REAL_GAME_IDS` de `app/actions/scores.ts`, y `database.types.ts` comprobado tras la migración (regenerado si cambia).
- Motor en `app/games/plaga/`, diseñado desde cero en TypeScript estricto, sin globales y sin acceso a `document`.
- API del motor: `createPlaga(canvas, callbacks, { skin })` que devuelve `{ pause, resume, destroy, setSkin }`, con `onScore`, `onLives`, `onLevel` y `onGameOver`.
- Tablero de 20×15 casillas de 40 px (canvas 800×600): filas 0 a 10 de campo (gusano y cristales) y filas 11 a 14 de zona del jugador.
- Gusano de segmentos que se mueve por pasos de una casilla, baja al chocar con pared o cristal y se parte al recibir un disparo; refuerzos de un solo segmento; 8 niveles.
- Jugador con las cuatro flechas dentro de la zona inferior y disparo con `Espacio` (mantener para disparar a ráfaga).
- Cristales de tres puntos de resistencia, generados al inicio y al morir un segmento en el campo.
- 3 vidas: contacto del jugador con un segmento; reagrupación de los gusanos al perder una vida y breve invulnerabilidad.
- Componente cliente `app/components/plaga-canvas.tsx` con un `<canvas>` de 800×600, copia de `snake-canvas.tsx` (`runId`, `paused`, `skin`, callbacks en `ref`).
- Entrada `plaga` en `app/games/registry.ts` con `hud: { lives: true, level: true }` y `touch` (▲▼◀▶ y A activos, B desactivado). `GamePlayer` no cambia.
- Barra de la plataforma (Jugador, Puntuación, Vidas, Nivel) alimentada por los callbacks del motor.
- HUD en el canvas (`Puntos:`, `Nivel:` y vidas) y banners de nivel ("NIVEL N", "NIVEL SUPERADO", "PREPÁRATE") dibujados en el canvas.
- Victoria (superar el nivel 8) y derrota (0 vidas) disparan `onGameOver` una sola vez y abren el mismo modal "FIN DEL JUEGO".
- Skins: `app/games/plaga/skins.ts` con la paleta `clasico` y el soporte de `setSkin`; `neon` y `retro` las completa `skin-designer` tras `/spec-impl-game`.
- PAUSA, FIN, modal "FIN DEL JUEGO", "GUARDAR PUNTUACIÓN" con `saveScore` y "JUGAR DE NUEVO" con `runId`, como los otros juegos reales.
- Clase `.cover-plaga` en `app/globals.css` y escalado del canvas en el marco CRT (extender la regla `.crt-screen > .snake-canvas, …` al canvas de este juego).
- Añadir la fila de `plaga` a `references/implemented-games.md`.

**Out of scope (para futuros specs):**

- Sonido y música: no hay audio en esta spec.
- Assets externos: todo el arte son primitivas del canvas.
- Enemigos adicionales (arañas, pulgas, bichos que botan), mejoras de disparo, jefes y modo de dos jugadores.
- Elegir dificultad, más de 8 niveles y regeneración de cristales dañados.
- Resolución adaptativa o `devicePixelRatio`: el canvas es de 800×600 fijos.
- Distinguir la victoria de la derrota en el modal: es el mismo.
- Las skins `neon` y `retro` (las hace `skin-designer`) y la revisión del mando táctil más allá de la entrada de `touch` (la hace `mobile-porter`).
- Auth, `user_id`, antitrampas y rate limiting (ver spec 06).
- Cambios en `app/lib/games.ts`, `leaderboard.tsx`, `hall-board.tsx`, `/salon` y `game-player.tsx`: el juego aparece por tener fila en `games` y entrada en el registro.
- Tests automatizados (no hay runner configurado).

## Data model

Catálogo (migración; se muestra el esquema, no el SQL completo). Los textos son una propuesta a revisar:

```sql
-- supabase/migrations/YYYYMMDDHHMMSS_plaga.sql
insert into public.games (id, title, short, long, cat, cover, color, sort_order) values
  ('plaga', 'PLAGA',
   'Frena al gusano segmentado antes de que llegue a ti.',
   'Un gusano de cristal desciende por el campo entre bloques de cristal. Muévete con las flechas por la zona inferior y dispara con Espacio: cada impacto lo parte en dos y cada trozo sigue su camino. Evita el contacto, limpia los 8 niveles y no pierdas las tres vidas.',
   'SHOOTER', 'cover-plaga', 'cyan', 5);

drop policy "scores_insert_real_games" on public.scores;
create policy "scores_insert_real_games" on public.scores
  for insert to anon, authenticated
  with check (game_id in ('asteroids', 'tetris', 'arkanoid', 'snake', 'frogger', 'plaga'));
```

API del motor:

```ts
// app/games/plaga/engine.ts
export interface PlagaCallbacks {
  onScore: (score: number) => void; // al cambiar la puntuación
  onLives: (lives: number) => void; // al iniciar (3) y al perder una vida
  onLevel: (level: number) => void; // al iniciar (1) y al empezar cada nivel
  onGameOver: () => void; // una sola vez: 0 vidas o nivel 8 superado
}

export interface PlagaHandle {
  pause: () => void;
  resume: () => void; // reinicia la marca de tiempo y conserva el acumulador de pasos
  destroy: () => void; // cancela el rAF y quita los listeners
  setSkin: (id: SkinId) => void; // cambia la paleta sin reiniciar la partida
}

export function createPlaga(
  canvas: HTMLCanvasElement, // 800×600
  callbacks: PlagaCallbacks,
  options?: { skin?: SkinId },
): PlagaHandle;
```

Props del componente (cumple `RealCanvasProps` del registro):

```ts
// app/components/plaga-canvas.tsx  ("use client")
interface PlagaCanvasProps {
  runId: number; // al cambiar, se destruye el motor y se crea una partida nueva
  paused: boolean; // true = motor en pausa (PAUSA o modal de fin)
  skin?: SkinId; // cambiarla no recrea el motor
  onScore: (n: number) => void;
  onLives: (n: number) => void;
  onLevel: (n: number) => void;
  onGameOver: () => void;
}
// <canvas className="plaga-canvas" width={800} height={600} aria-label="Juego Plaga" />
```

Registro de motores (solo se añade la entrada):

```ts
// app/games/registry.ts
plaga: {
  Canvas: PlagaCanvas,
  hud: { lives: true, level: true },
  // ▲▼◀▶ mueven la nave, A dispara (Space)
  touch: { up: true, down: true, left: true, right: true, a: true, b: false },
},
```

Estado del motor (privado, dentro del cierre de `createPlaga`):

```ts
interface Segment {
  col: number; // 0..19
  row: number; // 0..14
  dx: -1 | 1; // dirección horizontal con la que entró en esta casilla (y con la que seguirá si es cabeza)
  value: 10 | 100; // 100 = cabeza original, 10 = cuerpo; el valor viaja con el segmento
}
interface Worm {
  segments: Segment[]; // segments[0] es la cabeza actual
  vy: -1 | 1; // sentido vertical (solo cambia dentro de la zona del jugador)
}
// crystals: Map<celda, hp 1..3> solo en filas 1..10
// player: { x, y, invulnerableUntil }, bolts: { x, y }[] (máx. 3)
// phase: "intro" | "playing" | "dying" | "clear"; phaseTimer
// reinforcements: número de refuerzos pendientes y tiempo hasta el siguiente
// level 1..8, lives, score
```

Módulos del motor (todos en `app/games/plaga/`):

| Archivo        | Contenido                                                                                                                                                                                                                                           |
| -------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `constants.ts` | `CANVAS_W = 800`, `CANVAS_H = 600`, `CELL = 40`, `COLS = 20`, `ROWS = 15`, `ZONE_TOP_ROW = 11`, tamaños y velocidades del jugador y los disparos, `INITIAL_LIVES = 3`, `MAX_LEVEL = 8`, valores de puntos, parámetros de nivel, `MAX_DT = 0.05`     |
| `input.ts`     | `createInput()` con `attach()`/`detach()`, estado de teclas por `code` (las cuatro flechas y `Space`), `setActive(false)` que descarta y bloquea las teclas, `preventDefault` en flechas y `Space` fuera de `input`/`textarea` y limpieza en `blur` |
| `skins.ts`     | tipo `PlagaPalette` y `PLAGA_SKINS: Record<SkinId, PlagaPalette>` con `clasico` (cyan sobre fondo oscuro); `neon` y `retro` las completa `skin-designer`                                                                                            |
| `worms.ts`     | lógica pura sin `ctx`: crear el gusano de un nivel, `stepWorm` (avanzar una casilla, bajar, rebotar en la zona, aplastar cristal), `hitSegment` (matar un segmento y dividir el gusano) y `rechain` (reagrupar tras perder una vida)                |
| `field.ts`     | cristales: generación inicial, `damageCrystal`, colocar un cristal al morir un segmento; búsqueda del primer objeto alcanzado por un disparo (barrido por casillas)                                                                                 |
| `player.ts`    | movimiento dentro de la zona, ráfaga con enfriamiento, disparos y prueba de contacto círculo-casilla con los segmentos                                                                                                                              |
| `engine.ts`    | estado, acumulador de pasos, fases, `draw`, bucle con `requestAnimationFrame` y `createPlaga`                                                                                                                                                       |

Reglas de juego (diseño propio; todos los valores son una propuesta a revisar):

| Regla                     | Valor                                                                                                                                                                                                                                                                                                                                                                                                      |
| ------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Canvas                    | 800×600, 20 columnas × 15 filas de 40 px; fondo oscuro con cuadrícula tenue; el origen de las casillas es arriba a la izquierda                                                                                                                                                                                                                                                                            |
| Zonas                     | campo: filas 0 a 10 (y 0 a 439 px); zona del jugador: filas 11 a 14 (y 440 a 599 px). Los cristales solo existen en las filas 1 a 10                                                                                                                                                                                                                                                                       |
| Jugador                   | nave de 28×28 px con radio de contacto de 11 px; empieza en (400, 560); velocidad 260 px/s en las cuatro direcciones con las flechas (en diagonal, ambas componentes), dentro de x 20..780 e y 460..580; no choca con nada al moverse                                                                                                                                                                      |
| Disparo                   | `Espacio` (mantener para ráfaga): un disparo cada 0,20 s, máximo 3 en pantalla; el disparo sale de la punta de la nave, sube a 720 px/s en vertical y desaparece al salir por arriba o al alcanzar un segmento o un cristal. Con `dt` ≤ 0,05 s un disparo avanza como mucho 36 px por frame, y se comprueba por barrido de casillas (primero la más cercana)                                               |
| Cristales                 | 24 al empezar la partida, en casillas libres al azar de las filas 1 a 10 y con un máximo de 6 por fila; 3 puntos de resistencia; cada impacto resta 1; al llegar a 0 desaparece y suma 5. No se regeneran ni se rellenan entre niveles                                                                                                                                                                     |
| Gusano                    | el del nivel L tiene 12 segmentos: aparece en la fila 0 con la cabeza en la columna 11 y el cuerpo en las columnas 10 a 0, mirando a la derecha. Todos los segmentos se comportan igual; solo cambia su valor: la cabeza original vale 100 y el cuerpo 10                                                                                                                                                  |
| Refuerzos                 | además del gusano, en el nivel L llegan `L − 1` refuerzos de un solo segmento (valor 100), uno cada 3,0 s desde el inicio del nivel, en la casilla (19, 0) mirando a la izquierda; si la casilla está ocupada, esperan al siguiente paso. El nivel termina cuando no quedan segmentos ni refuerzos pendientes                                                                                              |
| Paso                      | el gusano y los refuerzos avanzan **a la vez** una casilla por paso; el motor acumula `dt` y da un paso cada `1 / pasosPorSegundo`. Con `dt` ≤ 0,05 s y un paso más largo que 88 ms, un frame da como mucho un paso                                                                                                                                                                                        |
| Velocidad                 | `6 + 0,75 × (nivel − 1)` pasos por segundo: 6 en el nivel 1 (167 ms por paso) y 11,25 en el nivel 8 (89 ms)                                                                                                                                                                                                                                                                                                |
| Avance de la cabeza       | intenta moverse una casilla en su `dx`. Si la casilla de destino está fuera del tablero o tiene un cristal, **baja una fila** (en la misma columna) y cambia `dx`. Cada segmento del cuerpo ocupa la casilla que dejó el anterior                                                                                                                                                                          |
| Cristal aplastado         | si al bajar la casilla de destino tiene un cristal, el gusano lo aplasta: el cristal desaparece sin puntos                                                                                                                                                                                                                                                                                                 |
| Zona del jugador          | al entrar en la fila 11 la cabeza ya no baja de forma indefinida: al chocar con una pared en las filas 11 a 14 se mueve en vertical según `vy` (empieza en +1); si la fila de destino pasa de la 14, `vy = −1` y sube; si al subir fuera a pasar de la 11, `vy = +1` y baja. El gusano rebota así por la zona hasta que lo destruyes                                                                       |
| Disparo contra segmento   | el segmento muere y suma su valor (100 o 10). En el campo (filas 1 a 10) deja un cristal nuevo de 3 puntos en su casilla si estaba libre; en la fila 0 y en la zona del jugador no deja nada                                                                                                                                                                                                               |
| División                  | al morir el segmento `k`, los segmentos `0..k−1` siguen como un gusano (si `k = 0` no hay delantero) y los `k+1..` forman un gusano nuevo cuya cabeza es el segmento `k+1`, con su propio `dx` y el `vy` del original. Si `k` era el último, no hay trasero. Un gusano sin segmentos desaparece                                                                                                            |
| Contacto                  | si el círculo del jugador toca la casilla de un segmento (encogida 4 px por lado) y no es invulnerable: pierde una vida                                                                                                                                                                                                                                                                                    |
| Vidas                     | 3; `onLives` al empezar y al cambiar. Con 0 vidas: derrota                                                                                                                                                                                                                                                                                                                                                 |
| Perder una vida           | fase `dying` de 1,0 s (todo congelado salvo un círculo de explosión en la nave, sin leer teclas); después la nave reaparece en (400, 560) con **2,0 s de invulnerabilidad** (parpadea) y los gusanos que quedan se **reagrupan** con `rechain`: un solo gusano en la fila 0 (cabeza en la columna `n − 1`, mirando a la derecha) con los mismos segmentos y valores; los refuerzos pendientes se conservan |
| Intro de nivel            | fase `intro` de 1,5 s con el banner "NIVEL N": el gusano aparece pero no avanza, el jugador sí puede moverse y disparar. Tras la reagrupación por perder una vida, el banner es "PREPÁRATE" y dura 1,0 s                                                                                                                                                                                                   |
| Nivel superado            | sin segmentos ni refuerzos: suma `100 × nivel`, fase `clear` de 1,5 s con "NIVEL SUPERADO" y pasa al siguiente (`onLevel`); la nave, los cristales y las vidas se conservan                                                                                                                                                                                                                                |
| Victoria                  | al superar el nivel 8: suma `500 × vidas restantes` y termina la partida (`onGameOver`)                                                                                                                                                                                                                                                                                                                    |
| Fin de partida            | derrota o victoria; en ambas se dibuja un último frame con el HUD, el motor deja de leer teclas y el bucle se detiene                                                                                                                                                                                                                                                                                      |
| Orden de dibujo           | fondo y cuadrícula, cristales, segmentos, disparos, nave, HUD, banner de fase                                                                                                                                                                                                                                                                                                                              |
| Gusano y nave             | primitivas del canvas, sin sprites: segmentos como círculos con brillo (la cabeza, algo mayor, con dos ojos mirando según `dx`), cristales como rombos que se agrietan según su resistencia, nave como triángulo con cañón                                                                                                                                                                                 |
| HUD del canvas            | texto `bold 18px monospace`: `Puntos: N` arriba a la izquierda, `Nivel: N` arriba al centro y tantos iconos de nave pequeños como vidas arriba a la derecha, con contorno oscuro                                                                                                                                                                                                                           |
| Puntuación máxima posible | cota teórica de **10 320**: segmentos 4 480 (8 niveles × 210 del gusano + 100 × 28 de los refuerzos) + cristales 740 (como mucho 24 iniciales + 124 de segmentos muertos, × 5) + niveles superados 3 600 (`100 × (1 + … + 8)`) + victoria con 3 vidas 1 500. Muy por debajo del `check` de 10 000 000                                                                                                      |

Cambios de comportamiento respecto a un shooter "de libro" (únicos):

- El motor arranca en `createPlaga` y no se reinicia con ninguna tecla: el reinicio lo hace React (`runId`).
- Sin overlay de "GAME OVER" ni de PAUSA en el canvas: los sustituyen el "EN PAUSA" y el modal de `GamePlayer`. En derrota o victoria el motor dibuja un último frame con el HUD, deja de leer teclas y detiene su bucle; `pause` y `resume` no lo reviven. Los banners de nivel y de vida sí se dibujan en el canvas, igual que el mensaje de inicio de la spec 10.
- No hay tecla de pausa: la pausa la controla `paused` desde React. Con el motor en pausa se descartan las teclas.
- No hay espera a una primera tecla: la partida arranca con la intro de nivel de 1,5 s, en la que el gusano aún no avanza.
- `input` limpia las teclas en `blur` y hace `preventDefault` en las cuatro flechas y `Espacio` fuera de `input`/`textarea`.
- `dt` en segundos con tope de 0,05 s; `resume` reinicia la marca de tiempo y conserva el acumulador de pasos y los temporizadores de fase.
- Entidades y funciones reciben `ctx` e `input` por parámetro; el estado vive en el cierre de `createPlaga`. La lógica de `worms.ts` y `field.ts` no usa `ctx`.
- El azar (`Math.random`) solo se usa para colocar cristales al empezar.

Convenciones:

- Coordenadas de casilla con origen arriba a la izquierda; coordenadas de canvas en píxeles de 800×600; el jugador y los disparos usan píxeles, el gusano y los cristales usan casillas.
- Callbacks solo cuando el valor cambia; `onLevel(1)` y `onLives(3)` se emiten al iniciar y `onScore` no (empieza en 0).
- Textos de la UI en español.
- El canvas se escala por CSS (4:3, sin `devicePixelRatio`), igual que los demás juegos reales.

## Implementation plan

1. Leer en `node_modules/next/dist/docs/` lo relativo a Client Components y efectos con `useEffect`, y repasar `CLAUDE.md` y las specs 05, 06, 07, 10 y 11. Prueba manual: ninguna.
2. Crear `supabase/migrations/YYYYMMDDHHMMSS_plaga.sql` (fila `plaga` en `games` y política `scores_insert_real_games` ampliada con la lista vigente más `plaga`) y aplicarla con `mcp__supabase__apply_migration`; comprobar con `list_migrations` que el nombre del archivo coincide con la versión remota. Añadir `plaga` a `REAL_GAME_IDS` en `app/actions/scores.ts`. Comprobar si `generate_typescript_types` produce diferencias en `app/lib/supabase/database.types.ts` y regenerar si las hay. Prueba manual: `execute_sql` muestra la fila en `games_with_stats` con `plays = 0`; `get_advisors` (security) sin avisos nuevos; `/biblioteca` muestra la tarjeta y `/juegos/plaga` carga el detalle (con la cover sin estilo hasta el paso 10); `npx tsc --noEmit` sin errores.
3. Crear `app/games/plaga/constants.ts`, `input.ts` y `skins.ts` (paleta `clasico`). Prueba manual: `npx tsc --noEmit`.
4. Crear `app/games/plaga/worms.ts` con la lógica pura del gusano (creación, paso, rebote en la zona, aplastar cristal, matar y dividir, `rechain`). Prueba manual: `npx tsc --noEmit`; revisar a mano con casos: muerte de la cabeza, de un segmento central y del último, y reagrupación con refuerzos pendientes.
5. Crear `app/games/plaga/field.ts` y `player.ts` (cristales, barrido del disparo, movimiento y contacto). Prueba manual: `npx tsc --noEmit`.
6. Crear `app/games/plaga/engine.ts` con `createPlaga`: acumulador de pasos, fases, `draw`, bucle, `pause`, `resume`, `destroy`, `setSkin` y los cuatro callbacks. Prueba manual: `npx tsc --noEmit` y `npm run lint`.
7. Crear `app/components/plaga-canvas.tsx` copiando `snake-canvas.tsx` (`<canvas>` de 800×600, efecto de motor con `[runId]`, efecto de skin con `[skin, runId]`, efecto de pausa con `[paused, runId]`, callbacks en `ref`; aquí `onLives` sí se usa). Prueba manual: `npx tsc --noEmit` y `npm run lint`.
8. Añadir la entrada `plaga` a `app/games/registry.ts` con `hud` y `touch`. Prueba manual: `/juegos/plaga/jugar` muestra el juego real con la barra Jugador, Puntuación, Vidas y Nivel; el resto de juegos reales siguen igual.
9. Probar `plaga` en `GamePlayer` (canvas, HUD, pausa, fin, guardado, reinicio). Prueba manual: partida corta hasta perder las 3 vidas y guardar una puntuación.
10. Cover `.cover-plaga` (con `/frontend-design`) en `app/globals.css` y regla `.crt-screen > .plaga-canvas` (o extender la regla común) con `width: 100%; height: auto`. Prueba manual: a 1280 px y a 375 px el canvas se ve completo, sin deformarse ni scroll horizontal; la tarjeta de `/biblioteca` muestra la cover.
11. Recorrido completo con Playwright MCP (capturas en `.playwright-screenshots/`): intro de nivel, movimiento y ráfaga, cristales que se agrietan y desaparecen, división del gusano por la cabeza, el medio y la cola, rebote en la zona del jugador, contacto, reagrupación, refuerzos, nivel superado, victoria (si es alcanzable con un script de teclas; si no, lo cubre la lógica del paso 4 revisada a mano), pausa, FIN, guardado en Supabase, leaderboard en `/juegos/plaga` y `/salon`, reinicio y salida. Corregir lo que falle.
12. Añadir la fila de `plaga` a `references/implemented-games.md`. Prueba manual: `npm run build`, `npm run lint` y `npx tsc --noEmit` sin errores.
13. Tras `/spec-impl-game`, `skin-designer` completa `neon` y `retro` y `mobile-porter` revisa el mando táctil. Prueba manual: las tres skins se ven legibles y el mando mueve la nave y dispara.

## Acceptance criteria

- [ ] `npm run build`, `npm run lint` y `npx tsc --noEmit` terminan sin errores.
- [ ] `supabase/migrations/` contiene la migración, `list_migrations` muestra su versión igual al nombre del archivo y `games` tiene la fila `plaga` (`PLAGA`, `SHOOTER`, `cover-plaga`, `cyan`, `sort_order = 5`). `database.types.ts` está actualizado.
- [ ] Con la clave publicable, un `insert` en `scores` con `game_id = 'plaga'` se acepta; con un `game_id` que no está en la lista se rechaza; un `update` y un `delete` se rechazan. `get_advisors` (security) no reporta avisos nuevos.
- [ ] `saveScore` con `gameId = 'plaga'` inserta la fila; con un id fuera de `REAL_GAME_IDS` devuelve el error genérico y no inserta.
- [ ] `/biblioteca` muestra la tarjeta PLAGA (SHOOTER, cover propia) y `/juegos/plaga` carga su detalle con el leaderboard vacío antes de la primera partida.
- [ ] `/juegos/plaga/jugar` muestra un `<canvas>` de 800×600 con el tablero de 20×15, la nave en (400, 560), 24 cristales en las filas 1 a 10 (máximo 6 por fila), un gusano de 12 segmentos en la fila 0, `Puntos: 0`, `Nivel: 1`, 3 vidas y el banner "NIVEL 1", sin errores en consola.
- [ ] Durante los 1,5 s del banner el gusano no avanza y la nave sí se mueve y dispara; después el gusano avanza una casilla por paso a 6 pasos por segundo (una casilla cada ~167 ms) en el nivel 1.
- [ ] Las flechas mueven la nave a 260 px/s, también en diagonal, y no sale de x 20..780 ni de y 460..580.
- [ ] `Espacio` dispara; mantenerlo dispara a ráfaga de un disparo cada 0,20 s con un máximo de 3 en pantalla; los disparos suben a 720 px/s y desaparecen al salir o al impactar.
- [ ] Un disparo contra un cristal le resta 1 de resistencia (se ve agrietarse) y a la tercera lo elimina y suma 5; un disparo nunca atraviesa un cristal ni un segmento, ni siquiera a la velocidad máxima de frame.
- [ ] Al chocar con una pared o un cristal, el gusano baja una fila en la misma columna y cambia de sentido; si la casilla de abajo tiene un cristal, lo aplasta sin puntos.
- [ ] Matar la cabeza original suma 100 y matar un segmento de cuerpo suma 10; el valor se mantiene aunque un segmento pase a ser cabeza tras una división.
- [ ] Matar un segmento intermedio divide el gusano en dos que siguen cada uno por su camino; el trasero continúa y, si tenía un cristal delante, baja y cambia de sentido; matar la cabeza o el último segmento no crea gusanos extra.
- [ ] El segmento muerto deja un cristal de 3 puntos si estaba en las filas 1 a 10 y la casilla estaba libre; en la fila 0 y en la zona del jugador no deja nada.
- [ ] No hay cristales en las filas 11 a 14 en ningún momento.
- [ ] En la zona del jugador el gusano rebota entre las filas 11 y 14 según `vy` y no baja de la fila 14 ni sube a la 10.
- [ ] El contacto de la nave con un segmento resta una vida, activa la fase de 1,0 s con el círculo de explosión y la barra de Vidas baja; la nave reaparece con 2,0 s de invulnerabilidad (parpadea y el contacto no resta vidas) y los gusanos quedan reagrupados en uno solo en la fila 0 con los mismos segmentos y valores.
- [ ] Los refuerzos del nivel L son `L − 1` (ninguno en el nivel 1, 7 en el nivel 8), llegan cada 3,0 s por la casilla (19, 0) mirando a la izquierda y valen 100.
- [ ] La velocidad sube `0,75` pasos por segundo por nivel: 6,75 en el nivel 2 y 11,25 en el nivel 8.
- [ ] Sin segmentos ni refuerzos pendientes se suma `100 × nivel`, aparece "NIVEL SUPERADO" 1,5 s y empieza el siguiente nivel con los cristales, las vidas y la puntuación conservados; `Nivel: N` y la barra se actualizan.
- [ ] Superar el nivel 8 suma `500 × vidas restantes` y abre el modal "FIN DEL JUEGO" con el puntaje correcto (máximo 10 320); perder la tercera vida también lo abre, tras la fase de 1,0 s.
- [ ] La barra de la plataforma muestra Jugador, Puntuación, Vidas y Nivel con los mismos valores que el HUD del canvas y se actualiza al cambiar.
- [ ] Las flechas y `Espacio` no hacen scroll en la página.
- [ ] `P`, `Escape` y `Enter` no pausan; no hay overlay de pausa ni de fin dentro del canvas.
- [ ] PAUSA congela nave, disparos, gusanos, el acumulador de pasos y los temporizadores de fase; las teclas se descartan en pausa y REANUDAR continúa sin salto ni paso doble.
- [ ] FIN abre el modal "FIN DEL JUEGO" con el puntaje actual y el juego queda congelado con el último frame dibujado; escribir las iniciales (incluidas flechas y `Espacio`) no mueve la nave, no dispara ni hace scroll.
- [ ] Guardar con iniciales `abc` inserta en `scores` una fila con `game_id = 'plaga'`, `name = 'ABC'` y el puntaje correcto; aparece en el top 10 de `/juegos/plaga` y en la pestaña PLAGA de `/salon`, y `best` y `plays` la reflejan.
- [ ] "JUGAR DE NUEVO" empieza una partida limpia: puntaje 0, nivel 1, 3 vidas, 24 cristales nuevos y gusano de 12 segmentos.
- [ ] Cambiar la skin desde la nav cambia los colores sin reiniciar la partida; `clasico` se ve legible sobre fondo oscuro.
- [ ] Salir de la ruta no deja `requestAnimationFrame` ni listeners (teclado y `blur`); en Strict Mode hay un solo motor y un disparo solo sale una vez por pulsación.
- [ ] El registro tiene `touch` con ▲▼◀▶ y A activos y B desactivado; en menos de 768 px el mando mueve la nave y dispara.
- [ ] Los demás juegos reales siguen funcionando y guardando igual que antes.
- [ ] A 1280 px y 375 px el canvas se ve completo, sin deformarse y sin scroll horizontal; sin errores de consola ni de hidratación.
- [ ] `references/implemented-games.md` tiene la fila de `plaga` con su spec.

## Decisions

- **Sí:** misma forma que Asteroids (`createXxx(canvas, callbacks)`, `runId`, `paused`, callbacks en `ref`, motor sin React). Decidida en la spec 05.
- **Sí:** guardado con `saveScore` y RLS por lista de ids. Decidido en la spec 06; esta spec amplía la política `scores_insert_real_games` a `plaga`.
- **Sí:** entrada nueva `plaga` con `sort_order = 5` (Propuesta a revisar: sigue a `frogger = 4`). **No:** reutilizar un `sort_order` ya ocupado.
- **Sí:** id `plaga`, título PLAGA, `SHOOTER` y `cyan`, tal como figura en el TODO de `game-planner`. **No:** nombres de clásicos del género ni sus términos (el gusano es una "oruga de cristal", los obstáculos son "cristales").
- **Sí:** el gusano y los refuerzos avanzan por pasos de una casilla con acumulador de tiempo; la nave y los disparos van con `dt` continuo. **No:** gusano de movimiento fluido por píxel: la variante B ya lo explora y aquí la rejilla da giros y divisiones exactos.
- **Sí:** nave con las cuatro direcciones en una zona de 4 filas y muerte por contacto. **No:** raíl solo horizontal (es la variante B).
- **Sí:** el valor del segmento (100 o 10) viaja con él y no depende de si hoy es cabeza. **No:** 100 para cualquier cabeza actual: disparar siempre a la cabeza haría valer cada segmento 100 (12 × 100 por gusano) y rompería la cota de puntuación.
- **Sí:** cristales de 3 puntos, sin regeneración. **No:** rellenar entre niveles ni restaurar al perder una vida (hacen la puntuación máxima difícil de acotar). Propuesta a revisar.
- **Sí:** al perder una vida los gusanos se reagrupan en uno solo en la fila 0 con los mismos segmentos. **No:** devolverlos a su sitio ni regenerar segmentos: el progreso de la ronda se conserva.
- **Sí:** el gusano rebota entre las filas 11 y 14 hasta ser destruido. **No:** que desaparezca al llegar abajo: no habría amenaza real en la zona del jugador.
- **Sí:** 8 niveles y victoria al superarlo, con bonus por vidas. **No:** niveles infinitos (la puntuación máxima no se acotaría y la partida podría pasar de 10 minutos).
- **Sí:** no hay espera de tecla inicial; arranca con banner de 1,5 s. **No:** esperar una tecla como la spec 10: aquí el gusano no se mueve en la intro, así que perder por inactividad no es un problema.
- **Sí:** `hud: { lives: true, level: true }` y `touch` con las flechas y A. **No:** B activo (no hay segunda acción).
- **Sí:** solo flechas y `Espacio`; la pausa es el botón PAUSA de `GamePlayer`. Mismo criterio que las specs 09 y 10: dos fuentes de pausa dejarían a React y al motor fuera de sincronía.
- **Sí:** sin assets ni sonido; todo con primitivas del canvas. **No:** sprites ni audio externos (no hay material en `references/source-assets/` para este juego).
- **Sí:** conservar el HUD dibujado en el canvas además de la barra de la plataforma, como Asteroids, Arkanoid y Víbora.
- **Sí:** victoria y derrota disparan el mismo `onGameOver` y abren el mismo modal. Mismo criterio que las specs 09 y 10.
- **Sí:** consultar `node_modules/next/dist/docs/` antes de escribir código Next.js y usar `/frontend-design` para la cover y el ajuste del marco CRT.

## Risks

| Riesgo                                                                                 | Mitigación                                                                                                                                                                       |
| -------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Parecerse demasiado a un clásico concreto                                              | Título, criatura de cristal, cristales de 3 puntos, valores, niveles y arte son propios; se revisa en el paso 11 que ningún texto ni forma remita al original.                   |
| Un disparo atraviesa un segmento o un cristal por la velocidad                         | Con `dt` ≤ 0,05 s el disparo avanza 36 px (menos que una casilla) y se comprueba el barrido casilla a casilla, de la más cercana a la más lejana.                                |
| La división deja al trasero yendo hacia atrás                                          | Cada segmento guarda el `dx` con el que entró en su casilla; la nueva cabeza continúa con ese `dx`. El paso 4 revisa a mano los tres casos de división.                          |
| La zona del jugador se vuelve injugable (el gusano la ocupa y rebota sin parar)        | La nave dispara en las cuatro direcciones de movimiento y el gusano se parte; a velocidad máxima da un paso cada 89 ms. Si molesta, se reduce el tope de velocidad en otra spec. |
| El gusano reagrupado cae sobre la nave recién reaparecida                              | Reaparece en la fila 0, lejos de la zona, y la nave tiene 2,0 s de invulnerabilidad.                                                                                             |
| Una casilla de la fila 0 queda bloqueada para un refuerzo                              | Los refuerzos esperan al siguiente paso; la fila 0 nunca tiene cristales, así que el bloqueo solo dura mientras pasa un segmento.                                                |
| Los cristales llenan el campo y el gusano baja demasiado rápido                        | Cada cristal aguanta 3 impactos y los segmentos solo dejan cristal en las filas 1 a 10; si el campo se satura, se ajustan los valores de la tabla en otra spec.                  |
| `Espacio` con foco en un botón de `GamePlayer` lo activa                               | `input` hace `preventDefault` en `Espacio` fuera de `input`/`textarea` y el criterio de pausa lo comprueba; mismo patrón que Asteroids.                                          |
| Strict Mode monta el motor dos veces                                                   | `destroy` cancela el rAF y hace `detach`; el efecto del motor depende solo de `runId`. Se comprueba en desarrollo con una pulsación = un disparo.                                |
| Teclas llegan al motor con el modal abierto                                            | El motor está en pausa mientras el modal está abierto, `setActive(false)` descarta las teclas y `input` ignora los eventos con foco en `input`/`textarea`.                       |
| El nombre de la migración no coincide con la versión remota                            | Comprobar con `list_migrations` tras `apply_migration` y renombrar el archivo.                                                                                                   |
| Olvidar `REAL_GAME_IDS`, la política RLS o el registro                                 | El criterio de guardado falla o `/juegos/plaga/jugar` da 404; la migración y `REAL_GAME_IDS` van en el paso 2 y el registro en el 8.                                             |
| Los puntajes superan 10 000 000                                                        | No aplica: la cota teórica es 10 320.                                                                                                                                            |
| `neon` y `retro` quedan sin hacer si se usa `/spec-impl` en lugar de `/spec-impl-game` | El paso 13 lo recuerda; con `/spec-impl` hay que lanzar `skin-designer` y `mobile-porter`, en ese orden, a mano.                                                                 |
| Escalar el canvas por CSS lo ve algo borroso (no hay `devicePixelRatio`)               | Se acepta, como en los demás juegos reales; si molesta, se aborda en otra spec.                                                                                                  |

## What is **not** in this spec

- Sonido o música y assets externos.
- Enemigos extra, mejoras de disparo, jefes, dificultad elegible o más de 8 niveles.
- Regeneración de cristales o vidas extra por puntos.
- Un modal distinto para la victoria.
- Las skins `neon` y `retro` y la revisión del mando táctil (las hacen `skin-designer` y `mobile-porter`).
- Auth, `user_id`, antitrampas o rate limiting.
- Cambios en `leaderboard.tsx`, `hall-board.tsx`, `/salon`, `app/lib/games.ts` o `game-player.tsx`.
- Tests automatizados.

Cada uno de estos puntos, si se aborda, va en su propio spec.
