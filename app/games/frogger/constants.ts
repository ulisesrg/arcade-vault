// Constantes de Frogger: tablero, zonas, ritmo del juego y puntuación.
// Las posiciones horizontales se miden en celdas (decimales) y las velocidades en px/s.

export type Dir = "up" | "down" | "left" | "right";

// ── Tablero ──────────────────────────────────────────────────────────────────
export const CANVAS_W = 800;
export const CANVAS_H = 600;
export const CELL = 40;
export const COLS = 20; // CANVAS_W / CELL
export const ROWS = 15; // CANVAS_H / CELL

// ── Zonas (índice de fila, 0 = arriba) ───────────────────────────────────────
export const ROW_HUD = 0; // marcador y barra de tiempo
export const ROW_GOALS = 1; // las 5 bocas de destino
export const ROW_RIVER_TOP = 2;
export const ROW_RIVER_BOT = 7; // 6 carriles de río
export const ROW_SAFE_MID = 8; // franja segura entre el río y la carretera
export const ROW_ROAD_TOP = 9;
export const ROW_ROAD_BOT = 13; // 5 carriles de carretera
export const ROW_START = 14; // fila de inicio

// ── Bocas de destino ─────────────────────────────────────────────────────────
export const GOAL_COUNT = 5;
export const GOAL_WIDTH = 2; // celdas
export const GOAL_COLS: readonly number[] = [1, 5, 9, 13, 17]; // primera columna de cada boca

// ── Rana ─────────────────────────────────────────────────────────────────────
export const START_COL = 10;
export const INITIAL_LIVES = 3;
export const HOP_MS = 120; // duración del salto de una celda
export const FROG_HITBOX_MARGIN = 0.15; // celdas a cada lado: el cuerpo (28 px) mide 0,7 de celda

// ── Tiempo de ronda ──────────────────────────────────────────────────────────
export const ROUND_TIME_S = 15;
export const ROUND_TIME_STEP_S = 0.5; // se resta por cada nivel por encima del 1
export const MIN_ROUND_TIME_S = 8;

// ── Puntuación ───────────────────────────────────────────────────────────────
export const POINTS_PER_ROW = 10; // por cada fila nueva alcanzada hacia arriba
export const POINTS_PER_GOAL = 50;
export const POINTS_PER_ROUND = 200;
export const POINTS_PER_SECOND_LEFT = 10; // bonus al ocupar una boca

// ── Tráfico ──────────────────────────────────────────────────────────────────
// Velocidades base del nivel 1, en px/s (equivalen a 1,5-4 px/frame a 60 fps).
export const ROAD_SPEED_MIN = 90;
export const ROAD_SPEED_MAX = 240;
export const RIVER_SPEED_MIN = 60;
export const RIVER_SPEED_MAX = 180;
export const SPEED_GROWTH_PER_LEVEL = 1.15; // +15 % por nivel

// Tortugas: ciclo de inmersión.
export const TURTLE_VISIBLE_S = 3;
export const TURTLE_SUBMERGED_S = 1.5;

export const MAX_DT = 0.05; // s; limita el salto de tiempo tras una pausa o una pestaña en segundo plano
