// Lógica pura de Frogger: tipos y construcción de carriles. Sin `ctx`, sin DOM, sin
// temporizadores. Las colisiones y las rondas llegan en los pasos siguientes.

import {
  MIN_ROUND_TIME_S,
  RIVER_SPEED_MAX,
  RIVER_SPEED_MIN,
  ROAD_SPEED_MAX,
  ROAD_SPEED_MIN,
  ROW_RIVER_TOP,
  ROW_ROAD_TOP,
  ROUND_TIME_S,
  ROUND_TIME_STEP_S,
  SPEED_GROWTH_PER_LEVEL,
  TURTLE_SUBMERGED_S,
  TURTLE_VISIBLE_S,
} from "./constants";

export type EntityKind = "car" | "truck" | "log" | "turtle";

export interface Entity {
  col: number; // borde izquierdo, en celdas (decimal)
  width: number; // en celdas: coches 1-2, camiones 2-3, troncos 2-4, tortugas 2-3
  kind: EntityKind;
  variant: number; // índice de color o forma, solo visual
  submerged?: boolean; // solo tortugas: bajo el agua no sirven de apoyo
  cycleT?: number; // solo tortugas: segundos dentro del ciclo; sumergida si ≥ TURTLE_VISIBLE_S
}

export interface Lane {
  row: number;
  kind: "road" | "river";
  speed: number; // px/s, siempre positivo
  dir: 1 | -1; // 1 = hacia la derecha
  span: number; // celdas de una vuelta completa; al salir, una entidad reaparece `span` celdas atrás
  entities: Entity[];
}

export interface Frog {
  col: number; // en celdas; decimal mientras un tronco la arrastra
  row: number;
  animating: boolean;
  animT: number; // ms transcurridos del salto
  targetCol: number;
  targetRow: number;
}

export interface FroggerState {
  frog: Frog;
  lanes: Lane[];
  goals: boolean[]; // una casilla por boca de destino; true = ocupada
  lives: number;
  score: number;
  level: number;
  timeLeft: number; // s
  bestRow: number; // fila más alta alcanzada en este intento (para los +10)
}

// ── Nivel: velocidad y tiempo ───────────────────────────────────────────────
/** Multiplicador de velocidad del nivel: +15 % por nivel sobre el 1. */
export const speedFactor = (level: number) =>
  SPEED_GROWTH_PER_LEVEL ** (level - 1);

/** Segundos de una ronda: 15 en el nivel 1, menos ROUND_TIME_STEP_S por nivel, con suelo. */
export const roundTimeFor = (level: number) =>
  Math.max(MIN_ROUND_TIME_S, ROUND_TIME_S - ROUND_TIME_STEP_S * (level - 1));

// ── Carriles ────────────────────────────────────────────────────────────────
// Cada carril es un patrón que se repite a lo largo de `span` celdas: [tipo,
// ancho, hueco posterior, variante]. `span` ≥ COLS + el ancho mayor, así que la
// entidad que sale reaparece siempre fuera de pantalla y los huecos se conservan.
type Slot = readonly [EntityKind, number, number, number];

interface LaneDef {
  row: number;
  dir: 1 | -1;
  speed: number; // px/s en el nivel 1; dentro de ROAD_SPEED_* o RIVER_SPEED_*
  slots: readonly Slot[];
}

// Carretera (5 carriles, filas ROW_ROAD_TOP..): sentidos alternos; la más lenta
// (camiones) arriba y una velocidad media junto a la fila de inicio.
const ROAD: readonly LaneDef[] = [
  {
    row: ROW_ROAD_TOP,
    dir: -1,
    speed: 130,
    slots: [
      ["car", 1, 4, 0],
      ["car", 1, 4, 1],
      ["car", 1, 4, 2],
      ["car", 1, 4, 0],
      ["car", 1, 4, 1],
    ],
  },
  {
    row: ROW_ROAD_TOP + 1,
    dir: 1,
    speed: ROAD_SPEED_MIN,
    slots: [
      ["truck", 3, 5, 0],
      ["truck", 3, 5, 0],
      ["truck", 3, 5, 0],
    ],
  },
  {
    row: ROW_ROAD_TOP + 2,
    dir: -1,
    speed: ROAD_SPEED_MAX,
    slots: [
      ["car", 1, 5, 2],
      ["car", 1, 5, 0],
      ["car", 1, 5, 1],
      ["car", 1, 5, 2],
    ],
  },
  {
    row: ROW_ROAD_TOP + 3,
    dir: 1,
    speed: 170,
    slots: [
      ["car", 2, 5, 1],
      ["car", 1, 4, 0],
      ["car", 2, 5, 2],
      ["car", 1, 4, 1],
    ],
  },
  {
    row: ROW_ROAD_TOP + 4,
    dir: -1,
    speed: 110,
    slots: [
      ["truck", 2, 6, 1],
      ["truck", 2, 6, 1],
      ["truck", 2, 6, 1],
    ],
  },
];

