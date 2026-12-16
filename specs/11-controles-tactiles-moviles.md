# SPEC 11 — Controles táctiles para jugar en el móvil

> **Status:** Implementado
> **Depends on:** SPEC 05, SPEC 07, SPEC 09, SPEC 10
> **Date:** 2026-12-15
> **Objective:** Permitir jugar a los cuatro juegos reales en pantallas de menos de 768 px con un mando táctil (D-pad y botones A/B) bajo el canvas, sin el HUD global y conservando el teclado.

## Por qué existe este spec

Hoy los cuatro motores solo leen el teclado (Arkanoid también el ratón), así que en un móvil los juegos no se pueden controlar. Además, `GamePlayer` pinta encima del canvas un HUD global (Jugador, Puntuación, Vidas, Nivel y los botones PAUSA, FIN y SALIR) que en una pantalla de 375 px ocupa media pantalla y deja el canvas pequeño (ver la captura de referencia del usuario, `idea-canvas-controls.png`).

La captura define el diseño que busca el usuario:

- El **canvas** arriba, a ancho completo.
- El **HUD global tachado**: en móvil se elimina y bastan los HUD que cada juego ya dibuja en su canvas (`Puntos:`, `Nivel:`, vidas; Tetris, su panel lateral).
- Un **mando abajo**: D-pad a la izquierda y dos botones (A y B) a la derecha, como en una consola portátil.

Los motores ya aceptan las teclas por `window` (`keydown`/`keyup` con `KeyboardEvent.code`), por lo que el mando **emite eventos de teclado sintéticos** y no se toca ningún motor.

## Scope

**In:**

- Componente cliente `app/components/touch-controls.tsx` con el mando: D-pad (▲ ▼ ◀ ▶) a la izquierda, botones **A** y **B** a la derecha y, centrada debajo de ambos, una franja con tres controles: **PAUSA/REANUDAR**, un `<select>` nativo de **skin** y **SALIR**.
- El mando es **idéntico en los cuatro juegos**; los botones que un juego no usa se muestran **deshabilitados** (grises, sin respuesta). Qué usa cada juego se declara en el registro (`app/games/registry.ts`).
- Mapeo a las teclas que los motores ya entienden:

  | Control | Tecla (`code`) | Asteroids       | Tetris            | Arkanoid | Snake        |
  | ------- | -------------- | --------------- | ----------------- | -------- | ------------ |
  | ▲       | `ArrowUp`      | propulsar       | rotar             | —        | girar arriba |
  | ▼       | `ArrowDown`    | —               | bajar             | —        | girar abajo  |
  | ◀       | `ArrowLeft`    | girar a la izq. | mover a la izq.   | paleta ← | girar izq.   |
  | ▶       | `ArrowRight`   | girar a la der. | mover a la der.   | paleta → | girar der.   |
  | A       | `Space`        | disparar        | caída instantánea | —        | —            |
  | B       | `KeyX`         | —               | rotar             | —        | —            |

- Cada pulsación táctil emite `keydown` al tocar y `keyup` al soltar (o al cancelar el toque o salir del botón); mantener pulsado ◀ ▶ ▼ repite `keydown` (retardo 250 ms, intervalo 80 ms) para que Tetris desplace piezas de forma continua. Asteroids y Arkanoid leen teclas mantenidas y no se alteran por la repetición.
- **Versión móvil** activada solo por CSS con `@media (max-width: 767px)`: se oculta el HUD global (`.player-hud`) y se muestra el mando (`.touch-controls`, oculto en ≥ 768 px). Sin JS de detección, así que no hay diferencias de hidratación.
- El **teclado sigue funcionando** en la versión móvil (y en escritorio nada cambia): el mando suma una vía de entrada, no sustituye a la otra.
- La franja con PAUSA, skin y SALIR reutiliza el estado de `GamePlayer` (`paused`, `setPaused`) y el contexto de skin (`useSkin`, `SKIN_IDS`, `SKIN_LABELS`).
- Evitar gestos del navegador sobre el mando: `touch-action: none`, `user-select: none`, `-webkit-touch-callout: none` y `contextmenu` cancelado, para que mantener pulsado no seleccione, haga zoom ni haga scroll.
- Ajuste de espacio del reproductor en < 768 px: márgenes y relleno reducidos de `.av-player` y `.crt` para que canvas y mando quepan en pantalla sin scroll en un móvil de 375×667, y se oculta la barra inferior del marco (`.crt-bottom`), que a ese ancho se parte en varias líneas.
- Maquetación del modal "FIN DEL JUEGO" en < 768 px: el campo de iniciales y GUARDAR PUNTUACIÓN se apilan y el botón ocupa todo el ancho, porque en una fila el botón se sale de la pantalla a 320-375 px.
- Actualizar `CLAUDE.md` (mando táctil, campo del registro y breakpoint).

