// Paletas de Frogger por skin. El motor no dibuja ningún color fuera de aquí.
// `clasico` es el aspecto original del juego.

import type { SkinId } from "../skins";

export interface FroggerPalette {
  // Zonas
  background: string;
  road: string;
  roadMarking: string;
  river: string;
  safe: string;
  goalZone: string;
  goalMouth: string;
  goalBorder: string;
  goalFilled: string;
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
}

const clasico: FroggerPalette = {
  background: "#05060f",
  road: "#15161d",
  roadMarking: "rgba(255, 255, 255, 0.18)",
  river: "#0b2a5c",
  safe: "#0e3b1a",
  goalZone: "#0e3b1a",
  goalMouth: "#05200d",
  goalBorder: "#f5c542",
  goalFilled: "#39ff14",
  cars: ["#e63946", "#f5c542", "#3a86ff"],
  carWheel: "#0a0a0f",
  truck: "#8d99ae",
  truckCab: "#d90429",
  log: "#7b4a1e",
  logGrain: "#5a3412",
  turtle: "#2ec27e",
  turtleShell: "#1b8f5a",
  turtleSubmerged: "rgba(46, 194, 126, 0.25)",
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
};

// `neon` y `retro` parten de `clasico` para que el tipo `Record<SkinId, …>` compile.
// Su diseño propio lo completa `skin-designer` al terminar la implementación.
export const FROGGER_SKINS: Record<SkinId, FroggerPalette> = {
  clasico,
  neon: { ...clasico },
  retro: { ...clasico },
};
