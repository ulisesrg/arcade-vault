# Game jam — PLAGA (`plaga`)

- **Tema recibido:** el juego pendiente PLAGA (SHOOTER, `cyan`), elegido al azar de `references/game-suggestions-to-do.md`: "insecto segmentado que desciende entre obstáculos y se parte al recibir disparos; 3 vidas; evitar nombres y arte de clásicos". Sugerencia de `game-planner`, encaje 3.8/5. El TODO no se toca: PLAGA sigue en Pendientes.
- **Fecha:** 2026-12-17

## Ficha del juego

| Campo                  | Valor                   |
| ---------------------- | ----------------------- |
| `id`                   | `plaga`                 |
| Título                 | PLAGA                   |
| Categoría              | `SHOOTER`               |
| Color                  | `cyan`                  |
| `sort_order` propuesto | 5 (tras `frogger` = 4)  |
| Cover / canvas         | `cover-plaga` / 800×600 |

Lista vigente de `scores_insert_real_games` tras añadirlo: `asteroids`, `tetris`, `arkanoid`, `snake`, `frogger`, `plaga`.

## Variantes

|                   | A — `variante-a-oruga.md`                                                                    | B — `variante-b-cerco.md`                                                                                          |
| ----------------- | -------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| Mecánica          | Gusano por casillas; la nave se mueve en 4 direcciones por la zona baja y muere por contacto | Gusano fluido con rastro; cañón en raíl horizontal; cada trozo que llega al suelo cuesta una vida; pulso de franja |
| Modelo de tiempo  | Gusano por pasos (acumulador); nave y disparos con `dt`                                      | Todo continuo con `dt` (cuerpo que sigue el rastro de la cabeza)                                                   |
| Controles         | ← ↑ ↓ → y `Espacio`                                                                          | ← → , `Espacio` (disparo) y `X` (pulso)                                                                            |
| HUD de la barra   | Jugador, Puntuación, Vidas, Nivel                                                            | Jugador, Puntuación, Vidas, Nivel                                                                                  |
| Mando táctil      | ▲▼◀▶ y A                                                                                     | ◀ ▶, A y B                                                                                                         |
| Fin de partida    | 0 vidas (3) o victoria al superar el nivel 8                                                 | 0 vidas (3) o victoria al superar el nivel 6                                                                       |
| Puntos            | Cabeza 100, cuerpo 10, cristal 5, `100 × nivel` por nivel, `500 × vidas` al ganar            | Cabeza 50 y cuerpo 10 por el combo (×1 a ×5), panal 5, `200 × nivel`, `300 × vidas` y `100 × pulso` al ganar       |
| Duración          | 5 a 8 min                                                                                    | 4 a 7 min                                                                                                          |
| Puntuación máxima | 10 320 (cota teórica)                                                                        | 11 850 (cota teórica)                                                                                              |
| Riesgo técnico    | Bajo-medio: lógica de casillas, división y reagrupación del gusano                           | Medio-alto: rastro por longitud de arco, división sin saltos visibles, barrido de disparos contra círculos         |

## Recomendación

**Variante A (oruga).** Cumple al pie de la letra la sugerencia del TODO (gusano que desciende entre obstáculos y se parte al recibir disparos, 3 vidas), reutiliza patrones ya probados en el repo (pasos por acumulador como Víbora, nave y disparos con `dt` como Asteroids) y la división por casillas es exacta y fácil de revisar. B es más original y táctica (partir el gusano es un arma de doble filo, con combo y pulso), pero su movimiento continuo con rastro y la división sin saltos visibles son lo más delicado de implementar; conviene dejarla para una segunda iteración o para quien quiera el riesgo extra.

## Siguiente paso

1. Copiar la variante elegida a `specs/12-plaga-juego-real.md` (12 = mayor número de `specs/` + 1; comprobarlo antes de copiar, hoy el mayor es el 11).
2. Cambiar su cabecera a `# SPEC 12 — Plaga: sexto juego real con leaderboard`, el `Status` a `Borrador` y la lista `Depends on` si hace falta.
3. Lanzar `/spec-impl-game 12-plaga-juego-real`.

Todos los valores de reglas y los textos de la migración están marcados como propuestas a revisar. Si otra jam o juego ocupa antes el `sort_order = 5`, hay que ajustarlo en la migración antes de aplicarla.
