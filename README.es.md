# MineX Community Web

**Creando webs comunitarias de código abierto para un único MineX compartido.**

[English](README.md) · [Resumen del proyecto](docs/project-brief.md) · [Hoja de ruta](docs/roadmap.md)

La idea es sencilla: una comunidad instala la web de MineX en su VPS o dominio. Los jugadores entran en esa web, inician sesión mediante MineX y llegan a los mismos mundos que todos los demás. Su cuenta, personaje y progreso siguen en MineX.

Piensa en cada VPS como otra **puerta de entrada** al mismo juego en la nube. Aloja la web; no crea otro mundo de MineX ni funciona como un nodo de blockchain.

*Un mundo compartido debería ser más grande que cualquiera de las webs que lo abren.*

> **Qué funciona hoy:** este repositorio incluye el **paquete de puerta** (`door/`): un pequeño servidor Node.js que sirve la página de tu comunidad con un botón **Jugar**. Jugar lleva al jugador a la web oficial de MineX, donde inicia sesión y juega en el mundo compartido de Londres. El protocolo ([protocolo de puertas](docs/door-protocol.md)) está construido en el lado de MineX y probado de principio a fin en una máquina de pruebas, **con aprobación manual**: una puerta funciona solo cuando MineX la registra y la activa, y MineX todavía no lo abrió al público. El juego corre en la web de MineX, no en tu VPS; alojar el juego dentro de la página de una comunidad («puerta fina») existe solo como piloto del protocolo. La vista previa de instalación anterior sigue aquí.

## Cómo funciona

1. Una comunidad instala el paquete de puerta en su VPS ([guía de instalación](docs/install.md), en inglés; el Claude del operador puede seguir la skill `minex-door` incluida).
2. Un jugador entra en la web de esa comunidad y pulsa Jugar.
3. La página oficial de MineX dice «You are entering MineX through <tu comunidad>» y el jugador inicia sesión allí si hace falta.
4. El juego se abre en la web de MineX, en el mismo mundo que todos. La web de la comunidad nunca ve el email, el código, la cookie ni la wallet del jugador.

MineX mantiene el juego, las cuentas y los servicios sensibles. La web de una comunidad puede recibir jugadores, pero no aprobar operaciones de cuenta o wallet por ellos.

## ¿Por qué muchas puertas?

El objetivo es que cualquiera pueda alojar una puerta en su propia VPS, sin depender de que MineX mantenga todas las webs. Las comunidades de distintos países pueden elegir dónde alojar la suya.

Si una web cierra o deja de estar disponible en una región, un jugador debería poder entrar por otra, siempre que el servicio compartido de MineX sea accesible. Encontraría la misma cuenta, personaje, progreso y acceso a su wallet de MineX. Un jugador existente no tendría que registrarse de nuevo en cada web; un jugador nuevo crearía una sola cuenta MineX mediante el acceso oficial.

Así dependemos menos de una única web y las comunidades pueden ayudar de verdad a mantener MineX accesible. Esto no hace que el juego compartido sea independiente de los servidores de MineX. La idea es dar más resistencia a la puerta de entrada mientras todos siguen jugando juntos.

**Hoy todas las puertas siguen pasando por el dominio de MineX** para iniciar sesión y jugar. Una puerta sigue funcionando si cae la web de otra comunidad, no si cae el dominio de MineX. Las puertas ya pueden pasar a otros dominios oficiales de MineX firmados con su clave; el lado de MineX es el siguiente paso. Ver [dominios oficiales de reserva](docs/official-domains.md) (en inglés).

## Prueba lo que ya existe

Necesitas Git y Python 3.10 o posterior. Esto inicia una **página de prueba**, no el juego:

```bash
git clone https://github.com/MineX-server/minex-community-web.git
cd minex-community-web
python3 tools/preview.py --port 8787
```

Abre <http://127.0.0.1:8787> en ese ordenador. Para detener la vista previa, pulsa `Ctrl+C`.

Para comprobar el paquete:

```bash
python3 tools/check_public.py
python3 -m unittest discover -s tests -v
```

