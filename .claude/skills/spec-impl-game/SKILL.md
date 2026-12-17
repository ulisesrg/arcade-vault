---
name: spec-impl-game
description: Implementa la spec aprobada de un juego real con el mismo flujo de /spec-impl y, al terminar, lanza en secuencia los agentes skin-designer y mobile-porter.
disable-model-invocation: true
argument-hint: <NN-spec-name>
allowed-tools: Read, Glob, Grep, Edit, Write, AskUserQuestion, Agent, Bash(git status:*), Bash(git branch:*), Bash(git checkout:*), Bash(git log:*), Bash(git diff:*), Bash(git stash:*), Bash(cat:*), Bash(ls:*)
---

# /spec-impl-game — `/spec-impl` para juegos, con skins y móvil

## Contexto de la sesión

Estado del repositorio:
!`git status --short`

Rama actual:
!`git branch --show-current`

Specs disponibles:
!`ls specs/ 2>/dev/null || echo "No existe la carpeta specs/"`

Configuración de ramas:
!`cat specs/.spec-config.yml 2>/dev/null || echo "AutoCreateBranch: true (default, no config file)"`

---

El argumento recibido es: `$ARGUMENTS`

Este comando es `/spec-impl` más un paso final. No repite sus reglas: las lee y las sigue.

## Fase 0 — Cargar `/spec-impl`

Lee completo `.claude/skills/spec-impl/SKILL.md` (si no existe, `.agents/skills/spec-impl/SKILL.md`). No intentes invocarla con la herramienta Skill: está marcada con `disable-model-invocation`. Si no existe ninguno de los dos archivos, avisa de que `/spec-impl` no está instalada y para.

Sigue sus Fases 1 a 4 al pie de la letra, sin cambios, con el argumento de arriba como su `$ARGUMENTS` y el "Contexto de la sesión" de arriba como su contexto. Eso incluye el bloqueo si la spec no está aprobada, la rama `spec-NN-slug`, las pausas tras cada paso y no hacer commit por tu cuenta.

## Comprobación: la spec es de un juego

Al terminar la Fase 1 de `/spec-impl`, comprueba que la spec añade un juego real (un `<id>` nuevo en `app/games/<id>/` y en `REAL_GAMES`). Si no lo es, dilo, sugiere usar `/spec-impl` y para antes de tocar git. Si lo es, anota el `<id>`: lo necesitan los agentes.

## Fase 5 — Agentes posteriores a la implementación

Solo se ejecuta cuando todos los pasos del plan están implementados (el mensaje "✅ All steps of the plan are implemented." de `/spec-impl`). Si la spec fue rechazada, hubo un error o el usuario detuvo la implementación, no lances ningún agente.

Lanza los dos agentes **uno después del otro, nunca en paralelo**, sin pedir confirmación:

1. **`skin-designer`** con la herramienta Agent. En el prompt incluye: el `<id>` del juego, la ruta de la spec, la rama activa, que el juego se acaba de implementar y los cambios aún no tienen commit, que audite e implemente las skins `clasico`, `neon` y `retro` de ese juego, y que no haga commit.
2. **Espera a que termine** de verdad (su notificación de finalización; no inventes ni adelantes su resultado). Resume al usuario qué cambió y sus "Propuestas a revisar".
3. Solo entonces lanza **`mobile-porter`** con la herramienta Agent. En el prompt incluye el mismo contexto, lo que cambió `skin-designer`, que rellene la entrada `touch` del juego en `app/games/registry.ts`, que revise el juego y el reproductor por debajo de 768 px, y que no haga commit.
4. Espera a que termine y resume su informe.

Si `skin-designer` falla o no termina su trabajo, explícalo y pregunta al usuario si se lanza igualmente `mobile-porter`.

## Cierre

Termina con un resumen corto: lo implementado, lo que hizo cada agente, las "Propuestas a revisar" pendientes y el recordatorio de `/spec-impl`: verificar los criterios de aceptación uno a uno, marcar la spec como `Implementado` y hacer el commit final (lo decide el usuario).
