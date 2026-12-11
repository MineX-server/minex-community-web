# 3. El viaje del jugador

> Parte de la [propuesta](README.md). Anterior: [2. Seguridad, en corto](02-seguridad.md) · Siguiente: [4. Qué publica MineX](04-que-publica-minex.md)

## En un dibujo

```mermaid
sequenceDiagram
    autonumber
    actor J as Jugador (móvil o PC)
    participant W as Web de la comunidad
    participant MX as MineX (wss://play.minex.gg)
    participant G as minex.gg

    J->>W: Pulsa el enlace de su comunidad
    W->>MX: El cliente se conecta (solo si la web está aprobada)
    MX-->>J: "Inicia sesión en minex.gg"
    J->>G: Inicia sesión en la web de MineX
    G-->>MX: Billete de un solo uso
    MX-->>J: Entra en el mundo
```

## Paso a paso

1. **El jugador pulsa el enlace de su comunidad.** El enlace ya lleva la dirección de MineX, por ejemplo `https://web-de-la-comunidad.example.invalid/?args=--server%20wss://play.minex.gg`.
2. **El cliente se conecta a MineX.** El servidor solo acepta webs de la lista de aprobadas.
3. **El jugador inicia sesión en minex.gg**, en la web de MineX y no dentro del juego. *(En preparación.)*
4. **Juega.** El servidor le envía el paquete de recursos de MineX si su cliente lo admite.

Las siguientes veces solo pulsa el enlace.

## La explicación para un jugador, en 15 segundos

> "Pulsa el enlace de tu comunidad, inicia sesión en minex.gg cuando te lo pida, y a jugar. Tu contraseña y tu cartera solo se usan en minex.gg."
