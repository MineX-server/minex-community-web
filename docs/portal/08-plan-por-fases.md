# 8. Plan por fases

> Parte de la [propuesta](README.md). Anterior: [7. Preguntas frecuentes](07-preguntas-frecuentes.md)

**Todavía no se puede jugar así.** Este es el camino hasta abrir la entrada web de MineX a clientes alojados por comunidades o terceros. La web actual de MineX sigue funcionando igual mientras tanto.

```mermaid
flowchart LR
    F0["✅ Fase 0<br/>Prueba local"] --> F1["Fase 1<br/>Entrada web aparte"]
    F1 --> F2["Fase 2<br/>Recursos del SMP<br/>para otras webs"]
    F2 --> F3["Fase 3<br/>Abrir el SMP"]
    F3 --> F4["Fase 4<br/>Cliente publicado<br/>y guía para la IA"]
    F4 --> F5["Fase 5<br/>Londres y Gather"]
```

## ✅ Fase 0. Prueba local (hecha el 11 de diciembre de 2026)

Una comunidad simulada montó el cliente web en un VPS de 4 GB de RAM y 2 CPU, todo en una máquina de pruebas.

| Qué se comprobó | Resultado |
| --- | --- |
| Montar la web, de principio a fin | 2 min 20 s, con 2,8 GB de RAM como máximo |
| Motor del cliente frente al de MineX | El mismo |
| Entrar al mundo de pruebas | PC 13,0 s · móvil 11,6 s (la versión de MineX: 11,5 s) |
| Chat y movimiento | Funcionan |
| Una web modificada a propósito | Lee lo que escribe el jugador y escribe en su nombre. `tools/check_site.py` detecta el cambio. Ver [Seguridad](02-seguridad.md) |
| Extras de la web de MineX (menús, Gather y demás) | No vienen. Se quedan en la web de MineX |

## Fase 1. Entrada web aparte

Una entrada nueva, `wss://play.minex.gg`, separada de la que usan hoy los jugadores, para no tocar lo que ya funciona.

- Protegida contra bots y con límites por jugador.
- Solo acepta conexiones que llegan por su protección; una conexión directa se rechaza.

**Hecha cuando:** desde fuera, `wss://play.minex.gg` llega al lobby de MineX.

## Fase 2. Recursos del SMP para otras webs

El paquete de recursos del SMP tiene que poder descargarse desde la web de una comunidad. MineX lo alojará en un dominio propio con los permisos del navegador necesarios. Los jugadores de Java no notan nada.

**Hecha cuando:** un cliente web de otra web entra en el SMP de pruebas con el paquete aplicado.

## Fase 3. Abrir el SMP

1. Prueba de punta a punta en el SMP de pruebas, con el inicio de sesión en minex.gg.
2. Las reglas de [Seguridad](02-seguridad.md) activas: lo que tiene valor se confirma en minex.gg.
3. Abrir la entrada a las primeras webs aprobadas y vigilar la primera semana.

## Fase 4. Cliente publicado y guía para la IA

1. MineX publica su cliente ya compilado, con sus hashes y sin archivos del juego, para que `tools/check_site.py` tenga con qué comparar.
2. Se activa la guía para la IA (`.claude/skills/minex-connect/`).
3. Se publica la lista de webs conectadas.

## Fase 5. Londres y Gather

Hoy solo se abren desde la web de MineX. Para que lleguen desde cualquier web, tienen que pasar por la misma entrada y el mismo inicio de sesión que el SMP.

## Antes de la primera versión publicada

- [ ] Inicio de sesión en minex.gg con billete de un solo uso, no un código escrito dentro del juego.
- [ ] Pagos, intercambios y tienda se confirman en minex.gg cuando el jugador entra desde la web de una comunidad.
- [ ] Revisión de licencias de lo que lleva el cliente, y publicación del código que pidan esas licencias.
- [ ] Revisión legal antes de abrirlo al público.
- [ ] Fases 1 a 3 terminadas.

## Lo que no está en este repositorio

- **Un instalador.** MineX no explica cómo conseguir ni preparar archivos del juego. Cada comunidad monta el cliente web siguiendo las instrucciones de su propio proyecto.
- **El cliente compilado de MineX.** Llega en la fase 4.