**Out of scope (para futuros specs):**

- Arrastrar el dedo sobre el canvas de Arkanoid (la paleta solo se mueve con ◀ ▶ en móvil).
- Gestos de deslizamiento (swipe) en Snake o Tetris.
- Botón FIN en móvil: la partida termina por derrota o victoria; el contenido y el flujo del modal "FIN DEL JUEGO" no cambian.
- Orientación horizontal con el mando a los lados, bloqueo de orientación y pantalla completa.
- Vibración háptica, sonido al tocar y gamepad físico (Gamepad API).
- Pausa automática al cambiar de pestaña o al girar el móvil.
- Personalizar o reubicar el mando, o ajustar su tamaño.
- Rediseñar la nav global o el resto de rutas para móvil.
- Redimensionar el canvas (`devicePixelRatio`) o cambiar los motores.
- Tests automatizados (no hay runner configurado).

## Data model

Esta spec no introduce tablas ni cambios en Supabase. Solo añade un campo al registro y un componente.

```ts
// app/games/registry.ts
export type TouchButton = "up" | "down" | "left" | "right" | "a" | "b";

export interface RealGameEntry {
  Canvas: ComponentType<RealCanvasProps>;
  hud: { lives: boolean; level: boolean };
  touch: Record<TouchButton, boolean>; // true = el botón del mando está activo en este juego
}

// asteroids: up, left, right, a
// tetris:    up, down, left, right, a, b
// arkanoid:  left, right
// snake:     up, down, left, right
```

```ts
// app/components/touch-controls.tsx  ("use client")
interface TouchControlsProps {
  enabled: Record<TouchButton, boolean>; // viene de real.touch
  paused: boolean;
  onTogglePause: () => void;
  exitHref: string; // `/juegos/${game.id}`
}

// Mapeo interno (constante del módulo)
const KEY_BY_BUTTON: Record<TouchButton, string> = {
  up: "ArrowUp",
  down: "ArrowDown",
  left: "ArrowLeft",
  right: "ArrowRight",
  a: "Space",
  b: "KeyX",
};
// Emisión: window.dispatchEvent(new KeyboardEvent("keydown" | "keyup", { code }))
```

Convenciones:

- Breakpoint móvil: `max-width: 767px` (escritorio y tablet desde 768 px no cambian).
- Textos de la UI en español; la franja usa "PAUSA", "REANUDAR", "SALIR" y las etiquetas de `SKIN_LABELS`.
- El mando usa el sistema visual existente (`.btn`, paleta neón y variables de `:root`), diseñado con `/frontend-design`.

## Implementation plan

