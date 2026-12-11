# 1. La idea

> Parte de la [propuesta](README.md). Siguiente: [2. Seguridad, en corto](02-seguridad.md)

## En tres frases

1. **El cliente web no es de MineX.** Lo aloja una comunidad aprobada o un tercero, siguiendo las instrucciones del propio proyecto del cliente (por ejemplo [Horizon web](https://github.com/nobuildersnotools/horizon-web)).
2. **MineX es el servidor.** Pone el mundo, las cuentas, la dirección `wss://play.minex.gg` y la guía para conectar un cliente a esa dirección.
3. **El jugador solo pulsa un enlace** de su comunidad y aparece dentro de MineX, en el móvil o en el PC.

## El dibujo

```mermaid
flowchart LR
    H["Proyecto del cliente web<br/>(su propio GitHub)"]
    G["GitHub de MineX<br/>(dirección y guía de conexión)"]
    C["Web de la comunidad<br/>(su VPS)"]
    J(("Jugador:<br/>un clic"))
    M["Servidor MineX"]

    H -- "cómo montar el cliente" --> C
    G -- "cómo conectarlo a MineX" --> C
    J -- "enlace" --> C
    C -- "wss://play.minex.gg" --> M
```

## Quién hace cada cosa

| Quién | Qué hace |
| --- | --- |
| **El proyecto del cliente web** | El cliente en el navegador y sus propias instrucciones |
| **La comunidad** | Monta el cliente en su web, lo apunta a MineX y pide que MineX apruebe su dominio |
| **MineX** | El servidor, la dirección, la lista de webs aprobadas y la guía de conexión |
| **El jugador** | Pulsa el enlace, inicia sesión en minex.gg y juega |

## Lo que MineX no hace

MineX no aloja, no reparte y no explica cómo conseguir archivos del juego. Este repositorio tampoco los contiene, y su comprobador (`tools/check_public.py`) rechaza archivos y datos del juego.

## Por qué es bueno para MineX

- **Cada comunidad trae su gente** con su propia web, y todos acaban en el mismo mundo.
- **Un cliente web sin MineX no tiene adónde ir:** lo valioso (mundos, cuentas, economía y la marca) sigue en MineX.
