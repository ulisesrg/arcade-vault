"use client";

import { useCallback, useEffect, useRef, type PointerEvent } from "react";
import Link from "next/link";
import type { TouchButton } from "../games/registry";
import { isSkinId, SKIN_IDS, SKIN_LABELS } from "../games/skins";
import { useSkin } from "./skin-provider";

// El mando no habla con los motores: emite `KeyboardEvent` sintéticos en
// `window`, que es donde los cuatro motores ya escuchan (`input.ts`).
const KEY_BY_BUTTON: Record<TouchButton, string> = {
  up: "ArrowUp",
  down: "ArrowDown",
  left: "ArrowLeft",
  right: "ArrowRight",
  a: "Space",
  b: "KeyX",
};

// Mantener ◀ ▶ ▼ repite `keydown` (Tetris encola cada uno y no tiene
// movimiento continuo). En los demás motores la repetición no cambia nada.
const REPEATING: ReadonlySet<TouchButton> = new Set(["left", "right", "down"]);
const REPEAT_DELAY_MS = 250;
const REPEAT_INTERVAL_MS = 80;

const LABELS: Record<TouchButton, string> = {
  up: "Arriba",
  down: "Abajo",
  left: "Izquierda",
  right: "Derecha",
  a: "Botón A",
  b: "Botón B",
};

const GLYPHS: Record<TouchButton, string> = {
  up: "▲",
  down: "▼",
  left: "◀",
  right: "▶",
  a: "A",
  b: "B",
};

function emit(type: "keydown" | "keyup", button: TouchButton, repeat = false) {
  window.dispatchEvent(
    new KeyboardEvent(type, {
      code: KEY_BY_BUTTON[button],
      repeat,
      bubbles: true,
      cancelable: true,
    }),
  );
}

interface Hold {
  delay?: ReturnType<typeof setTimeout>;
  interval?: ReturnType<typeof setInterval>;
}

export interface TouchControlsProps {
  /** Botones con función en el juego actual (`real.touch`); el resto va deshabilitado. */
  enabled: Record<TouchButton, boolean>;
  paused: boolean;
  onTogglePause: () => void;
  /** Destino de SALIR (`/juegos/<id>`). */
  exitHref: string;
}

export function TouchControls({
  enabled,
  paused,
  onTogglePause,
  exitHref,
}: TouchControlsProps) {
  const { skin, setSkin } = useSkin();
  // Botones que están pulsados ahora mismo y sus temporizadores de repetición.
  const holds = useRef(new Map<TouchButton, Hold>());

  const release = useCallback((button: TouchButton) => {
    const hold = holds.current.get(button);
    if (!hold) return;
    clearTimeout(hold.delay);
    clearInterval(hold.interval);
    holds.current.delete(button);
    emit("keyup", button);
  }, []);

  const press = useCallback((button: TouchButton) => {
    if (holds.current.has(button)) return;
    const hold: Hold = {};
    holds.current.set(button, hold);
    emit("keydown", button);
    if (REPEATING.has(button)) {
      hold.delay = setTimeout(() => {
        hold.interval = setInterval(
          () => emit("keydown", button, true),
          REPEAT_INTERVAL_MS,
        );
      }, REPEAT_DELAY_MS);
    }
  }, []);

  // Al desmontar no puede quedar ninguna tecla "pulsada" (la nave seguiría
  // propulsando o la paleta moviéndose).
  useEffect(() => {
    const active = holds.current;
    return () => {
      for (const button of [...active.keys()]) release(button);
    };
  }, [release]);

  const renderButton = (button: TouchButton, className: string) => (
    <button
      key={button}
      type="button"
      className={`touch-btn ${className}`}
      aria-label={LABELS[button]}
      disabled={!enabled[button]}
      draggable={false}
      onPointerDown={(e: PointerEvent<HTMLButtonElement>) => {
        // React no filtra los eventos de puntero de un botón deshabilitado.
        if (!enabled[button]) return;
        e.preventDefault();
        // Con el puntero capturado, el dedo puede salirse del botón sin soltarlo.
        e.currentTarget.setPointerCapture(e.pointerId);
        press(button);
      }}
      onPointerUp={() => release(button)}
      onPointerCancel={() => release(button)}
      onLostPointerCapture={() => release(button)}
      onContextMenu={(e) => e.preventDefault()}
    >
      {GLYPHS[button]}
    </button>
  );

  return (
    <div className="touch-controls">
      <div className="touch-pad">
        <div className="touch-dpad" role="group" aria-label="Cruceta">
          {renderButton("up", "dpad-up")}
          {renderButton("left", "dpad-left")}
          {renderButton("right", "dpad-right")}
          {renderButton("down", "dpad-down")}
        </div>
        <div className="touch-ab" role="group" aria-label="Botones de acción">
          {renderButton("b", "ab-b")}
          {renderButton("a", "ab-a")}
        </div>
      </div>
      <div className="touch-strip">
        <button type="button" className="btn yellow" onClick={onTogglePause}>
          {paused ? "REANUDAR" : "PAUSA"}
        </button>
        <select
          className="touch-skin"
          aria-label="Skin de los juegos"
          value={skin}
          onChange={(e) => {
            if (isSkinId(e.target.value)) setSkin(e.target.value);
            // Devuelve el foco al juego: si no, el select se queda con las flechas.
            e.target.blur();
          }}
        >
          {SKIN_IDS.map((id) => (
            <option key={id} value={id}>
              {SKIN_LABELS[id]}
            </option>
          ))}
        </select>
        <Link href={exitHref} className="btn ghost">
          SALIR
        </Link>
      </div>
    </div>
  );
}
