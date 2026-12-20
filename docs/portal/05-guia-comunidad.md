# 5. Guía para comunidades

> Parte de la [propuesta](README.md). Todavía no se puede hacer: la entrada web de MineX no está abierta. Anterior: [4. Qué publica MineX](04-que-publica-minex.md) · Siguiente: [6. Lo que ya se inventó](06-lo-que-ya-se-invento.md)

Cinco pasos, de la solicitud a la web en marcha.

| Paso | Quién | Qué |
| --- | --- | --- |
| 1. Solicitud | Comunidad | Abre una [solicitud de cliente web](https://github.com/MineX-server/minex-community-web/issues/new?template=web-client-request.yml) con su dominio y el repositorio público de su web |
| 2. Revisión | MineX | Mira ese repositorio y el dominio |
| 3. Montaje | Comunidad | Monta el cliente web siguiendo las instrucciones de su propio proyecto y pone el enlace a `wss://play.minex.gg` |
| 4. Comprobación | MineX | Pasa `tools/check_site.py` sobre la web: debe decir `unchanged` |
| 5. En marcha | Comunidad | Publica su enlace. MineX repite la comprobación a menudo |

## Qué necesita la comunidad

- **Un VPS de 4 a 8 GB** y **un dominio propio con HTTPS.** El navegador solo deja jugar en HTTPS.
- **Un repositorio público** con la configuración de su web, para que MineX y cualquiera puedan revisarla.

## Reglas

- Se sirve el cliente **sin cambios**. Si la comprobación falla, MineX desconecta esa web hasta que se corrija.
- Nada de pedir email, códigos, contraseñas, cartera o pagos en la web de la comunidad.
- La web puede tener su portada, sus noticias y su estilo alrededor del juego, pero no dentro del juego.
- MineX no explica cómo conseguir ni preparar archivos del juego. Eso es cosa del proyecto del cliente y de quien lo aloja.
