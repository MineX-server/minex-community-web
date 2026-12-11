# 1. La idea

> Parte de la [propuesta](README.md). Siguiente: [2. Seguridad](02-seguridad.md)

## En tres frases

1. **MineX no reparte Minecraft ni depende de ningún launcher.** Es el servidor, el destino.
2. **Una comunidad o un tercero aloja el cliente web** en su propia web, siguiendo las instrucciones del propio proyecto del cliente (por ejemplo [Horizon web](https://github.com/nobuildersnotools/horizon-web)).
3. **El jugador pulsa un enlace** en esa web y aparece dentro de MineX, en el móvil o en el PC.

## Quién hace cada cosa

| Quién | Qué hace |
| --- | --- |
| **El proyecto del cliente web** | El cliente en el navegador y sus propias instrucciones |
| **Una comunidad o un tercero** | Aloja el cliente en su web y pone el enlace a MineX |
| **MineX** | El servidor, las cuentas, la dirección `wss://play.minex.gg` y la guía para conectarse |
| **El jugador** | Pulsa el enlace, inicia sesión en minex.gg y juega |

## Lo que MineX no hace

MineX no aloja, no reparte y no explica cómo conseguir archivos del juego. Este repositorio tampoco los contiene, y su comprobador (`tools/check_public.py`) los rechaza.

## Por qué es bueno para MineX

- **Cada comunidad trae su gente** con su propia web, y todos acaban en el mismo mundo.
- **Un cliente web sin MineX no tiene adónde ir:** lo valioso (mundos, cuentas, economía y la marca) sigue en MineX.
