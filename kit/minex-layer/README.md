# Capa de MineX en la página

Los archivos que MineX añade encima del paquete de Horizon web para que una comunidad tenga su copia de
gather.minex.gg. `kit/assemble.sh` copia `public/` en la carpeta de la web y empaqueta el sombreado desde
`shaders-src/`.

**Estado:** publicada, pero todavía no se ha probado de principio a fin. Le falta la entrada `wss://play.minex.gg` y el
inicio de sesión para webs de comunidades ([lado-minex.md](../lado-minex.md)). Tampoco se ha probado en un navegador
con el motor de MineX.

| Qué | Archivos | Licencia |
| --- | --- | --- |
| Arranque de la copia: configuración, motor detrás del menú, conexión a la entrada | `community.js`, `index.html` | MIT |
| Menú de MineX: PLAY, calidad, nombre de la comunidad | `community-menu.js`, `minex-logo.png`, `smp-gather-bg.webp` | MIT; nombre, logo e imagen según [TRADEMARKS.md](../../TRADEMARKS.md) |
| Inicio de sesión en una ventana de MineX | `door-signin.js`, `minex-return.html`, `minex-return.js` | MIT |
| Panel de Gather: recursos en la esquina, +1, retrato, botón para hablar, temas de Toly | `gather-web.js`, `gather-hud.js`, `gather-sfx.js`, `gather-camera.js`, `gather-topview.js` | MIT |
| Calidad según el aparato y sombreado | `shader-tier.js`, `shaders-src/` (Lumina con el arreglo de MineX) | MIT; Lumina GPL-3.0, con su licencia |
| Ajustes del juego (campo de visión en móviles, luces dinámicas) | `game-options.js`, `game-extras.js` | MIT |
| Fuentes | `front/monocraft.woff2`, `fight/font/PressStart2P.ttf` | SIL Open Font License, con su texto al lado |

`minex-config.json` lo escribe `assemble.sh` (puerta, nombre de la comunidad, entrada e inicio de sesión).

## Seguridad: qué cambia respecto a gather.minex.gg

- **El inicio de sesión no pasa por la web de la comunidad.** El menú de MineX en gather.minex.gg pide el correo y el
  código dentro de la página. Aquí PLAY abre una ventana de MineX, el jugador inicia sesión allí, y la página solo
  recibe un código de un solo uso (PKCE) que cambia por un ticket de juego de 30 segundos.
- **El ticket nunca va en una dirección.** Va en los subprotocolos del único socket que el motor abre a la entrada, y
  se usa una vez.
- **Nada de dinero ni cartera.** Sin mercado en USD, sin enlace a MineX Scan, sin la pantalla del Item Manager (la de
  la cartera) y sin pedir al plugin la ventana del mercado. Las pantallas del propio servidor siguen funcionando igual.
- **Nada se manda a la comunidad.** Sin diagnósticos; las caras de los jugadores se piden a la entrada de MineX.
- **La página limita a dónde puede mandar datos** (Content-Security-Policy): a sí misma y a los dominios de MineX.
- **Fuera:** las animaciones al andar y correr, las marcas de «está escribiendo», las películas de Toly y la escena
  viva del menú.

Una web ajena sigue controlando la página del juego y podría escribir comandos como si fuera el jugador. Por eso lo que
mueve dinero tiene que confirmarse en minex.gg, en el lado de MineX.

**No cambies estos archivos.** `python3 tools/check_site.py https://tu-dominio kit/minex-layer/SHA256SUMS` compara tu web
con los publicados.