1. Leer en `node_modules/next/dist/docs/` lo relativo a Client Components, y repasar `CLAUDE.md` y las specs 05, 07, 09 y 10. Prueba manual: ninguna.
2. Añadir `TouchButton` y el campo `touch` a `RealGameEntry` y rellenarlo en las cuatro entradas de `app/games/registry.ts` según la tabla del modelo. Prueba manual: `npx tsc --noEmit`.
3. Crear `app/components/touch-controls.tsx` con el D-pad, A y B, la emisión de `KeyboardEvent` sintéticos (`pointerdown`/`pointerup`/`pointercancel`/`pointerleave`, captura del puntero, repetición de ◀ ▶ ▼) y el estado deshabilitado. Prueba manual: `npx tsc --noEmit` y `npm run lint`.
4. Añadir a `touch-controls.tsx` la franja PAUSA/REANUDAR, `<select>` de skin y SALIR (enlace a `exitHref`). Prueba manual: `npx tsc --noEmit` y `npm run lint`.
5. Renderizar `<TouchControls />` en `GamePlayer` bajo el marco CRT con `real.touch`, `paused`, `setPaused` y la ruta de salida. Prueba manual: a 1280 px no se ve y no cambia nada; a 375 px aparece (aún sin estilos finales) y no hay errores de consola.
6. CSS en `app/globals.css` (con `/frontend-design`): estilo del mando y de la franja, estado `:disabled`, `touch-action`/`user-select`, ocultar `.touch-controls` en ≥ 768 px y `.player-hud` en < 768 px, y compactar `.av-player` y `.crt` en móvil. Prueba manual: a 375×667 el canvas y el mando caben sin scroll horizontal y el canvas se ve completo.
7. Recorrido con Playwright MCP (capturas en `.playwright-screenshots/`) a 375×667 con toques emulados y también en el móvil real: jugar los cuatro juegos solo con el mando, comprobar teclas deshabilitadas, PAUSA/REANUDAR, skin, SALIR, fin de partida y guardado, y que el teclado sigue funcionando; a 1280 px comprobar que nada cambió. Corregir lo que falle.
8. Actualizar `CLAUDE.md` (mando táctil, campo `touch` del registro, y breakpoint de 768 px). Prueba manual: `npm run build`, `npm run lint` y `npx tsc --noEmit` sin errores.

## Acceptance criteria

- [ ] `npm run build`, `npm run lint` y `npx tsc --noEmit` terminan sin errores.
- [ ] A 767 px o menos, `/juegos/[id]/jugar` no muestra el HUD global (Jugador, Puntuación, Vidas, Nivel, PAUSA, FIN, SALIR) y sí muestra el canvas y el mando, para los cuatro juegos.
- [ ] A 768 px o más, `/juegos/[id]/jugar` es idéntica a antes: HUD global visible y sin mando.
- [ ] A 375×667 el canvas completo, el mando y la franja caben en la pantalla sin scroll vertical ni horizontal.
- [ ] El mando tiene D-pad (▲ ▼ ◀ ▶) a la izquierda, A y B a la derecha, y debajo, centrados, PAUSA, el selector de skin y SALIR.
- [ ] Los botones sin función en el juego actual están deshabilitados y no emiten teclas: Asteroids activa ▲ ◀ ▶ A; Tetris, los seis; Arkanoid, ◀ ▶; Snake, ▲ ▼ ◀ ▶.
- [ ] Asteroids se puede jugar solo con toques: ◀ ▶ giran, ▲ propulsa mientras se mantiene y A dispara.
- [ ] Tetris se puede jugar solo con toques: ◀ ▶ ▼ mueven y, al mantenerlos, repiten; ▲ y B rotan y A hace caer la pieza.
- [ ] Arkanoid se puede jugar solo con toques: mantener ◀ o ▶ mueve la paleta a velocidad constante y soltar la detiene.
- [ ] Snake se puede jugar solo con toques: la primera dirección válida arranca la partida y el D-pad gira la víbora sin marcha atrás.
- [ ] Soltar un botón (o sacar el dedo de él, o cancelar el toque) emite `keyup`: la nave de Asteroids deja de propulsar y la paleta de Arkanoid se detiene.
- [ ] Mantener pulsado un botón no abre el menú contextual, no selecciona texto, no hace zoom y no hace scroll de la página.
- [ ] PAUSA congela el juego, el botón pasa a REANUDAR y reanuda sin salto; con el juego en pausa los botones del mando no mueven nada.
- [ ] El `<select>` de skin cambia entre `clasico`, `neon` y `retro` sin recrear el motor, persiste en `localStorage["av_skin"]` y muestra la skin activa.
- [ ] SALIR lleva a `/juegos/<id>`.
- [ ] La puntuación se ve en el canvas de cada juego durante la partida (y las vidas o el nivel donde el juego los tiene), de modo que no hace falta el HUD global.
- [ ] En móvil, derrota o victoria abren el modal "FIN DEL JUEGO", se guarda la puntuación y "JUGAR DE NUEVO" reinicia con el mando funcionando.
- [ ] A 320 px y 375 px, el modal "FIN DEL JUEGO" muestra el campo de iniciales y GUARDAR PUNTUACIÓN completos y apilados, sin salirse de la pantalla ni provocar scroll horizontal.
- [ ] Con un teclado conectado (o en escritorio con la ventana estrecha) las flechas, Espacio y X siguen controlando los juegos, solas o combinadas con el mando.
- [ ] Los motores (`app/games/*/engine.ts` e `input.ts`) no tienen cambios en el diff de esta spec.
- [ ] Sin errores de consola ni de hidratación a 375 px y a 1280 px.
- [ ] `CLAUDE.md` documenta el mando táctil, el campo `touch` del registro y el breakpoint de 768 px.