// Río (6 carriles, filas ROW_RIVER_TOP..): troncos de 2-4 celdas y tortugas en
// grupos de 2-3, con al menos 2 celdas de agua entre apoyos.
const RIVER: readonly LaneDef[] = [
  {
    row: ROW_RIVER_TOP,
    dir: 1,
    speed: 90,
    slots: [
      ["log", 4, 3, 0],
      ["log", 4, 3, 0],
      ["log", 4, 3, 0],
      ["log", 4, 3, 0],
    ],
  },
  {
    row: ROW_RIVER_TOP + 1,
    dir: -1,
    speed: 120,
    slots: [
      ["turtle", 3, 3, 0],
      ["turtle", 3, 3, 0],
      ["turtle", 3, 3, 0],
      ["turtle", 3, 3, 0],
    ],
  },
  {
    row: ROW_RIVER_TOP + 2,
    dir: 1,
    speed: RIVER_SPEED_MAX,
    slots: [
      ["log", 3, 3, 0],
      ["log", 3, 3, 0],
      ["log", 3, 3, 0],
      ["log", 3, 3, 0],
    ],
  },
  {
    row: ROW_RIVER_TOP + 3,
    dir: -1,
    speed: RIVER_SPEED_MIN,
    slots: [
      ["log", 4, 2, 0],
      ["log", 4, 2, 0],
      ["log", 4, 2, 0],
      ["log", 4, 2, 0],
    ],
  },
  {
    row: ROW_RIVER_TOP + 4,
    dir: 1,
    speed: 100,
    slots: [
      ["turtle", 2, 3, 0],
      ["turtle", 2, 3, 0],
      ["turtle", 2, 3, 0],
      ["turtle", 2, 3, 0],
      ["turtle", 2, 3, 0],
    ],
  },
  {
    row: ROW_RIVER_TOP + 5,
    dir: -1,
    speed: 80,
    slots: [
      ["log", 3, 2, 0],
      ["log", 2, 3, 0],
      ["log", 3, 2, 0],
      ["log", 2, 3, 0],
      ["log", 3, 2, 0],
    ],
  },
];

function buildLane(def: LaneDef, kind: Lane["kind"], level: number): Lane {
  const entities: Entity[] = [];
  const cycle = TURTLE_VISIBLE_S + TURTLE_SUBMERGED_S;
  let col = 0;
  let turtles = 0;
  for (const [entityKind, width, gap, variant] of def.slots) {
    const entity: Entity = { col, width, kind: entityKind, variant };
    if (entityKind === "turtle") {
      // Cada grupo arranca en un punto distinto del ciclo para que no se hundan a la vez.
      entity.cycleT = (turtles * 1.1 + def.row * 0.7) % cycle;
      entity.submerged = entity.cycleT >= TURTLE_VISIBLE_S;
      turtles += 1;
    }
    entities.push(entity);
    col += width + gap;
  }
  return {
    row: def.row,
    kind,
    speed: def.speed * speedFactor(level),
    dir: def.dir,
    span: col,
    entities,
  };
}

/** Los 11 carriles de la partida (6 de río y 5 de carretera) para un nivel. */
export function buildLanes(level: number): Lane[] {
  return [
    ...RIVER.map((def) => buildLane(def, "river", level)),
    ...ROAD.map((def) => buildLane(def, "road", level)),
  ];
}