Si usas una VPS mediante SSH, sigue el [plan de pruebas en VPS](docs/vps-test-plan.md). La vista previa no pide contraseña de MineX, wallet ni clave de API.

## Qué falta

| Ahora | Objetivo |
| --- | --- |
| Paquete de puerta, protocolo y pruebas; el lado de MineX construido y apagado hasta la aprobación | Puertas comunitarias aprobadas y abiertas a jugadores |
| [Solicitudes de comunidades interesadas](https://github.com/MineX-server/minex-community-web/issues/new?template=pilot-request.yml) | Puertas registradas y activadas por MineX |
| El juego corre en la web de MineX (puerta de enlace) | Opcionalmente, el juego dentro de la página de una comunidad, cuando el motor y las licencias lo permitan |

La [hoja de ruta](docs/roadmap.md) muestra qué debemos construir y probar antes de poder decir «instálalo y juega». [@MineX-server](https://github.com/MineX-server) es el primer operador interesado registrado. Puedes [añadir tu comunidad a la lista](https://github.com/MineX-server/minex-community-web/issues/new?template=pilot-request.yml); una solicitud no activa por sí sola un servidor. Consulta el [proceso del piloto](docs/pilot.md).

## Dos formas de entrar

| Forma de entrar | Quién sirve la página del juego | Estado |
| --- | --- | --- |
| **Puerta** (`door/`) | MineX | Construida y probada; apagada hasta que MineX apruebe una puerta. [Guía de instalación](docs/install.md) |
| **Cliente web** | Una comunidad o un tercero, conectado a `wss://play.minex.gg` | Propuesta; todavía no se puede jugar así. [Propuesta](docs/portal/README.md) · [plan por fases](docs/portal/08-plan-por-fases.md) |

## ¿Por qué código abierto y Solana?

Queremos que la **capa de alojamiento web** sea reutilizable para que comunidades de distintos lugares ayuden a entrar en el mismo MineX y su economía conectada con Solana. La wallet del jugador sigue vinculada a su cuenta MineX, no a la web comunitaria que visita. Este repositorio no publica una wallet, una API privada ni un sistema de aprobación financiera. No es una propuesta de token ni de play-to-earn.

Las webs pueden repartirse entre VPS independientes. Los mundos y las cuentas siguen bajo MineX: hablamos de **alojamiento web distribuido**, no de un juego totalmente descentralizado. El [resumen del proyecto](docs/project-brief.md) separa lo que ya es público de los próximos hitos.

## Mapa del repositorio

| Carpeta o archivo | Qué es |
| --- | --- |
| [`docs/`](docs/README.md) | Todos los documentos, con un índice |
| [`docs/portal/`](docs/portal/README.md) | Propuesta de clientes web |
| `door/` | Paquete de puerta: servidor de la portada y sus pruebas |
| `tools/` | `check_public.py` (deja fuera archivos del juego y secretos), `check_site.py` (comprueba una web en vivo), vista previa y empaquetado |
| `tests/` | Pruebas que se ejecutan en cada subida |
| `.claude/skills/` | Guías para el Claude de un operador: `minex-door` y `minex-connect` |
| `.github/ISSUE_TEMPLATE/` | Formularios de interés y de solicitud de cliente web |
| [`SECURITY.md`](SECURITY.md) · [`TRADEMARKS.md`](TRADEMARKS.md) | Avisos de seguridad · uso de nombres y logotipos |

## Participa y consulta los detalles

Empieza por [CONTRIBUTING.md](CONTRIBUTING.md). Consulta la [arquitectura](docs/architecture.md), las [pruebas](docs/testing.md) y la [notificación de problemas de seguridad](SECURITY.md). Nunca publiques contraseñas, OTP, claves SSH ni datos de recuperación de wallets en una incidencia.

Los archivos originales de este repositorio usan la [licencia MIT](LICENSE). La licencia no concede derechos sobre la marca MineX, servicios privados ni código o recursos de juego de terceros; ver [TRADEMARKS.md](TRADEMARKS.md). Este repositorio no contiene archivos del juego y una puerta nunca los copia: el juego lo sirve solo MineX.