## Decisions

- **Sí:** retirar el HUD global en < 768 px y apoyarse en los HUD de cada canvas. Decisión del usuario: aunque se compactara, seguiría ocupando mucho espacio. **No:** HUD compacto de una fila.
- **Sí:** mando idéntico en los cuatro juegos, con los botones sin uso deshabilitados (grises). Decisión del usuario; da una experiencia uniforme y deja claro qué se puede hacer. **No:** mando distinto por juego ni ocultar botones.
- **Sí:** D-pad a la izquierda y A/B a la derecha, como en las consolas arcade, y debajo, centrados, PAUSA, skin y SALIR (a modo de Start/Select). Decisión del usuario, basada en su captura. **No:** colocarlos entre el D-pad y los botones.
- **Sí:** la franja tiene PAUSA, skin y SALIR. **No:** botón FIN en móvil (decisión del usuario: son tres controles); la partida acaba por derrota o victoria.
- **Sí:** `<select>` nativo para la skin. Decisión del usuario; en móvil abre el selector del sistema, cómodo para tres opciones. **No:** botón que rota la skin.
- **Sí:** A = `Space` y B = `KeyX`. Decisión del usuario: usa solo teclas que los motores ya entienden (Tetris recibe rotar con B, además de ▲).
- **Sí:** emitir `KeyboardEvent` sintéticos en `window`. Los cuatro motores ya escuchan ahí, así que no hay que tocarlos y el teclado y el mando conviven sin código nuevo en la entrada. **No:** añadir un API de entrada táctil a cada motor (cuatro cambios y más riesgo).
- **Sí:** activar la versión móvil con `max-width: 767px` solo por CSS. Decisión del usuario (ancho < 768 px). **No:** `(pointer: coarse)` ni JS (`matchMedia`): CSS evita diferencias de hidratación. Consecuencia aceptada: un móvil en horizontal (≥ 768 px de ancho) ve el HUD global y no el mando.
- **Sí:** el teclado sigue activo en la versión móvil. Decisión del usuario.
- **Sí:** flechas del D-pad dibujadas con CSS (`::after` con `clip-path`, mismo tamaño y rotadas). Decisión del usuario tras ver que los glifos ▲ ▼ ◀ ▶ de la fuente miden distinto. **No:** usar los glifos de texto.
- **Sí:** A y B en diagonal casi tocándose, con B 30 px más a la izquierda, y D-pad algo más a la izquierda. Ajuste pedido por el usuario sobre el primer diseño (rejilla 2×2 con hueco).
- **Sí:** ocultar `.crt-bottom` en móvil. A 320-375 px se parte en varias líneas y ocupa un espacio que necesita el mando. **No:** reducir su tipografía.
- **Sí:** apilar el campo de iniciales y el botón de guardar del modal de fin en móvil. Decisión del usuario, que vio el botón salirse de la pantalla; se mueve al alcance porque un criterio exige poder guardar la puntuación en móvil. Solo cambia la maquetación, no el contenido ni el flujo.
- **Sí:** en Arkanoid, solo ◀ ▶ en móvil, sin arrastrar el dedo. Decisión del usuario; mantiene el mando idéntico y los motores intactos.
- **Sí:** repetir `keydown` al mantener ◀ ▶ ▼ (250 ms de retardo, 80 ms de intervalo). Tetris encola cada `keydown` y no tiene movimiento continuo; en Asteroids y Arkanoid la repetición no cambia nada porque leen el estado de la tecla.
- **Sí:** mantener la nav global y las demás rutas sin cambios. El objetivo es jugar, no rediseñar el sitio para móvil.
- **Sí:** consultar `node_modules/next/dist/docs/` antes de escribir código Next.js y usar `/frontend-design` para el mando.

