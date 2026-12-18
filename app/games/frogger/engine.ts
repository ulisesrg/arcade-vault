// Motor de Frogger: estado, bucle con requestAnimationFrame, update y draw.
// Diseñado desde cero (no hay código de referencia). No usa variables globales ni
// `document`: todo vive dentro de createFrogger(). Las reglas puras están en frogger.ts.
// Todo se dibuja con primitivas del canvas: no hay assets que cargar.

import {
  CANVAS_H,
  CANVAS_W,
  CELL,
  GOAL_COLS,
  GOAL_WIDTH,
  HOP_MS,
  MAX_DT,
  ROW_GOALS,
  ROW_HUD,
  ROW_RIVER_BOT,
  ROW_RIVER_TOP,
  ROW_ROAD_BOT,
  ROW_ROAD_TOP,
  ROW_SAFE_MID,
  ROW_START,
  type Dir,
} from "./constants";
import {
  advanceHop,
  advanceLanes,
  checkHazards,
  createInitialState,
  loseLife,
  resolveLanding,
  rideFrog,
  roundTimeFor,
  startHop,
  type Entity,
  type Lane,
} from "./frogger";
import { createInput } from "./input";
import { FROGGER_SKINS, type FroggerPalette } from "./skins";
import { DEFAULT_SKIN, type SkinId } from "../skins";

export interface FroggerCallbacks {
  onScore: (score: number) => void; // al cambiar la puntuación
  onLives: (lives: number) => void; // al perder una vida (y al iniciar, con 3)
  onLevel: (level: number) => void; // al subir de nivel (y al iniciar, con 1)
  onGameOver: () => void; // una sola vez, al quedarse sin vidas
}

export interface FroggerHandle {
  pause: () => void;
  resume: () => void; // reinicia la marca de tiempo
  setSkin: (id: SkinId) => void; // cambia la paleta sin reiniciar la partida
  destroy: () => void; // cancela el rAF y quita los listeners
}

const START_MESSAGE = "PULSA UNA FLECHA PARA EMPEZAR";

const FACING_ANGLE: Record<Dir, number> = {
  up: 0,
  right: Math.PI / 2,
  down: Math.PI,
  left: -Math.PI / 2,
};

