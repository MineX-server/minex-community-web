# Lo que falta en el lado de MineX

> Parte del [kit](README.md). Estas tareas son de MineX, no del operador. Hasta que estén hechas, una copia montada con
> el kit carga el menú pero no puede entrar al juego.

## 1. La entrada `wss://play.minex.gg`

Hoy el juego web solo acepta conexiones desde la propia web de MineX: cualquier otro origen recibe un error. Hace falta:

- Un nombre nuevo, `play.minex.gg`, delante del mismo puente que usa la web de MineX, o de una copia suya.
- Que acepte **solo los orígenes de puertas registradas y activas**, cada una con su límite de jugadores.
- Protección contra bots y límites por IP, como en la entrada actual.
- CORS solo para esos orígenes, en las pocas rutas que usa la capa: el paquete de recursos del servidor, las caras de
  los jugadores, los datos de Gather y la identidad del SMP. Esas respuestas llevan también
  `Cross-Origin-Resource-Policy: cross-origin`, porque la página de la comunidad está aislada (COEP).

## 2. El inicio de sesión para webs de comunidades

El protocolo de puertas ya tiene un nivel «delgado» en piloto ([door-protocol.md](../docs/door-protocol.md)): el jugador
inicia sesión en la web de MineX, acepta entrar por esa comunidad, y la comunidad recibe un ticket de juego que dura
30 segundos y sirve una vez. Falta:

- **Abrirlo al reino del SMP**, con Gather como destino. Hoy una sesión de puerta solo puede ir a London: el SMP lo
  rechaza a propósito.
- **Conectarlo con la entrada de confianza del SMP**, para que el jugador llegue como su propio jugador de MineX sin
  segundo código, con una marca de «viene por la puerta X».
- **El menú de MineX en una web ajena** enseña «Iniciar sesión con MineX» y abre la ventana de minex.gg. Nunca pide el
  correo ni el código dentro de la web de la comunidad.
- **Que el inicio de sesión no dependa de un solo servicio.** Si el servicio de cuentas se cae, se caen a la vez la web
  de MineX y todas las puertas.

## 3. Gather y el dinero

- Los mensajes del canal de Gather y el panel de recursos ya viajan dentro de la conexión del juego, así que funcionan
  igual desde cualquier web.
- Una web ajena controla la página del juego y puede escribir comandos como si fuera el jugador. Por eso, con la marca
  de puerta, **todo lo que mueva dinero real, la cartera o retiradas se confirma en minex.gg**, nunca dentro del juego.
- Las monedas del juego y la casa de subastas pueden seguir dentro del juego, con límites por sesión de puerta.

## 4. Publicar la capa de MineX

Lo publica MineX en este repositorio, cuando lo apruebe:

| Qué | Dónde | Nota |
| --- | --- | --- |
| Capa del motor | `kit/engine-patches/` | Serie de cambios sobre el commit fijado de Horizon web, sin las dos piezas que no se pueden dar |
| Menú de MineX | `kit/minex-layer/public/` | Con el inicio de sesión por ventana de minex.gg y `minex-config.json` |
| Panel de Gather | `kit/minex-layer/public/` | Sin cambios respecto a gather.minex.gg |
| Lumina con el arreglo de MineX | `kit/minex-layer/public/shaders/` | Con su licencia GPL-3.0 y el código cambiado |
| Hashes de lo publicado | `kit/minex-layer/hashes.json` | Para que `tools/check_site.py` compruebe cada web |

## 5. Licencias que hay que resolver antes

- **Animaciones al andar y correr:** la licencia que tiene MineX cubre solo su web. Para las comunidades hace falta el
  permiso escrito de sus autores. Sin él, el motor usa el movimiento normal.
- **Marcas de «está escribiendo»:** igual. Alternativa: que MineX publique sus propios dibujos para esas marcas.
- **Películas de Toly en Gather:** revisar los modelos de los personajes antes de publicarlas.
- **Escena viva del menú:** revisar antes de publicarla. El menú normal funciona sin ella.
