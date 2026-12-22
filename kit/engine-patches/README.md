# Capa de MineX en el motor

`0001-minex-engine-layer.patch` es lo que MineX cambia en Horizon web, sobre el commit fijado en
[`../pieces.json`](../pieces.json). `kit/assemble.sh` lo aplica con `git am`. Aplicado sobre ese commit, da exactamente el
motor de MineX menos las dos piezas que no se pueden dar.

Qué añade, todo solo en el navegador y activado por la página:

- Ganchos entre la página y el juego: líneas en la esquina de la pantalla, envío de chat, estado del jugador, canales de
  mensajes del servidor (el panel de Gather), retrato del jugador, vista en tercera persona, bloques de la página,
  opciones del juego desde el menú, conexión desde el menú sin recargar (`horizon_connect`).
- Entrada suave al mundo (la distancia de visión crece mientras llegan los trozos del mundo).
- Paquetes de recursos del servidor y caras de jugadores en el navegador.
- Controles táctiles para móviles.
- Burbujas de chat (port de Talk Bubbles, MIT, licencia en `licenses/`) y los mods oficiales de Horizon de minimapa y
  zoom (MIT).

Qué no lleva: las animaciones al andar y correr y los dibujos de «está escribiendo». Sus ganchos se quedan vacíos, así
que la página y el resto del motor funcionan igual. Tampoco lleva las pruebas con modelos de NPC de pago.

Comprobado: compila para el navegador (`wasm32-unknown-unknown`) y para ordenador, y pasan las pruebas del núcleo y de
las partes de MineX. Falta compilarlo entero con la herramienta de Horizon web y probarlo en un navegador.

Licencia: LGPL-3.0-or-later, como el motor.
