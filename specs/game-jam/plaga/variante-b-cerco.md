# SPEC JAM plaga-B — PLAGA: el cerco

> **Status:** Borrador
> **Depends on:** SPEC 05, SPEC 06, SPEC 07, SPEC 11
> **Date:** 2026-12-17
> **Objective:** Diseñar PLAGA como un shooter de defensa: un gusano segmentado de movimiento fluido desciende entre panales hacia el suelo, donde la nave solo puede deslizarse en horizontal; cada trozo que llega abajo cuesta una vida y partir el gusano multiplica los trozos. Motor TypeScript con canvas, jugable en `/juegos/plaga/jugar` dentro de `GamePlayer`, con su puntuación guardada en Supabase y visible en el leaderboard de `/juegos/plaga` y en `/salon`.

## Por qué existe este spec

Es la segunda variante de la jam de PLAGA, un juego del apartado Pendientes de `references/game-suggestions-to-do.md` (SHOOTER, `cyan`, 3 vidas, "insecto segmentado que desciende entre obstáculos y se parte al recibir disparos; evitar nombres y arte de clásicos"). Es un **juego diseñado desde cero**, sin código ni assets de referencia, y todo el arte son primitivas del canvas, sin sonido.

La variante A es la clásica por casillas, con nave libre en una zona y muerte por contacto. Esta variante B cambia **cuatro cosas de diseño** y no solo números:

- **Modelo de tiempo:** el gusano es **fluido y continuo** (`dt`, sin casillas): la cabeza avanza en píxeles y el cuerpo sigue su **rastro** a distancia fija. No hay acumulador de pasos.
- **Control:** la nave va en un **raíl horizontal** (solo ← →) y tiene una segunda arma, el **pulso** (`X`), una columna de energía limitada que arrasa una franja vertical. Mando táctil con A (disparo) y B (pulso).
- **Condición de fin:** no hay contacto con la nave. Se pierde una vida cuando **un trozo del gusano llega al suelo**. Así, partir el gusano es un arma de doble filo: cada trozo nuevo es una amenaza más.
- **Sistema de puntos:** los puntos de segmento se multiplican por un **combo** (hasta ×5) que se mantiene encadenando impactos con el disparo.

Se toma la mecánica de género (un gusano de varios segmentos recorre filas, baja al chocar y se divide al ser alcanzado) y se evita cualquier copia: título, criatura ("oruga" de esferas), obstáculos ("panales" de dos puntos de resistencia), pulso, combo y valores son propios.

Entra como **entrada nueva** `plaga` en `games` (`sort_order = 5`: tras `frogger = 4`), con un canvas de 800×600 y los callbacks `onScore`, `onLives`, `onLevel` y `onGameOver`. Incluye el registro con `touch` (spec 11) y las skins (`clasico`, `neon`, `retro`).

## Scope

**In:**

- Entrada nueva `plaga` en `games` (PLAGA, `SHOOTER`, `cover-plaga`, `cyan`, `sort_order = 5`) mediante la migración `supabase/migrations/YYYYMMDDHHMMSS_plaga.sql` (la versión real la fija `apply_migration`), que también amplía la política de insert de `scores` a `plaga`.
- `plaga` en `REAL_GAME_IDS` de `app/actions/scores.ts`, y `database.types.ts` comprobado tras la migración (regenerado si cambia).
- Motor en `app/games/plaga/`, diseñado desde cero en TypeScript estricto, sin globales y sin acceso a `document`.
- API del motor: `createPlaga(canvas, callbacks, { skin })` que devuelve `{ pause, resume, destroy, setSkin }`, con `onScore`, `onLives`, `onLevel` y `onGameOver`.
- Canvas 800×600 con una rejilla lógica de 20×15 casillas de 40 px solo para los panales y las filas del gusano; el movimiento del gusano, la nave y los disparos es continuo en píxeles.
- Gusano de esferas con movimiento continuo y cuerpo que sigue el rastro de la cabeza; al ser alcanzado se parte en dos trozos independientes; 6 niveles.
- Nave en un raíl de la fila 14 (solo ← →), disparo con `Espacio` y pulso con `X` (existencias limitadas).
- Panales de dos puntos de resistencia, generados al inicio y al morir un segmento en el campo.
- 3 vidas: se pierde una cuando la cabeza de un trozo alcanza el suelo; ese trozo se descarta.
- Combo ×1 a ×5 por impactos encadenados con el disparo.
- Componente cliente `app/components/plaga-canvas.tsx` con un `<canvas>` de 800×600, copia de `snake-canvas.tsx` (`runId`, `paused`, `skin`, callbacks en `ref`).
- Entrada `plaga` en `app/games/registry.ts` con `hud: { lives: true, level: true }` y `touch` (◀ ▶, A y B activos; ▲ y ▼ desactivados). `GamePlayer` no cambia.
- Barra de la plataforma (Jugador, Puntuación, Vidas, Nivel) alimentada por los callbacks del motor.
- HUD en el canvas (`Puntos:`, `Nivel:`, combo `x N`, existencias de pulso y vidas) y banners de nivel ("NIVEL N", "NIVEL SUPERADO").
- Victoria (superar el nivel 6) y derrota (0 vidas) disparan `onGameOver` una sola vez y abren el mismo modal "FIN DEL JUEGO".
- Skins: `app/games/plaga/skins.ts` con la paleta `clasico` y el soporte de `setSkin`; `neon` y `retro` las completa `skin-designer` tras `/spec-impl-game`.
- PAUSA, FIN, modal "FIN DEL JUEGO", "GUARDAR PUNTUACIÓN" con `saveScore` y "JUGAR DE NUEVO" con `runId`, como los otros juegos reales.
- Clase `.cover-plaga` en `app/globals.css` y escalado del canvas en el marco CRT.
- Añadir la fila de `plaga` a `references/implemented-games.md`.