export function createFrogger(
  canvas: HTMLCanvasElement,
  callbacks: FroggerCallbacks,
  options: { skin?: SkinId } = {},
): FroggerHandle {
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Frogger: el canvas no tiene contexto 2D");

  let pal: FroggerPalette = FROGGER_SKINS[options.skin ?? DEFAULT_SKIN];
  const input = createInput();

  // ── Estado ──────────────────────────────────────────────────────────────────
  const state = createInitialState();
  let facing: Dir = "up";
  let pendingDir: Dir | null = null; // un solo salto en espera mientras la rana salta

  let started = false; // false hasta la primera flecha: nada se mueve ni corre el tiempo
  let finished = false; // sin vidas: el bucle ya no se reanuda
  let paused = false;
  let destroyed = false;
  let rafId: number | null = null;
  let lastTime: number | null = null;

  // Callbacks solo cuando el valor cambia.
  let lastScore = 0;
  let lastLives = -1;
  let lastLevel = 0;
  let gameOverNotified = false;

  function sync(): void {
    if (state.score !== lastScore) {
      lastScore = state.score;
      callbacks.onScore(state.score);
    }
    if (state.lives !== lastLives) {
      lastLives = state.lives;
      callbacks.onLives(state.lives);
    }
    if (state.level !== lastLevel) {
      lastLevel = state.level;
      callbacks.onLevel(state.level);
    }
  }

  // ── Update ──────────────────────────────────────────────────────────────────
  function applyInput(): void {
    const dirs = input.drain();
    if (dirs.length > 0) pendingDir = dirs[dirs.length - 1];
    const frog = state.frog;
    if (!frog.animating && pendingDir) {
      if (startHop(frog, pendingDir)) facing = pendingDir;
      pendingDir = null;
    }
  }

  /** Quita una vida; sin vidas, termina la partida. */
  function die(): void {
    const over = loseLife(state);
    facing = "up";
    pendingDir = null;
    sync(); // onLives(n) antes que onGameOver
    if (over) finish();
  }

  function finish(): void {
    finished = true;
    input.detach();
    draw(); // último frame con el HUD
    if (!gameOverNotified) {
      gameOverNotified = true;
      callbacks.onGameOver();
    }
  }

  function update(dt: number): void {
    // Espera: la primera flecha arranca la partida y se ejecuta como primer salto.
    if (!started) {
      const dirs = input.drain();
      if (dirs.length === 0) return;
      started = true;
      pendingDir = dirs[dirs.length - 1];
    }
    // La entidad que sostiene a la rana la arrastra: se mueve antes que los carriles.
    rideFrog(state, dt);
    advanceLanes(state.lanes, dt);
    applyInput();
    if (state.frog.animating && advanceHop(state.frog, dt * 1000)) {
      const result = resolveLanding(state);
      if (result === "dead") return die();
      if (result !== "none") {
        // La rana vuelve a la salida: una flecha pulsada durante el salto no debe ejecutarse allí.
        facing = "up";
        pendingDir = null;
      }
    }
    state.timeLeft = Math.max(0, state.timeLeft - dt);
    if (checkHazards(state)) return die();
    sync();
  }

  // ── Draw: utilidades ────────────────────────────────────────────────────────
  /** Enciende el brillo (si la skin lo tiene); `glowOff` lo restablece tras el trazo. */
  function glowOn(c: CanvasRenderingContext2D, color: string): void {
    if (pal.glow <= 0) return;
    c.shadowColor = color;
    c.shadowBlur = pal.glow;
  }

  function glowOff(c: CanvasRenderingContext2D): void {
    if (pal.glow > 0) c.shadowBlur = 0;
  }

  /** Con `blocky` redondea a píxel entero para bordes duros. */
  function px(v: number): number {
    return pal.blocky ? Math.round(v) : v;
  }

  /** Rueda: círculo, o cuadrado en `blocky`. */
  function wheel(c: CanvasRenderingContext2D, x: number, y: number): void {
    if (pal.blocky) {
      c.fillRect(px(x) - 4, px(y) - 4, 8, 8);
      return;
    }
    c.beginPath();
    c.arc(x, y, 4, 0, Math.PI * 2);
    c.fill();
  }

  // ── Draw: zonas ─────────────────────────────────────────────────────────────
  function fillRows(c: CanvasRenderingContext2D, from: number, to: number) {
    c.fillRect(0, from * CELL, CANVAS_W, (to - from + 1) * CELL);
  }

  /**
   * Fila de bocas: seto con textura (matorrales, o bloques en `blocky`). Solo las
   * bocas valen; el resto mata, así que no debe parecer césped de descanso.
   */
  function drawHedge(c: CanvasRenderingContext2D): void {
    const y0 = ROW_GOALS * CELL;
    c.fillStyle = pal.hedge;
    c.fillRect(0, y0, CANVAS_W, CELL);
    c.fillStyle = pal.hedgeLeaf;
    const unit = CELL / 2;
    for (let i = 0; i < CANVAS_W / unit; i++) {
      if (pal.blocky) {
        for (let j = 0; j < 2; j++) {
          if ((i + j) % 2 === 0)
            c.fillRect(i * unit, y0 + j * unit, unit, unit);
        }
      } else {
        c.beginPath();
        c.arc(
          (i + 0.5) * unit,
          y0 + (i % 2 === 0 ? 11 : 29),
          11,
          0,
          Math.PI * 2,
        );
        c.fill();
      }
    }
  }

  function drawZones(c: CanvasRenderingContext2D): void {
    c.fillStyle = pal.background;
    c.fillRect(0, 0, CANVAS_W, CANVAS_H);

    drawHedge(c);
    c.fillStyle = pal.river;
    fillRows(c, ROW_RIVER_TOP, ROW_RIVER_BOT);
    c.fillStyle = pal.safe;
    fillRows(c, ROW_SAFE_MID, ROW_SAFE_MID);
    c.fillStyle = pal.road;
    fillRows(c, ROW_ROAD_TOP, ROW_ROAD_BOT);
    c.fillStyle = pal.safe;
    fillRows(c, ROW_START, ROW_START);

    // Olas del río: guiones desfasados por carril (solo si la skin los define).
    if (pal.riverWave) {
      c.strokeStyle = pal.riverWave;
      c.lineWidth = 2;
      c.setLineDash([10, 38]);
      for (let row = ROW_RIVER_TOP; row <= ROW_RIVER_BOT; row++) {
        c.lineDashOffset = row * 17;
        c.beginPath();
        c.moveTo(0, row * CELL + CELL / 2);
        c.lineTo(CANVAS_W, row * CELL + CELL / 2);
        c.stroke();
      }
      c.setLineDash([]);
      c.lineDashOffset = 0;
    }

    // Marcas entre carriles de la carretera.
    c.strokeStyle = pal.roadMarking;
    c.lineWidth = 2;
    c.setLineDash([18, 18]);
    c.beginPath();
    for (let row = ROW_ROAD_TOP + 1; row <= ROW_ROAD_BOT; row++) {
      c.moveTo(0, row * CELL);
      c.lineTo(CANVAS_W, row * CELL);
    }
    c.stroke();
    c.setLineDash([]);

    // Bocas de destino.
    for (let i = 0; i < GOAL_COLS.length; i++) {
      const x = GOAL_COLS[i] * CELL;
      const y = ROW_GOALS * CELL + 4;
      const w = GOAL_WIDTH * CELL;
      c.fillStyle = pal.goalMouth;
      c.fillRect(x, y, w, CELL - 8);
      c.strokeStyle = pal.goalBorder;
      c.lineWidth = 2;
      glowOn(c, pal.goalBorder);
      c.strokeRect(x + 1, y + 1, w - 2, CELL - 10);
      glowOff(c);
      if (state.goals[i])
        drawFrog(c, x + w / 2, y + (CELL - 8) / 2, "up", 1, 0);
    }
  }

  // ── Draw: entidades ─────────────────────────────────────────────────────────
  function drawCar(c: CanvasRenderingContext2D, lane: Lane, e: Entity): void {
    const x = px(e.col * CELL + 3);
    const y = lane.row * CELL + 7;
    const w = px(e.width * CELL - 6);
    const h = CELL - 14;
    const body = pal.cars[e.variant % pal.cars.length];
    c.fillStyle = body;
    glowOn(c, body);
    c.beginPath();
    c.roundRect(x, y, w, h, pal.blocky ? 0 : 5);
    c.fill();
    glowOff(c);
    // Parabrisas en el lado hacia el que avanza.
    c.fillStyle = pal.carWheel;
    c.fillRect(lane.dir === 1 ? x + w - 12 : x + 5, y + 3, 7, h - 6);
    // Ruedas.
    for (const fx of [0.2, 0.8]) {
      for (const fy of [0, 1]) wheel(c, x + w * fx, y + h * fy);
    }
  }

  function drawTruck(c: CanvasRenderingContext2D, lane: Lane, e: Entity): void {
    const x = px(e.col * CELL + 2);
    const y = lane.row * CELL + 6;
    const w = px(e.width * CELL - 4);
    const h = CELL - 12;
    const cab = CELL * 0.8;
    const trailerX = lane.dir === 1 ? x : x + cab;
    const cabX = lane.dir === 1 ? x + w - cab : x;
    c.fillStyle = pal.truck;
    glowOn(c, pal.truck);
    c.fillRect(px(trailerX), y, px(w - cab), h);
    glowOff(c);
    c.fillStyle = pal.truckCab;
    glowOn(c, pal.truckCab);
    c.beginPath();
    c.roundRect(px(cabX), y, cab, h, pal.blocky ? 0 : 4);
    c.fill();
    glowOff(c);
    c.fillStyle = pal.carWheel;
    for (const fx of [0.15, 0.5, 0.85]) {
      for (const fy of [0, 1]) wheel(c, x + w * fx, y + h * fy);
    }
  }

  function drawLog(c: CanvasRenderingContext2D, lane: Lane, e: Entity): void {
    const x = px(e.col * CELL + 1);
    const y = lane.row * CELL + 5;
    const w = px(e.width * CELL - 2);
    const h = CELL - 10;
    c.fillStyle = pal.log;
    glowOn(c, pal.log);
    c.beginPath();
    c.roundRect(x, y, w, h, pal.blocky ? 0 : 8);
    c.fill();
    glowOff(c);
    c.strokeStyle = pal.logGrain;
    c.lineWidth = 2;
    c.beginPath();
    for (const fy of [0.33, 0.66]) {
      c.moveTo(x + 8, y + h * fy);
      c.lineTo(x + w - 8, y + h * fy);
    }
    c.stroke();
  }

  function drawTurtles(c: CanvasRenderingContext2D, lane: Lane, e: Entity) {
    const cy = (lane.row + 0.5) * CELL;
    for (let i = 0; i < e.width; i++) {
      const cx = (e.col + i + 0.5) * CELL;
      const tx = px(cx);
      const ty = px(cy);
      if (e.submerged) {
        c.strokeStyle = pal.turtleSubmerged;
        c.lineWidth = 2;
        if (pal.turtleSubmergedDash > 0) {
          c.setLineDash([pal.turtleSubmergedDash, pal.turtleSubmergedDash]);
        }
        if (pal.blocky) {
          c.strokeRect(tx - 14, ty - 14, 28, 28);
        } else {
          c.beginPath();
          c.arc(cx, cy, 14, 0, Math.PI * 2);
          c.stroke();
        }
        c.setLineDash([]);
        continue;
      }
      c.fillStyle = pal.turtle;
      glowOn(c, pal.turtle);
      if (pal.blocky) {
        c.fillRect(tx - 15, ty - 15, 30, 30);
      } else {
        c.beginPath();
        c.arc(cx, cy, 15, 0, Math.PI * 2);
        c.fill();
      }
      glowOff(c);
      c.fillStyle = pal.turtleShell;
      if (pal.blocky) {
        c.fillRect(tx - 9, ty - 9, 18, 18);
      } else {
        c.beginPath();
        c.arc(cx, cy, 9, 0, Math.PI * 2);
        c.fill();
      }
    }
  }

  function drawLanes(c: CanvasRenderingContext2D): void {
    for (const lane of state.lanes) {
      for (const e of lane.entities) {
        if (e.kind === "car") drawCar(c, lane, e);
        else if (e.kind === "truck") drawTruck(c, lane, e);
        else if (e.kind === "log") drawLog(c, lane, e);
        else drawTurtles(c, lane, e);
      }
    }
  }

  // ── Draw: rana ──────────────────────────────────────────────────────────────
  /** `jump` va de 0 a 1 durante el salto: estira las patas y agranda la rana. */
  function drawFrog(
    c: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    dir: Dir,
    scale: number,
    jump: number,
  ): void {
    c.save();
    c.translate(cx, cy);
    c.rotate(FACING_ANGLE[dir]);
    c.scale(scale, scale);
    glowOn(c, pal.frog);
    c.fillStyle = pal.frog;
    // Patas: cortas en reposo, extendidas en el salto.
    const reach = 11 + jump * 6;
    for (const sx of [-1, 1]) {
      for (const sy of [-1, 1]) {
        if (pal.blocky) {
          c.fillRect(Math.round(sx * reach) - 4, sy * 8 - 3, 8, 6);
          continue;
        }
        c.beginPath();
        c.ellipse(sx * reach, sy * 8, 5, 3.5, sx * sy * 0.5, 0, Math.PI * 2);
        c.fill();
      }
    }
    // Cuerpo: elipse de 28 × 24 (rectángulo de 26 × 22 en `blocky`).
    if (pal.blocky) {
      c.fillRect(-13, -11, 26, 22);
    } else {
      c.beginPath();
      c.ellipse(0, 0, 14, 12, 0, 0, Math.PI * 2);
      c.fill();
    }
    glowOff(c);
    // Ojos.
    for (const sx of [-1, 1]) {
      c.fillStyle = pal.frogEye;
      if (pal.blocky) {
        c.fillRect(sx * 7 - 3, -11, 6, 6);
      } else {
        c.beginPath();
        c.arc(sx * 7, -8, 4, 0, Math.PI * 2);
        c.fill();
      }
      c.fillStyle = pal.frogPupil;
      if (pal.blocky) {
        c.fillRect(sx * 7 - 1, -10, 2, 3);
      } else {
        c.beginPath();
        c.arc(sx * 7, -9, 2, 0, Math.PI * 2);
        c.fill();
      }
    }
    c.restore();
  }

  function drawPlayer(c: CanvasRenderingContext2D): void {
    const f = state.frog;
    let col = f.col;
    let row = f.row;
    let jump = 0;
    if (f.animating) {
      const t = Math.min(f.animT / HOP_MS, 1);
      col += (f.targetCol - f.col) * t;
      row += (f.targetRow - f.row) * t;
      jump = Math.sin(t * Math.PI);
    }
    drawFrog(
      c,
      (col + 0.5) * CELL,
      (row + 0.5) * CELL,
      facing,
      1 + jump * 0.25,
      jump,
    );
  }

  // ── Draw: HUD interno ───────────────────────────────────────────────────────
  function drawHud(c: CanvasRenderingContext2D): void {
    c.font = "bold 18px monospace";
    c.textBaseline = "top";
    c.lineJoin = pal.blocky ? "miter" : "round";
    c.lineWidth = 4;
    c.strokeStyle = pal.hudOutline;
    c.fillStyle = pal.hudText;
    const y = ROW_HUD * CELL + 6;

    c.textAlign = "left";
    const score = `Puntos: ${state.score}`;
    c.strokeText(score, 12, y);
    c.fillText(score, 12, y);

    c.textAlign = "center";
    const level = `Nivel: ${state.level}`;
    c.strokeText(level, CANVAS_W / 2, y);
    c.fillText(level, CANVAS_W / 2, y);

    // Vidas: una rana pequeña por vida.
    for (let i = 0; i < state.lives; i++) {
      drawFrog(c, CANVAS_W - 24 - i * 30, ROW_HUD * CELL + 15, "up", 0.55, 0);
    }

    // Barra de tiempo: ancho proporcional, verde → amarillo → rojo.
    const ratio = state.timeLeft / roundTimeFor(state.level);
    c.fillStyle =
      ratio > 0.5 ? pal.timeOk : ratio > 0.25 ? pal.timeWarn : pal.timeLow;
    glowOn(c, c.fillStyle as string);
    c.fillRect(0, ROW_HUD * CELL + 31, px(CANVAS_W * ratio), 6);
    glowOff(c);
  }

  function drawStartMessage(c: CanvasRenderingContext2D): void {
    const y = CANVAS_H * 0.5;
    c.fillStyle = pal.startBackdrop;
    c.fillRect(0, y - 28, CANVAS_W, 56);
    c.font = "bold 26px monospace";
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillStyle = pal.startText;
    c.fillText(START_MESSAGE, CANVAS_W / 2, y);
  }

  function draw(): void {
    const c = ctx!;
    drawZones(c);
    drawLanes(c);
    drawPlayer(c);
    drawHud(c);
    if (!started) drawStartMessage(c);
  }

  // ── Bucle ───────────────────────────────────────────────────────────────────
  function loop(ts: number): void {
    rafId = null;
    if (destroyed || paused || finished) return;
    const dt = lastTime === null ? 0 : Math.min((ts - lastTime) / 1000, MAX_DT);
    lastTime = ts;
    update(dt);
    if (finished) return; // finish() ya dibujó el último frame y avisó
    draw();
    rafId = requestAnimationFrame(loop);
  }

  function cancelLoop(): void {
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  }

  // ── Arranque ────────────────────────────────────────────────────────────────
  input.attach();
  sync(); // onLives(3) y onLevel(1) iniciales; onScore no cambia aún
  draw();
  rafId = requestAnimationFrame(loop);

  return {
    pause() {
      if (destroyed || paused) return;
      paused = true;
      cancelLoop();
      pendingDir = null;
      input.setActive(false); // descarta las flechas mientras dura la pausa
    },
    resume() {
      if (destroyed || !paused) return;
      paused = false;
      if (finished) return; // tras el fin, resume no revive el bucle
      // Evita el salto de dt tras la pausa.
      lastTime = null;
      input.setActive(true);
      rafId = requestAnimationFrame(loop);
    },
    setSkin(id) {
      pal = FROGGER_SKINS[id];
      // En pausa o tras el fin no corre el bucle: redibuja para ver el cambio.
      if (!destroyed && (paused || finished)) draw();
    },
    destroy() {
      if (destroyed) return;
      destroyed = true;
      cancelLoop();
      input.detach();
    },
  };
}