## Risks

| Riesgo                                                                                                       | Mitigación                                                                                                                                                |
| ------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Un canvas no muestra puntos, vidas o nivel (sin HUD global no habría dónde verlos)                           | Criterio de aceptación explícito; si falta alguno en un juego, se anota y se resuelve en otra spec o en el paso 8 si es mínimo.                           |
| Eventos táctiles perdidos: el dedo se desliza fuera del botón y la tecla queda "pulsada" (nave que propulsa) | Captura del puntero y `keyup` en `pointerup`, `pointercancel` y `pointerleave`; el `keyup` también se emite al desmontar el mando o al pasar a pausa.     |
| Dos botones mantenidos a la vez (◀ y A) no funcionan en algún navegador                                      | `pointer events` admiten multitoque; se comprueba en el móvil real en el paso 8.                                                                          |
| `KeyboardEvent` sintético con `target = window` no pasa el filtro `isTextTarget` de los motores              | Es el comportamiento deseado (no es un input); se verifica jugando con el modal cerrado y escribiendo iniciales en el modal sin que se muevan las piezas. |
| El navegador hace zoom por doble toque o scroll al pulsar rápido sobre el mando                              | `touch-action: none` en el mando y `user-select: none`; se comprueba en el móvil real.                                                                    |
| En un móvil muy bajo (< 600 px de alto) no cabe todo sin scroll                                              | Se acepta scroll vertical en pantallas muy pequeñas; el criterio se mide en 375×667.                                                                      |
| Un móvil en horizontal supera los 768 px y vuelve al HUD sin mando                                           | Aceptado y anotado; la orientación horizontal queda para otra spec.                                                                                       |
| El `<select>` nativo roba el foco al teclado                                                                 | Tras elegir skin se hace `blur` del select para que las flechas vuelvan al juego.                                                                         |
| Strict Mode monta el mando dos veces                                                                         | El componente no registra listeners globales: solo emite eventos y limpia teclas pendientes al desmontarse.                                               |

## What is **not** in this spec

- Arrastrar el dedo en Arkanoid, swipes en Snake o Tetris.
- Botón FIN en móvil.
- Orientación horizontal, bloqueo de orientación o pantalla completa.
- Vibración, sonido al tocar o Gamepad API.
- Pausa automática al cambiar de pestaña o girar el móvil.
- Cambios en los motores, en la nav global, en otras rutas o en el contenido y el flujo del modal de fin.
- `devicePixelRatio` o cambios de resolución del canvas.
- Tests automatizados.

Cada uno de estos puntos, si se aborda, va en su propio spec.