**Out of scope (para futuros specs):**

- Sonido y música, y assets externos: todo con primitivas del canvas.
- Enemigos adicionales, mejoras de disparo permanentes, jefes y modo de dos jugadores.
- Elegir dificultad, más de 6 niveles y regeneración de panales.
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
   'Parte el gusano, pero que ningún trozo toque el suelo.',
   'Un gusano de esferas desciende entre panales hacia tu cañón. Deslízate por el suelo con las flechas, dispara con Espacio y usa el pulso (X) para barrer una franja entera. Cada disparo lo parte en dos trozos y cada trozo que llegue al suelo te cuesta una vida: encadena impactos para multiplicar los puntos y supera los 6 niveles.',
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
  onGameOver: () => void; // una sola vez: 0 vidas o nivel 6 superado
}

export interface PlagaHandle {
  pause: () => void;
  resume: () => void; // reinicia la marca de tiempo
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
  // ◀ ▶ deslizan el cañón, A dispara (Space), B lanza el pulso (X)
  touch: { up: false, down: false, left: true, right: true, a: true, b: true },
},
```

Estado del motor (privado, dentro del cierre de `createPlaga`):

```ts
interface Piece {
  // Un trozo de gusano: la cabeza y los segmentos que siguen su rastro.
  head: {
    x: number;
    y: number;
    dir: -1 | 1;
    mode: "horizontal" | "descending";
    targetY: number;
  };
  trail: { x: number; y: number }[]; // rastro de la cabeza, el punto 0 es el más reciente
  segments: { value: 10 | 50 }[]; // segments[0] sigue a la cabeza; el valor viaja con el segmento
}
// la posición del segmento i es el punto del rastro a i × SEG_SPACING de longitud de arco desde la cabeza
// panales: Map<celda, hp 1..2> solo en filas 1..10
// cannon: { x }; bolts: { x, y }[]; pulse: { stock, cooldown, flash }
// combo: { multiplier 1..5, timeLeft }
// phase: "intro" | "playing" | "clear"; phaseTimer
// level 1..6, lives, score
```

Módulos del motor (todos en `app/games/plaga/`):

| Archivo        | Contenido                                                                                                                                                                                                                                                             |
| -------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `constants.ts` | `CANVAS_W = 800`, `CANVAS_H = 600`, `CELL = 40`, `COLS = 20`, `ROWS = 15`, `FLOOR_Y = 560`, `RAIL_Y = 580`, `SEG_SPACING = 28`, `SEG_RADIUS = 13`, velocidades, `INITIAL_LIVES = 3`, `MAX_LEVEL = 6`, valores de puntos, parámetros de combo y pulso, `MAX_DT = 0.05` |
| `input.ts`     | `createInput()` con `attach()`/`detach()`, estado de teclas por `code` (← →, `Space` y `KeyX`), `setActive(false)` que descarta y bloquea las teclas, `preventDefault` en ← →, `Space` y `X` fuera de `input`/`textarea` y limpieza en `blur`                         |
| `skins.ts`     | tipo `PlagaPalette` y `PLAGA_SKINS: Record<SkinId, PlagaPalette>` con `clasico` (cyan sobre fondo oscuro); `neon` y `retro` las completa `skin-designer`                                                                                                              |
| `worm.ts`      | lógica pura sin `ctx`: crear el gusano de un nivel con su rastro, avanzar un trozo (`advancePiece`: horizontal, bajar, aplastar panal, alcanzar el suelo), posición de cada segmento por longitud de arco y `splitPiece` (matar un segmento y dividir)                |
| `field.ts`     | panales: generación inicial, `damageCell`, colocar un panal al morir un segmento, borrado por franja (pulso) y búsqueda del primer objeto alcanzado por un disparo (barrido)                                                                                          |
| `cannon.ts`    | movimiento por el raíl, cadencia del disparo, disparos y existencias y franja del pulso                                                                                                                                                                               |
| `scoring.ts`   | `ComboState`, multiplicador, caducidad y puntos de un segmento (`valor × multiplicador`)                                                                                                                                                                              |
| `engine.ts`    | estado, fases, `draw`, bucle con `requestAnimationFrame` y `createPlaga`                                                                                                                                                                                              |

Reglas de juego (diseño propio; todos los valores son una propuesta a revisar):

| Regla                     | Valor                                                                                                                                                                                                                                                                                                                                                                                                             |
| ------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Canvas                    | 800×600, rejilla lógica de 20 columnas × 15 filas de 40 px; fondo oscuro con cuadrícula tenue; el origen es arriba a la izquierda                                                                                                                                                                                                                                                                                 |
| Zonas                     | campo: filas 1 a 10 (panales); filas 11 a 13: vacías ("tierra de nadie"); fila 14: suelo y raíl. La cabeza que llega a `y ≥ 560` toca el suelo                                                                                                                                                                                                                                                                    |
| Cañón                     | en el raíl `y = 580`, solo en horizontal con ← →, a 300 px/s dentro de x 20..780; empieza en x = 400                                                                                                                                                                                                                                                                                                              |
| Disparo                   | `Espacio` (mantener para ráfaga): un disparo cada 0,22 s, sin tope de disparos en pantalla; sube a 800 px/s y desaparece al salir por arriba o al impactar. Con `dt` ≤ 0,05 s avanza como mucho 40 px por frame y se comprueba por barrido: el impacto más cercano (mayor `y`) entre segmentos y panales                                                                                                          |
| Pulso                     | `X`: existencias iniciales 3 (máximo 5); enfriamiento 0,6 s. Barre una franja vertical de 120 px de ancho centrada en el cañón y de `y = 0` a `y = 560`: destruye de golpe los panales cuyo centro esté en la franja (sin puntos) y mata todos los segmentos cuyo centro esté en ella (cada uno suma su valor × 1, no usa ni sube el combo, y no deja panal). Solo funciona en fase `playing`; destello de 0,25 s |
| Panales                   | 20 al empezar la partida, en casillas libres al azar de las filas 1 a 10, máximo 5 por fila; 2 puntos de resistencia; cada impacto resta 1; al llegar a 0 desaparece y suma 5. No se regeneran ni se rellenan entre niveles                                                                                                                                                                                       |
| Gusano                    | el del nivel L tiene `8 + 2 × L` segmentos (10 en el nivel 1, 20 en el 6): aparece entrando por la izquierda en la fila 0 (`y = 20`), con la cabeza en x = 20 y el rastro prerrellenado a su izquierda. Los segmentos con el centro fuera del lienzo (x < 0) son inmunes. La cabeza original vale 50 y el cuerpo 10; el valor viaja con el segmento                                                               |
| Movimiento de la cabeza   | modo `horizontal`: avanza `dir × v` px/s; si el borde delantero (`x ± 20`) sale del lienzo o entra en un panal de su fila, se detiene al borde y pasa a modo `descending`: baja 40 px a 240 px/s hasta el centro de la fila siguiente, invierte `dir` y vuelve a `horizontal`. Si al bajar hay un panal en la casilla de destino, lo aplasta sin puntos                                                           |
| Velocidad                 | `v = min(140 + 15 × (nivel − 1), 215)` px/s: 140 en el nivel 1 y 215 en el nivel 6                                                                                                                                                                                                                                                                                                                                |
| Cuerpo                    | el segmento `i` está en el punto del rastro situado a `(i + 1) × 28 px` de longitud de arco por detrás de la cabeza; las esferas miden 13 px de radio. Se guardan solo los puntos necesarios (longitud del trozo + 1 espaciado)                                                                                                                                                                                   |
| Disparo contra segmento   | el segmento muere y suma `valor × multiplicador` del combo (o valor × 1 si es del pulso); en el campo (filas 1 a 10) deja un panal de 2 puntos en su casilla si estaba libre y no fue muerte por pulso                                                                                                                                                                                                            |
| División                  | al morir el segmento `k` de un trozo, los segmentos `0..k−1` siguen con la cabeza original (el trozo se acorta); los `k+1..` forman un trozo nuevo cuya cabeza nace en el lugar del segmento `k+1`, con el rastro anterior recortado desde ahí. Si `k = 0` no hay delantero; si `k` era el último, no hay trasero                                                                                                 |
| Cabeza del trozo nuevo    | pasa a modo `horizontal`, con `y` ajustada al centro de la fila más cercana (desfase máximo 20 px) y `dir` igual al sentido horizontal del tramo de rastro en el que nace; si el tramo es vertical, usa la `dir` del trozo original                                                                                                                                                                               |
| Combo                     | cada segmento muerto por **disparo** sube el multiplicador en 1 (`×1` a `×5`) y reinicia un temporizador de 1,5 s; si caduca, vuelve a `×1`; perder una vida también lo reinicia. Fallar el disparo no lo rompe. Los panales y el pulso no lo tocan                                                                                                                                                               |
| Suelo                     | cuando la cabeza de un trozo alcanza `y ≥ 560`, ese trozo entero se descarta (sin puntos, con un destello en el suelo) y se pierde **1 vida**; `onLives`, combo a ×1. Cada trozo que llega al suelo cuesta una vida, aunque lleguen varios a la vez                                                                                                                                                               |
| Vidas                     | 3; con 0 vidas: derrota (se dibuja el último frame y se llama a `onGameOver`)                                                                                                                                                                                                                                                                                                                                     |
| Intro de nivel            | fase `intro` de 1,5 s con el banner "NIVEL N": el gusano ya entra y avanza, pero el cañón puede moverse y disparar; el pulso está bloqueado hasta `playing`                                                                                                                                                                                                                                                       |
| Nivel superado            | sin trozos en pantalla: suma `200 × nivel`, `+1` pulso (máximo 5), fase `clear` de 1,5 s con "NIVEL SUPERADO" y pasa al siguiente (`onLevel`); la nave, los panales y las vidas se conservan                                                                                                                                                                                                                      |
| Victoria                  | al superar el nivel 6: suma `300 × vidas restantes` y `100 × pulsos sin usar` y termina la partida (`onGameOver`)                                                                                                                                                                                                                                                                                                 |
| Fin de partida            | derrota o victoria; en ambas se dibuja un último frame con el HUD, el motor deja de leer teclas y el bucle se detiene                                                                                                                                                                                                                                                                                             |
| Orden de dibujo           | fondo y cuadrícula, panales, rastro tenue, segmentos, disparos, destello del pulso, cañón y raíl, HUD, banner de fase                                                                                                                                                                                                                                                                                             |
| Gusano y cañón            | primitivas del canvas, sin sprites: esferas con brillo (la cabeza, algo mayor, con dos ojos hacia `dir`), panales como hexágonos que se agrietan, cañón como cuña sobre el raíl                                                                                                                                                                                                                                   |
| HUD del canvas            | texto `bold 18px monospace`: `Puntos: N` arriba a la izquierda, `Nivel: N` arriba al centro, `Vidas` como iconos y `Pulsos: N` arriba a la derecha, y el combo `x N` junto a la puntuación solo cuando es mayor que 1; con contorno oscuro                                                                                                                                                                        |
| Puntuación máxima posible | cota teórica de **11 850**: segmentos 5 700 (por nivel `(50 + 10 × (7 + 2L)) × 5 = 600 + 100 L`, sumado de L = 1 a 6) + panales 550 (como mucho 20 iniciales + 90 de segmentos muertos, × 5) + niveles superados 4 200 (`200 × (1 + … + 6)`) + victoria con 3 vidas 900 y 5 pulsos sin usar 500. Muy por debajo del `check` de 10 000 000                                                                         |

Cambios de comportamiento respecto a un shooter "de libro" (únicos):

- El motor arranca en `createPlaga` y no se reinicia con ninguna tecla: el reinicio lo hace React (`runId`).
- Sin overlay de "GAME OVER" ni de PAUSA en el canvas: los sustituyen el "EN PAUSA" y el modal de `GamePlayer`. En derrota o victoria el motor dibuja un último frame con el HUD, deja de leer teclas y detiene su bucle; `pause` y `resume` no lo reviven. Los banners de nivel sí se dibujan en el canvas.
- No hay tecla de pausa: la pausa la controla `paused` desde React. Con el motor en pausa se descartan las teclas.
- No hay espera a una primera tecla: el gusano entra durante la intro de 1,5 s.
- `input` limpia las teclas en `blur` y hace `preventDefault` en ← →, `Espacio` y `X` fuera de `input`/`textarea`.
- `dt` en segundos con tope de 0,05 s; `resume` reinicia la marca de tiempo y conserva los temporizadores de fase, combo y pulso. No hay acumulador de pasos: todo avanza con `dt`.
- Entidades y funciones reciben `ctx` e `input` por parámetro; el estado vive en el cierre de `createPlaga`. La lógica de `worm.ts` y `field.ts` no usa `ctx`.
- El azar (`Math.random`) solo se usa para colocar panales al empezar.

Convenciones:

- Coordenadas de canvas en píxeles de 800×600; la rejilla de 40 px solo identifica casillas de panales y filas del gusano.
- Callbacks solo cuando el valor cambia; `onLevel(1)` y `onLives(3)` se emiten al iniciar y `onScore` no (empieza en 0).
- Textos de la UI en español.
- El canvas se escala por CSS (4:3, sin `devicePixelRatio`), igual que los demás juegos reales.

## Implementation plan

1. Leer en `node_modules/next/dist/docs/` lo relativo a Client Components y efectos con `useEffect`, y repasar `CLAUDE.md` y las specs 05, 06, 07 y 11. Prueba manual: ninguna.
2. Crear `supabase/migrations/YYYYMMDDHHMMSS_plaga.sql` (fila `plaga` en `games` y política `scores_insert_real_games` ampliada con la lista vigente más `plaga`) y aplicarla con `mcp__supabase__apply_migration`; comprobar con `list_migrations` que el nombre del archivo coincide con la versión remota. Añadir `plaga` a `REAL_GAME_IDS` en `app/actions/scores.ts`. Comprobar si `generate_typescript_types` produce diferencias en `app/lib/supabase/database.types.ts` y regenerar si las hay. Prueba manual: `execute_sql` muestra la fila en `games_with_stats` con `plays = 0`; `get_advisors` (security) sin avisos nuevos; `/biblioteca` muestra la tarjeta y `/juegos/plaga` carga el detalle; `npx tsc --noEmit` sin errores.
3. Crear `app/games/plaga/constants.ts`, `input.ts` y `skins.ts` (paleta `clasico`). Prueba manual: `npx tsc --noEmit`.
4. Crear `app/games/plaga/worm.ts` con el trozo, el rastro, la posición de segmentos por longitud de arco, el avance de la cabeza y `splitPiece`. Prueba manual: `npx tsc --noEmit`; revisar a mano la división en cabeza, medio y cola y que la cabeza nueva nace alineada a una fila.
5. Crear `app/games/plaga/field.ts`, `cannon.ts` y `scoring.ts` (panales, barrido del disparo, franja del pulso, combo). Prueba manual: `npx tsc --noEmit`.
6. Crear `app/games/plaga/engine.ts` con `createPlaga`: fases, `draw`, bucle, `pause`, `resume`, `destroy`, `setSkin` y los cuatro callbacks. Prueba manual: `npx tsc --noEmit` y `npm run lint`.
7. Crear `app/components/plaga-canvas.tsx` copiando `snake-canvas.tsx` (`<canvas>` de 800×600, efecto de motor con `[runId]`, efecto de skin con `[skin, runId]`, efecto de pausa con `[paused, runId]`, callbacks en `ref`; aquí `onLives` sí se usa). Prueba manual: `npx tsc --noEmit` y `npm run lint`.
8. Añadir la entrada `plaga` a `app/games/registry.ts` con `hud` y `touch`. Prueba manual: `/juegos/plaga/jugar` muestra el juego real con la barra Jugador, Puntuación, Vidas y Nivel; el resto de juegos reales siguen igual.
9. Probar `plaga` en `GamePlayer` (canvas, HUD, pausa, fin, guardado, reinicio). Prueba manual: partida corta hasta perder las 3 vidas dejando pasar trozos y guardar una puntuación.
10. Cover `.cover-plaga` (con `/frontend-design`) en `app/globals.css` y regla `.crt-screen > .plaga-canvas` (o extender la regla común) con `width: 100%; height: auto`. Prueba manual: a 1280 px y a 375 px el canvas se ve completo, sin deformarse ni scroll horizontal; la tarjeta de `/biblioteca` muestra la cover.
11. Recorrido completo con Playwright MCP (capturas en `.playwright-screenshots/`): entrada del gusano, movimiento fluido, bajada y aplastamiento de panales, disparos, división sin saltos visibles en el cuerpo, combo y su caducidad, pulso con existencias y enfriamiento, suelo y pérdida de vida, nivel superado con `+1` pulso, victoria (si es alcanzable con un script de teclas; si no, lo cubre la lógica del paso 4 revisada a mano), pausa, FIN, guardado en Supabase, leaderboard en `/juegos/plaga` y `/salon`, reinicio y salida. Corregir lo que falle.
12. Añadir la fila de `plaga` a `references/implemented-games.md`. Prueba manual: `npm run build`, `npm run lint` y `npx tsc --noEmit` sin errores.
13. Tras `/spec-impl-game`, `skin-designer` completa `neon` y `retro` y `mobile-porter` revisa el mando táctil. Prueba manual: las tres skins se ven legibles y el mando mueve el cañón, dispara y lanza el pulso.

## Acceptance criteria

- [ ] `npm run build`, `npm run lint` y `npx tsc --noEmit` terminan sin errores.
- [ ] `supabase/migrations/` contiene la migración, `list_migrations` muestra su versión igual al nombre del archivo y `games` tiene la fila `plaga` (`PLAGA`, `SHOOTER`, `cover-plaga`, `cyan`, `sort_order = 5`). `database.types.ts` está actualizado.
- [ ] Con la clave publicable, un `insert` en `scores` con `game_id = 'plaga'` se acepta; con un `game_id` que no está en la lista se rechaza; un `update` y un `delete` se rechazan. `get_advisors` (security) no reporta avisos nuevos.
- [ ] `saveScore` con `gameId = 'plaga'` inserta la fila; con un id fuera de `REAL_GAME_IDS` devuelve el error genérico y no inserta.
- [ ] `/biblioteca` muestra la tarjeta PLAGA (SHOOTER, cover propia) y `/juegos/plaga` carga su detalle con el leaderboard vacío antes de la primera partida.
- [ ] `/juegos/plaga/jugar` muestra un `<canvas>` de 800×600 con el cañón en x = 400 sobre el raíl, 20 panales en las filas 1 a 10 (máximo 5 por fila), `Puntos: 0`, `Nivel: 1`, 3 vidas, `Pulsos: 3` y el banner "NIVEL 1", sin errores en consola.
- [ ] El gusano del nivel 1 entra por la izquierda con 10 segmentos y avanza de forma continua (sin saltos de casilla) a 140 px/s.
- [ ] Las flechas ← → mueven el cañón a 300 px/s sin salir de x 20..780; ↑ y ↓ no hacen nada.
- [ ] `Espacio` dispara; mantenerlo dispara a ráfaga de un disparo cada 0,22 s; los disparos suben a 800 px/s y desaparecen al salir o al impactar, sin atravesar nunca un segmento ni un panal.
- [ ] Un disparo contra un panal le resta 1 de resistencia (se ve agrietarse) y al segundo lo elimina y suma 5.
- [ ] Al chocar con un borde del lienzo o con un panal, la cabeza se detiene, baja 40 px a 240 px/s, invierte el sentido y sigue; si abajo hay un panal, lo aplasta sin puntos.
- [ ] El cuerpo sigue exactamente el camino de la cabeza, con esferas separadas 28 px de longitud de arco, también en las bajadas.
- [ ] Matar el segmento de cabeza original suma 50 × el multiplicador y uno de cuerpo suma 10 × el multiplicador; el valor se mantiene aunque un segmento pase a ser cabeza tras una división.
- [ ] Matar un segmento intermedio divide el gusano en dos trozos que siguen cada uno por su camino y sin saltos visibles; matar la cabeza o el último segmento no crea trozos extra. La cabeza del trozo nuevo queda alineada a una fila.
- [ ] El segmento muerto por disparo deja un panal de 2 puntos si estaba en las filas 1 a 10 y la casilla estaba libre; los muertos por pulso no dejan nada.
- [ ] El combo sube de ×1 a ×5 con segmentos muertos por disparo, se muestra en el HUD solo si es mayor que ×1, y vuelve a ×1 si pasan 1,5 s sin matar un segmento por disparo o al perder una vida; destruir un panal o fallar un disparo no lo cambia.
- [ ] `X` lanza el pulso: consume 1 existencia, barre una franja de 120 px de ancho entre `y = 0` y `y = 560` centrada en el cañón, destruye los panales sin puntos y mata los segmentos sumando su valor × 1 sin tocar el combo; tras lanzarlo hay 0,6 s de enfriamiento y con 0 existencias no hace nada. No funciona durante la intro ni el banner de nivel superado.
- [ ] Las existencias de pulso empiezan en 3, suben 1 al superar cada nivel y nunca pasan de 5.
- [ ] Cuando la cabeza de un trozo llega a `y ≥ 560`, ese trozo se descarta sin puntos, se pierde exactamente 1 vida, el combo vuelve a ×1 y la barra de Vidas baja; dos trozos que lleguen a la vez cuestan 2 vidas.
- [ ] La velocidad sube 15 px/s por nivel hasta 215 px/s en el nivel 6; el gusano del nivel L tiene `8 + 2 × L` segmentos.
- [ ] Sin trozos en pantalla se suma `200 × nivel`, aparece "NIVEL SUPERADO" 1,5 s y empieza el siguiente nivel con los panales, las vidas y la puntuación conservados; `Nivel: N` y la barra se actualizan.
- [ ] Superar el nivel 6 suma `300 × vidas restantes` más `100 × pulsos sin usar` y abre el modal "FIN DEL JUEGO" con el puntaje correcto (máximo 11 850); perder la tercera vida también lo abre.
- [ ] La barra de la plataforma muestra Jugador, Puntuación, Vidas y Nivel con los mismos valores que el HUD del canvas y se actualiza al cambiar.
- [ ] Las flechas, `Espacio` y `X` no hacen scroll en la página.
- [ ] `P`, `Escape` y `Enter` no pausan; no hay overlay de pausa ni de fin dentro del canvas.
- [ ] PAUSA congela cañón, disparos, gusano y los temporizadores de combo, pulso y fase; las teclas se descartan en pausa y REANUDAR continúa sin salto.
- [ ] FIN abre el modal "FIN DEL JUEGO" con el puntaje actual y el juego queda congelado con el último frame dibujado; escribir las iniciales (incluidas flechas, `Espacio` y `x`) no mueve el cañón, no dispara, no lanza el pulso ni hace scroll.
- [ ] Guardar con iniciales `abc` inserta en `scores` una fila con `game_id = 'plaga'`, `name = 'ABC'` y el puntaje correcto; aparece en el top 10 de `/juegos/plaga` y en la pestaña PLAGA de `/salon`, y `best` y `plays` la reflejan.
- [ ] "JUGAR DE NUEVO" empieza una partida limpia: puntaje 0, nivel 1, 3 vidas, 3 pulsos, combo ×1, panales nuevos y gusano de 10 segmentos.
- [ ] Cambiar la skin desde la nav cambia los colores sin reiniciar la partida; `clasico` se ve legible sobre fondo oscuro.
- [ ] Salir de la ruta no deja `requestAnimationFrame` ni listeners (teclado y `blur`); en Strict Mode hay un solo motor y un disparo solo sale una vez por pulsación.
- [ ] El registro tiene `touch` con ◀ ▶, A y B activos y ▲ ▼ desactivados; en menos de 768 px el mando mueve el cañón, dispara y lanza el pulso.
- [ ] Los demás juegos reales siguen funcionando y guardando igual que antes.
- [ ] A 1280 px y 375 px el canvas se ve completo, sin deformarse y sin scroll horizontal; sin errores de consola ni de hidratación.
- [ ] `references/implemented-games.md` tiene la fila de `plaga` con su spec.

## Decisions

- **Sí:** misma forma que Asteroids (`createXxx(canvas, callbacks)`, `runId`, `paused`, callbacks en `ref`, motor sin React). Decidida en la spec 05.
- **Sí:** guardado con `saveScore` y RLS por lista de ids. Decidido en la spec 06; esta spec amplía la política `scores_insert_real_games` a `plaga`.
- **Sí:** entrada nueva `plaga` con `sort_order = 5` (Propuesta a revisar: sigue a `frogger = 4`). **No:** reutilizar un `sort_order` ya ocupado.
- **Sí:** id `plaga`, título PLAGA, `SHOOTER` y `cyan`, tal como figura en el TODO de `game-planner`. **No:** nombres de clásicos del género ni sus términos (el gusano es una "oruga de esferas", los obstáculos son "panales").
- **Sí:** gusano continuo con rastro y `dt`; sin acumulador de pasos. **No:** movimiento por casillas (es la variante A).
- **Sí:** cañón en raíl horizontal y vidas perdidas por trozos que llegan al suelo, sin contacto con la nave. **No:** zona libre de movimiento y muerte por contacto (variante A). Propuesta a revisar: hace que partir el gusano sea táctica y no solo premio.
- **Sí:** cada trozo que llega al suelo cuesta una vida, aunque lleguen varios. **No:** una sola vida por gusano: no habría riesgo en partirlo.
- **Sí:** pulso con `X`, existencias 3 (máximo 5) y `+1` por nivel. **No:** pulso ilimitado ni con enfriamiento solo: borraría la tensión del suelo. Propuesta a revisar: el pulso mata sin dejar panales y sin combo para acotar la puntuación.
- **Sí:** combo ×1 a ×5 solo por segmentos muertos por disparo, con 1,5 s de caducidad. **No:** combo por panales o por pulso (la puntuación máxima no cuadraría con las reglas y el pulso sería la mejor forma de puntuar).
- **Sí:** el valor del segmento (50 o 10) viaja con él. **No:** valor por "ser cabeza ahora": disparar siempre a la cabeza haría valer cada segmento 50 y rompería la cota de puntuación.
- **Sí:** la cabeza del trozo nuevo se alinea a la fila más cercana (desfase máximo de 20 px). **No:** conservar la `y` exacta: desalinea la detección de panales por fila. Propuesta a revisar tras jugar el paso 11.
- **Sí:** panales de 2 puntos sin regeneración. **No:** rellenar entre niveles (complica la cota de puntuación).
- **Sí:** 6 niveles y victoria al superarlo, con bonus por vidas y pulsos sin usar. **No:** niveles infinitos (la puntuación máxima no se acotaría y la partida podría pasar de 10 minutos).
- **Sí:** el gusano entra durante la intro, sin esperar una tecla; el pulso queda bloqueado hasta `playing`. **No:** pulso en la intro (podría vaciar el campo antes de que el gusano entre).
- **Sí:** `hud: { lives: true, level: true }` y `touch` con ◀ ▶, A (disparo) y B (pulso). **No:** ▲ ▼ activos (no hay movimiento vertical).
- **Sí:** solo ← →, `Espacio` y `X`; la pausa es el botón PAUSA de `GamePlayer`. Mismo criterio que las specs 09 y 10: dos fuentes de pausa dejarían a React y al motor fuera de sincronía.
- **Sí:** sin assets ni sonido; todo con primitivas del canvas. **No:** sprites ni audio externos (no hay material en `references/source-assets/` para este juego).
- **Sí:** conservar el HUD dibujado en el canvas además de la barra de la plataforma, como Asteroids, Arkanoid y Víbora.
- **Sí:** victoria y derrota disparan el mismo `onGameOver` y abren el mismo modal. Mismo criterio que las specs 09 y 10.
- **Sí:** consultar `node_modules/next/dist/docs/` antes de escribir código Next.js y usar `/frontend-design` para la cover y el ajuste del marco CRT.

## Risks

| Riesgo                                                                                 | Mitigación                                                                                                                                                                                |
| -------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Parecerse demasiado a un clásico concreto                                              | Título, panales, raíl con pulso y combo, valores, niveles y arte son propios; el cañón no se mueve en vertical. Se revisa en el paso 11 que ningún texto ni forma remita al original.     |
| La división del rastro produce saltos visibles en el cuerpo del trozo nuevo            | El rastro se recorta desde el punto exacto del segmento `k + 1` y la cabeza nueva se alinea a una fila; el paso 11 lo comprueba y, si hay salto, se ajusta el recorte sin cambiar reglas. |
| Cabeza nueva alineada a la fila cae dentro de un panal                                 | La comprobación de panal de modo `horizontal` la hace bajar de inmediato en el primer frame; se verifica con una división junto a un panal.                                               |
| Un disparo atraviesa un segmento o un panal por la velocidad                           | Con `dt` ≤ 0,05 s el disparo avanza 40 px por frame y se comprueba el barrido contra los círculos de 13 px y las casillas, eligiendo el impacto más cercano.                              |
| La longitud del rastro crece sin límite                                                | Se recortan los puntos más allá de `(segmentos + 1) × 28 px` en cada frame.                                                                                                               |
| Trozos demasiado numerosos: llegan al suelo en bloque y la partida acaba en segundos   | Es parte del diseño (partir es doble filo) y el pulso es la salida; si se juega demasiado duro, se baja `v` o se sube el número de vidas en otra spec.                                    |
| El pulso hace la puntuación trivial                                                    | Mata a ×1 sin combo, no deja panales, está limitado a 5 existencias y su enfriamiento es de 0,6 s; sin pulsos sin usar el bonus de victoria baja.                                         |
| `Espacio` o `X` con foco en un botón de `GamePlayer` lo activan o escriben en un campo | `input` hace `preventDefault` fuera de `input`/`textarea` e ignora los eventos con foco en ellos; el criterio de iniciales lo comprueba.                                                  |
| Strict Mode monta el motor dos veces                                                   | `destroy` cancela el rAF y hace `detach`; el efecto del motor depende solo de `runId`. Se comprueba en desarrollo con una pulsación = un disparo.                                         |
| Teclas llegan al motor con el modal abierto                                            | El motor está en pausa mientras el modal está abierto, `setActive(false)` descarta las teclas y `input` ignora los eventos con foco en `input`/`textarea`.                                |
| El nombre de la migración no coincide con la versión remota                            | Comprobar con `list_migrations` tras `apply_migration` y renombrar el archivo.                                                                                                            |
| Olvidar `REAL_GAME_IDS`, la política RLS o el registro                                 | El criterio de guardado falla o `/juegos/plaga/jugar` da 404; la migración y `REAL_GAME_IDS` van en el paso 2 y el registro en el 8.                                                      |
| Los puntajes superan 10 000 000                                                        | No aplica: la cota teórica es 11 850.                                                                                                                                                     |
| `neon` y `retro` quedan sin hacer si se usa `/spec-impl` en lugar de `/spec-impl-game` | El paso 13 lo recuerda; con `/spec-impl` hay que lanzar `skin-designer` y `mobile-porter`, en ese orden, a mano.                                                                          |
| Escalar el canvas por CSS lo ve algo borroso (no hay `devicePixelRatio`)               | Se acepta, como en los demás juegos reales; si molesta, se aborda en otra spec.                                                                                                           |

## What is **not** in this spec

- Sonido o música y assets externos.
- Enemigos extra, mejoras de disparo permanentes, jefes, dificultad elegible o más de 6 niveles.
- Regeneración de panales o vidas extra por puntos.
- Un modal distinto para la victoria.
- Las skins `neon` y `retro` y la revisión del mando táctil (las hacen `skin-designer` y `mobile-porter`).
- Auth, `user_id`, antitrampas o rate limiting.
- Cambios en `leaderboard.tsx`, `hall-board.tsx`, `/salon`, `app/lib/games.ts` o `game-player.tsx`.
- Tests automatizados.

Cada uno de estos puntos, si se aborda, va en su propio spec.
