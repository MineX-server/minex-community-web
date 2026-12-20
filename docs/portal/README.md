# Propuesta: clientes web conectados a MineX

> **Estado: propuesta. Todavía no se puede jugar así.** La entrada web de MineX para clientes de otras webs no está abierta. Lo que funciona hoy está en el [README principal](../../README.es.md).

**MineX es el destino.** Una comunidad o un tercero aloja el cliente web. El jugador entra desde esa web y llega al mundo de MineX.

```mermaid
flowchart LR
    J["Jugador<br/>entra en su web"] -- "1 clic" --> C["Una comunidad o un tercero<br/>aloja el cliente web"]
    C -- "wss://play.minex.gg" --> M["MineX<br/>el mundo"]
```

Por ahora, mientras arrancamos, MineX revisa cada web antes de conectarla.

## Documentos

1. [La idea](01-la-idea.md)
2. [Seguridad](02-seguridad.md)
3. [El viaje del jugador](03-el-viaje-del-jugador.md)
4. [Qué publica MineX y guía para la IA](04-que-publica-minex.md)
5. [Guía para comunidades](05-guia-comunidad.md)
6. [Lo que ya se inventó: investigación](06-lo-que-ya-se-invento.md)
7. [Preguntas frecuentes](07-preguntas-frecuentes.md)
8. [Plan por fases](08-plan-por-fases.md)

## Antes de abrirlo

| Pendiente | Por qué |
| --- | --- |
| El jugador inicia sesión en minex.gg, no escribiendo un código dentro del juego | Quien aloja el cliente puede leer todo lo que se escribe dentro del juego |
| Pagos, intercambios y tienda se confirman en minex.gg cuando el jugador entra desde la web de una comunidad | Quien aloja el cliente puede escribir y mandar comandos en nombre del jugador |
| Las partes que ya están cerradas para las puertas (recompensas, objetos reclamables, cartera) se cierran también para estos clientes | Hoy esa regla solo vale para las puertas |
| La entrada web en el servidor | Hoy solo existe en pruebas |
