// Paletas de Frogger por skin. El motor no dibuja ningún color fuera de aquí.
// `clasico` es el aspecto original del juego.

import type { SkinId } from "../skins";

export interface FroggerPalette {
  // Zonas
  background: string;
  road: string;
  roadMarking: string;
  river: string;
  /** Trazos de ola sobre el río (""= sin olas). Ayudan a distinguir río y carretera sin depender del tono. */
  riverWave: string;
  safe: string;
  /** Seto de la fila de bocas: debe distinguirse de `safe`, que es lo único seguro. */
  hedge: string;
  hedgeLeaf: string; // matorrales (círculos) o bloques (en `blocky`) sobre el seto
  goalMouth: string;
  goalBorder: string;
  // Entidades
  cars: readonly string[];
  carWheel: string;
  truck: string;
  truckCab: string;
  log: string;
  logGrain: string;
  turtle: string;
  turtleShell: string;
  turtleSubmerged: string;
  /** Longitud del guion del aro de la tortuga sumergida (0 = trazo continuo). */
  turtleSubmergedDash: number;
  // Rana
  frog: string;
  frogEye: string;
  frogPupil: string;
  // HUD interno
  hudText: string;
  hudOutline: string;
  startText: string; // mensaje de espera «PULSA UNA FLECHA…»
  startBackdrop: string;
  timeOk: string;
  timeWarn: string;
  timeLow: string;
  /** Radio de `shadowBlur` (0 = sin brillo). El motor lo restablece tras cada trazo. */
  glow: number;
  /** true = formas rectas y coordenadas enteras (sin curvas ni antialiasing innecesario). */
  blocky: boolean;
}

const clasico: FroggerPalette = {
  background: "#05060f",
  road: "#15161d",
  roadMarking: "rgba(255, 255, 255, 0.18)",
  river: "#0b2a5c",
  riverWave: "",
  safe: "#0e3b1a",
  hedge: "#12461c",
  hedgeLeaf: "#2f9d3a",
  goalMouth: "#05200d",
  goalBorder: "#f5c542",
  cars: ["#e63946", "#f5c542", "#3a86ff"],
  carWheel: "#0a0a0f",
  truck: "#8d99ae",
  truckCab: "#d90429",
  // Tronco aclarado (antes #7b4a1e, 1,9:1 sobre el río) para llegar a 3:1.
  log: "#b9772f",
  logGrain: "#7b4a1e",
  turtle: "#2ec27e",
  turtleShell: "#1b8f5a",
  // Aro de la tortuga sumergida con más opacidad (antes 0,25).
  turtleSubmerged: "rgba(46, 194, 126, 0.6)",
  turtleSubmergedDash: 0,
  frog: "#39ff14",
  frogEye: "#ffffff",
  frogPupil: "#05060f",
  hudText: "#ffffff",
  hudOutline: "#05060f",
  startText: "#00f5ff",
  startBackdrop: "rgba(5, 6, 15, 0.75)",
  timeOk: "#39ff14",
  timeWarn: "#f5c542",
  timeLow: "#e63946",
  glow: 0,
  blocky: false,
};

// Neón: fondo casi negro, colores saturados de la plataforma y brillo en las entidades.
const neon: FroggerPalette = {
  background: "#04040a",
  road: "#0a0a14",
  roadMarking: "rgba(0, 245, 255, 0.45)",
  river: "#081f4d",
  riverWave: "rgba(0, 245, 255, 0.28)",
  safe: "#07301f",
  hedge: "#06402a",
  hedgeLeaf: "#00c27a",
  goalMouth: "#02050a",
  goalBorder: "#f5ff00",
  cars: ["#ff006e", "#00f5ff", "#ff8a00"],
  carWheel: "#04040a",
  truck: "#b266ff",
  truckCab: "#f5ff00",
  log: "#ffb000",
  logGrain: "#a35c00",
  turtle: "#00ffd5",
  turtleShell: "#00a38a",
  turtleSubmerged: "rgba(0, 255, 213, 0.6)",
  turtleSubmergedDash: 0,
  frog: "#7dff00",
  frogEye: "#ffffff",
  frogPupil: "#04040a",
  hudText: "#e6e9ff",
  hudOutline: "#04040a",
  startText: "#00f5ff",
  startBackdrop: "rgba(4, 4, 10, 0.85)",
  timeOk: "#00ff88",
  timeWarn: "#f5ff00",
  timeLow: "#ff006e",
  glow: 8,
  blocky: false,
};

// Retro: paleta CGA de 6 colores (negro, azul, verde, cian, magenta, blanco).
// Sin brillo ni degradados, formas rectas y coordenadas enteras.
const retro: FroggerPalette = {
  background: "#000000",
  road: "#000000",
  roadMarking: "#0000aa",
  river: "#0000aa",
  riverWave: "#55ffff",
  safe: "#00aa00",
  hedge: "#000000",
  hedgeLeaf: "#00aa00",
  goalMouth: "#000000",
  goalBorder: "#ffffff",
  cars: ["#55ffff", "#ff55ff", "#ffffff"],
  carWheel: "#000000",
  truck: "#ffffff",
  truckCab: "#ff55ff",
  log: "#ff55ff",
  logGrain: "#0000aa",
  turtle: "#55ffff",
  turtleShell: "#0000aa",
  turtleSubmerged: "#55ffff",
  turtleSubmergedDash: 4,
  frog: "#ffffff",
  frogEye: "#000000",
  frogPupil: "#ffffff",
  hudText: "#ffffff",
  hudOutline: "#000000",
  startText: "#ff55ff",
  startBackdrop: "#000000",
  timeOk: "#55ffff",
  timeWarn: "#ffffff",
  timeLow: "#ff55ff",
  glow: 0,
  blocky: true,
};

export const FROGGER_SKINS: Record<SkinId, FroggerPalette> = {
  clasico,
  neon,
  retro,
};
