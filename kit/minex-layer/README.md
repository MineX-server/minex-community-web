# Capa de MineX en la página

Aquí irán los archivos de la página que MineX sirve hoy en gather.minex.gg: el menú, el panel de Gather y el sombreado.
`kit/assemble.sh` copia `public/` encima del paquete de Horizon web.

**Todavía vacía:** MineX la publica cuando lo apruebe ([lado-minex.md](../lado-minex.md), punto 4). Hasta entonces el kit
monta Horizon web sin cambios.

| Qué | Archivos previstos | Licencia |
| --- | --- | --- |
| Menú: PLAY, tarjeta de cuenta (con ventana de minex.gg), opciones, controles, calidad | `index.html`, `front*.js`, `front/` | MIT; nombre y logo según [TRADEMARKS.md](../../TRADEMARKS.md) |
| Arranque del juego y conexión a la entrada | `london.js`, `smp.js`, `gather-link.js` | MIT |
| Panel de Gather: recursos en la esquina, +1, retrato, botón para hablar, menú de Toly | `gather-web.js`, `gather-hud.js`, `gather-sfx.js`, `gather-camera.js`, `gather-topview.js` | MIT |
| Calidad según el aparato y sombreado | `shader-tier.js`, `shaders/` | MIT; Lumina GPL-3.0 con su licencia al lado |
| Ajustes extra del juego (luces dinámicas) | `game-extras.js` | MIT |
| Configuración de la puerta | `minex-config.json` (lo escribe `assemble.sh`) | — |

**Lo que no entra:** la cartera, la tienda y el chat con mensajes privados (se quedan en minex.gg), las animaciones al
andar y correr y las marcas de «está escribiendo» (su licencia solo cubre la web de MineX).

**No cambies estos archivos.** `tools/check_site.py` compara tu web con los hashes publicados.
