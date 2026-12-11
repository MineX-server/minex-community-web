# Propuesta: clientes web conectados a MineX

> **Estado: propuesta en estudio. Todavía no se puede jugar así.** La entrada web de MineX para clientes de otras webs no está abierta. Lo que funciona hoy está en el [README principal](../../README.es.md).

La idea en una frase: **el jugador pulsa un enlace, una comunidad aprobada aloja el cliente web, y ese cliente se conecta a MineX, donde está el mundo.**

```mermaid
flowchart LR
    J["Jugador<br/>pulsa un enlace"] --> C["Comunidad aprobada<br/>aloja el cliente web"]
    C -- "wss://play.minex.gg" --> M["MineX<br/>el mundo"]
```

## Documentos

1. [La idea](01-la-idea.md)
2. [Seguridad, en corto](02-seguridad.md)
3. [El viaje del jugador](03-el-viaje-del-jugador.md)
4. [Qué publica MineX y guía para la IA](04-que-publica-minex.md)

## Antes de abrirlo

| Pendiente | Por qué |
| --- | --- |
| El jugador inicia sesión en minex.gg, no escribiendo un código dentro del juego | Quien aloja el cliente puede leer lo que se escribe dentro del juego |
| Pagos, intercambios y tienda se confirman en minex.gg cuando el jugador entra desde una web de comunidad | Quien aloja el cliente puede escribir y mandar comandos en nombre del jugador |
| Entrada web real en el servidor y lista de webs aprobadas | Hoy solo existe en pruebas |
