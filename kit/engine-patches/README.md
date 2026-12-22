# Capa de MineX en el motor

Aquí irá la serie de cambios (`0001-….patch`, `0002-….patch`…) que MineX aplica sobre Horizon web en el commit fijado en
[`../pieces.json`](../pieces.json). `kit/assemble.sh` los aplica en orden con `git am`.

**Todavía vacía:** MineX la publica cuando lo apruebe ([lado-minex.md](../lado-minex.md), punto 4).

Qué añade, todo solo en el navegador y activado por la página:

- Ganchos entre la página y el juego: líneas en la esquina de la pantalla, envío de chat, estado del jugador, canales de
  mensajes del servidor (el panel de Gather), retrato del jugador, vista en tercera persona, bloques de la página,
  opciones del juego desde el menú, conexión desde el menú sin recargar.
- Entrada suave al mundo (la distancia de visión crece mientras llegan los trozos del mundo).
- Paquetes de recursos del servidor y caras de jugadores en el navegador.
- Controles táctiles para móviles.
- Burbujas de chat (port de Talk Bubbles, MIT) y los mods oficiales de Horizon de minimapa y zoom (MIT).

Licencia: LGPL-3.0-or-later, como el motor.
