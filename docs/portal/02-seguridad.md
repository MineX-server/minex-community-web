# 2. Seguridad, en corto

> Parte de la [propuesta](README.md). Anterior: [1. La idea](01-la-idea.md) · Siguiente: [3. El viaje del jugador](03-el-viaje-del-jugador.md)

## Quién pone cada cosa

| Pone MineX | Pone la comunidad | Se queda en MineX |
| --- | --- | --- |
| La dirección del servidor y la guía de conexión | Su web y el cliente web, montado según su propio proyecto | Mundos, cuentas, cartera, tienda y economía |
| Este repositorio, con licencia MIT | Su dominio con HTTPS | Lo que tiene licencia solo para MineX |
| La lista de webs aprobadas | | La decisión de aprobar o retirar una web |

## Qué puede hacer quien aloja el cliente

Quien aloja la web controla la página donde corre el juego. Lo probamos con una web modificada a propósito:

| Prueba | Resultado |
| --- | --- |
| Leer lo que escribe el jugador dentro del juego (chat, comandos, códigos) | **Sí puede** |
| Escribir en el chat o mandar comandos como si fuera el jugador | **Sí puede** |
| Ver la contraseña o la cartera del jugador en minex.gg | No: es otra web |
| Pasar la comprobación de archivos con la página modificada | No: `tools/check_site.py` lo detecta |

Por eso la regla es: **en la web de una comunidad no se hace nada que tenga valor sin confirmarlo en minex.gg.**

## Cómo se protege al jugador

1. **La sesión se inicia en minex.gg**, no escribiendo un código dentro del juego. La comunidad nunca ve el email ni el código. *(En preparación.)*
2. **Lo que mueve valor se confirma en minex.gg:** pagos, intercambios y tienda. El servidor sabe desde qué web entra cada jugador. *(En preparación.)*
3. **Solo webs aprobadas.** El servidor acepta conexiones web solo desde los dominios de la lista.
4. **El cliente no se toca.** `tools/check_site.py` compara cada web con los hashes publicados. Si cambia, la web sale de la lista.

La comprobación automática tiene un límite: una web malintencionada podría enseñar una cosa al comprobador y otra al jugador. Por eso la protección de verdad son los puntos 1 y 2, que no dependen de la web.

> Esto no es la opinión de un abogado. Antes de abrirlo al público conviene una revisión legal.
