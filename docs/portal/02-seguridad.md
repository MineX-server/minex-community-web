# 2. Seguridad

> Parte de la [propuesta](README.md). Anterior: [1. La idea](01-la-idea.md) · Siguiente: [3. El viaje del jugador](03-el-viaje-del-jugador.md)

## La regla

**En la web de una comunidad no se hace nada que tenga valor sin confirmarlo en minex.gg.**

## Qué puede hacer quien aloja el cliente

Quien aloja la web controla la página donde corre el juego. Las dos primeras filas las comprobamos con una web modificada a propósito; las demás se siguen de ellas:

| ¿Puede…? | Respuesta |
| --- | --- |
| Leer lo que escribe el jugador dentro del juego: chat, mensajes privados, comandos y códigos | **Sí** |
| Escribir en el chat o mandar comandos como si fuera el jugador | **Sí** |
| Mover objetos o dinero del juego con esos comandos | **Sí, hoy.** Por eso lo que mueve valor tiene que confirmarse en minex.gg |
| Enseñar una ventana falsa que pida el email o el código | **Sí.** MineX nunca los pide dentro de la web de una comunidad |
| Ver la contraseña, la sesión o la cartera del jugador en minex.gg | No: es otra web y el navegador las separa |
| Cambiar el cliente sin que lo notemos en la comprobación | No: `tools/check_site.py` lo detecta, con el límite de abajo |

## Cómo se protege al jugador

1. **La sesión se inicia en minex.gg**, no escribiendo un código dentro del juego. MineX da al cliente un billete de un solo uso que caduca en 30 segundos. La comunidad nunca ve el email ni el código. *(Pendiente: el protocolo de puertas ya tiene este billete, sin activar.)*
2. **Lo que mueve valor se confirma en minex.gg:** pagos, intercambios, tienda y retiradas. El servidor sabe desde qué web entra cada jugador. *(Pendiente.)*
3. **Lo que ya está cerrado para las puertas se cierra también aquí:** recompensas, objetos reclamables y cartera no se pueden usar desde la web de una comunidad. *(Pendiente.)*
4. **Repositorio público de cada comunidad.** La comunidad publica la configuración de su web y MineX la revisa.
5. **Comprobación de la web en vivo.** `tools/check_site.py` descarga los archivos del cliente y los compara con los hashes publicados por MineX. Si algo cambia, MineX desconecta esa web.

## Los límites, dichos claro

- **El repositorio público no prueba lo que sirve la web.** Una comunidad puede publicar una cosa y servir otra. Por eso existe el punto 5.
- **La comprobación en vivo se puede engañar.** Una web malintencionada puede enseñar una versión limpia al comprobador y otra al jugador.
- **La lista de webs solo frena a los navegadores.** El servidor mira de qué web viene la conexión, pero un programa hecho a medida puede mentir sobre eso. Sirve para que nadie monte una web sin permiso, no para parar a un atacante.
- **Mover objetos dentro del mundo** (tirarlos al suelo, dejarlos en un cofre) no se puede confirmar fuera. Quien aloja el cliente podría hacerlo en nombre del jugador mientras juega.

Por eso la protección de verdad son los puntos 1, 2 y 3, que no dependen de la web de la comunidad.

## Para el jugador, en una frase

> Tu contraseña, tu código y tu cartera solo se escriben en minex.gg. Si una web te los pide dentro del juego, es una trampa.

> Esto no es la opinión de un abogado. Antes de abrirlo al público conviene una revisión legal.
