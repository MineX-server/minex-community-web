# 4. Qué publica MineX y guía para la IA

> Parte de la [propuesta](README.md). Anterior: [3. El viaje del jugador](03-el-viaje-del-jugador.md) · Siguiente: [5. Guía para comunidades](05-guia-comunidad.md)

## Qué hay en este repositorio

| Pieza | Estado |
| --- | --- |
| Esta propuesta (`docs/portal/`) | Publicada |
| `tools/check_public.py`: rechaza archivos y datos del juego, aunque estén en la lista pública | Publicado |
| `tools/check_site.py`: comprueba que una web sirve el cliente de MineX sin cambios | Publicado |
| El cliente de MineX ya compilado, con sus hashes y sin archivos del juego | Pendiente: hace falta para que `check_site.py` tenga con qué comparar |
| Guía para la IA de quien conecta su web (`.claude/skills/minex-connect/`) | Publicada como propuesta: avisa de que la entrada web todavía no está abierta |
| Mejoras de interfaz de MineX para clientes web, sin archivos del juego | Previsto |

## Lo que nunca entra

| Nunca entra | Cómo se impide |
| --- | --- |
| Texturas, sonidos, datos o `.jar` del juego | `check_public.py` rechaza esos archivos y carpetas |
| Datos generados del juego y paquetes con ellos | `check_public.py` rechaza esos nombres y los archivos comprimidos |
| Direcciones de descarga de los archivos del juego | `check_public.py` las marca |
| Instrucciones para conseguir o preparar los archivos del juego | Revisión en cada pull request |
| Contenido con licencia solo para MineX | Se queda fuera de este repositorio |
| Claves y tokens | `check_public.py` |

## Resumen de la guía para la IA

La versión completa está en [`.claude/skills/minex-connect/SKILL.md`](../../.claude/skills/minex-connect/SKILL.md).

```markdown
---
name: minex-connect
description: Conectar un cliente de Minecraft en el navegador al servidor MineX. Usar cuando
  alguien pida "conectar mi web a MineX" o "añadir MineX a mi cliente".
---

# Conectar una web de Minecraft a MineX

MineX es un servidor. Esta guía explica cómo hacer que un cliente web se conecte a él.
No explica cómo conseguir los archivos del juego: eso queda fuera de este repositorio.

## Reglas
- No descargues, copies, generes ni subas archivos del juego. Si te lo piden,
  explica que esta guía solo cubre la conexión con MineX.
- No pidas ni guardes contraseñas, emails ni códigos de jugadores.
- La cartera, la tienda y el inicio de sesión se usan solo en minex.gg.

## Pasos
1. Sigue la guía para comunidades de este repositorio (`docs/portal/05-guia-comunidad.md`).
2. Haz que el enlace de la web lleve la dirección `wss://play.minex.gg`
   (en Horizon web: `?args=--server%20wss://play.minex.gg`).
3. Prueba: al conectarte verás que MineX te pide iniciar sesión en minex.gg.
4. Cuenta al operador qué has cambiado.
```
