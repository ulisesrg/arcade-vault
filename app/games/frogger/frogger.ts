// Tipos de Frogger: carriles, entidades, rana y estado de la partida.
// Sin `ctx`, sin DOM. La lógica (carriles, colisiones, rondas) llega en los pasos siguientes.

export type EntityKind = "car" | "truck" | "log" | "turtle";

export interface Entity {
  col: number; // borde izquierdo, en celdas (decimal)
  width: number; // en celdas: coches 1-2, camiones 2-3, troncos 2-4, tortugas 2-3
  kind: EntityKind;
  variant: number; // índice de color o forma, solo visual
  submerged?: boolean; // solo tortugas: bajo el agua no sirven de apoyo
  cycleT?: number; // solo tortugas: segundos dentro de la fase actual
}

export interface Lane {
  row: number;
  kind: "road" | "river";
  speed: number; // px/s, siempre positivo
  dir: 1 | -1; // 1 = hacia la derecha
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
