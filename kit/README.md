# Kit: tu propia copia del juego web de MineX

> **Estado: propuesta en construcción. Todavía no se puede jugar así.** Faltan dos cosas del lado de MineX: la entrada
> `wss://play.minex.gg` y el inicio de sesión para webs de comunidades. Lo que falta está en
> [lado-minex.md](lado-minex.md).

Con este kit, una comunidad monta en su propio VPS una copia de lo que hoy es **gather.minex.gg**: el menú de MineX, el
botón PLAY, el inicio de sesión y MineX Gather con su panel de recursos. El jugador juega en el mismo mundo y con la
misma cuenta que en minex.gg.

La idea es juntar piezas de varios sitios:

- **El juego** sale del proyecto público [Horizon web](https://github.com/nobuildersnotools/horizon-web), nunca de MineX.
- **Los recursos del juego** los prepara el operador con su propia copia de Minecraft, como explica Horizon web. MineX no
  los da y este repositorio no los lleva.
- **La capa de MineX** (menú, panel de Gather, sombreado, burbujas de chat, minimapa) sale de este repositorio.
- **El mundo, las cuentas y la economía** siguen en los servidores de MineX.

## Las piezas

La lista completa, con versiones fijas y licencias, está en [`pieces.json`](pieces.json). `assemble.sh` la lee.

| Pieza | De dónde sale | Estado |
| --- | --- | --- |
| Motor Horizon web | [nobuildersnotools/horizon-web](https://github.com/nobuildersnotools/horizon-web), commit `484c3a56` | Público |
| Recursos del juego | Tu propia copia de Minecraft: Java Edition 26.3, con la guía de Horizon web | Paso tuyo, fuera del kit |
| Capa de MineX en el motor (ganchos de la página, burbujas de chat, minimapa, zoom) | `kit/engine-patches/` | Pendiente de publicar |
| Sombreado Lumina (completo y ligero) | Lumina 0.6.0 de cosmo-jar, con el arreglo de MineX para Chrome | En este repositorio |
| Menú de MineX, inicio de sesión por ventana de MineX, panel de Gather | [`kit/minex-layer/`](minex-layer/README.md) | En este repositorio |
| Fuentes Monocraft y Press Start 2P | Copias con su licencia en `kit/minex-layer/` | En este repositorio |
| Objetos en 3D en la mano | [Actually 3D Stuff](https://modrinth.com/resourcepack/actually-3d-stuff) | Público; la capa aún no lo instala |
| Entrada al juego, inicio de sesión, paquete de recursos del servidor, caras de jugadores | Servidores de MineX | Aún no abierto |
| Animaciones al andar y correr, marcas de «está escribiendo» | No se incluyen | Su licencia solo cubre la web de MineX |

«Pendiente de publicar» quiere decir que MineX lo tiene hecho y funcionando en gather.minex.gg, pero aún no lo ha subido
aquí. Sin la capa del motor, el menú carga pero avisa de que no puede entrar a MineX.

## Cómo lo monta un operador

1. **Pide una puerta.** Rellena el [formulario de interés](https://github.com/MineX-server/minex-community-web/issues/new?template=pilot-request.yml)
   con tu dominio. MineX registra tu dominio (con `https://`) y te da un identificador de puerta. Sin ese registro, la
   entrada de MineX no acepta conexiones desde tu web.
2. **Prepara el VPS.** Linux, un dominio con HTTPS y las herramientas que pide la guía de Horizon web (Rust, wasm-bindgen,
   binaryen, Python 3).
3. **Prepara los recursos del juego** con tu propia copia de Minecraft, siguiendo la guía de Horizon web. Este kit no
   lo hace ni lo explica.
4. **Monta tu copia:**

   ```bash
   kit/assemble.sh --door TU-PUERTA --name "Tu comunidad" --build
   ```

   Descarga Horizon web en el commit fijado y comprueba que es ese. Después aplica la capa de MineX en el motor si ya
   está publicada, compila con el propio script de Horizon web, añade el menú y el panel de MineX y escribe
   `minex-config.json`. El resultado queda en `kit/out/site/`. Con `--dry-run` solo enseña los pasos.
5. **Sírvelo** con las cabeceras de aislamiento que necesita el motor (COOP y COEP). Hay ejemplos para [nginx](serve/nginx.conf.example) y [Caddy](serve/Caddyfile.example).
6. **Comprueba** que tu web sirve la capa de MineX sin cambios:
   `python3 tools/check_site.py https://tu-dominio kit/minex-layer/SHA256SUMS`.
7. **MineX activa tu puerta.** Desde ese momento tus jugadores entran.

Una IA puede seguir estos pasos con la skill [`minex-kit`](../.claude/skills/minex-kit/SKILL.md).

## Qué ve el jugador

1. Abre tu web y ve el menú de MineX con el nombre de tu comunidad: «Entrando por …».
2. Pulsa **PLAY**. Si no ha iniciado sesión, se abre una ventana de **minex.gg**. Ahí escribe su correo y su código y
   acepta entrar por tu comunidad. Tu web nunca ve el correo, el código ni la sesión.
3. La ventana se cierra y el juego se conecta a `wss://play.minex.gg` con un ticket que dura 30 segundos y sirve una
   sola vez.
4. Aparece en la plaza de Gather, al lado de Toly, con su bolsa y su dinero como los dejó.
5. Todo lo que mueva dinero real o la cartera se abre en minex.gg y se confirma allí, nunca dentro de tu web.

## Lo que tienes que saber como operador

- **Los recursos del juego los sirves tú.** Al montar el juego en tu web, tu servidor manda a cada jugador archivos
  preparados desde Minecraft. Esa decisión y su responsabilidad son tuyas. Lee el EULA de Minecraft. Horizon web pide
  que cada uno lo compile por su cuenta.
- **Tu web controla la página del juego.** Por eso el inicio de sesión y el dinero se quedan en minex.gg, y MineX puede
  suspender una puerta en segundos.
- **No cambies la capa de MineX.** El menú, el panel de Gather y la configuración tienen que ser los publicados aquí.
  Si los cambias, MineX puede suspender tu puerta. Tu página de entrada, tus textos y tu diseño fuera del juego son
  tuyos.
- **El nombre y el logo de MineX** se usan como dice [TRADEMARKS.md](../TRADEMARKS.md).
