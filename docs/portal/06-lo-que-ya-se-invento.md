# 6. Lo que ya se inventó: investigación

> Parte de la [propuesta](README.md). Anterior: [5. Guía para comunidades](05-guia-comunidad.md) · Siguiente: [7. Preguntas frecuentes](07-preguntas-frecuentes.md)

## La pregunta

Una comunidad o un tercero aloja el cliente web, y el jugador juega en MineX desde esa web. Quien aloja la web controla el programa donde el jugador escribe. Puede leer lo que escribe y puede mandar comandos que el jugador no escribió (lo comprobamos en pruebas, ver [Seguridad](02-seguridad.md)).

Este problema no es nuevo. Desde hace décadas hay casos en los que un tercero controla el programa que usa la persona: clientes de correo, extensiones del navegador, clientes no oficiales de juegos, páginas de pago, carteras de cripto. Aquí recogemos qué pasó en cada caso, qué se hizo y si funcionó, para no reinventar la rueda.

## Resumen en una tabla

| Caso | Qué aprendieron | Qué hace MineX con eso |
| --- | --- | --- |
| Inicio de sesión dentro de apps ajenas (RFC 8252) | Quien controla la app ve la contraseña. El inicio de sesión va en el navegador del sistema | Iniciar sesión en minex.gg, nunca dentro del juego |
| Correo: Google y Microsoft quitan las contraseñas a apps de terceros | Dar la contraseña a un tercero causa robos de cuentas | Igual: nunca escribir el código de MineX en la web de una comunidad |
| Bancos en Europa (PSD2) | Confirmar fuera, viendo la cantidad y a quién va | Lo que tiene valor se confirma en minex.gg viendo qué se hace |
| Carteras de cripto: firma clara y robo de Bybit | Si la pantalla de confirmación la controla el atacante, no sirve | La confirmación la sirve solo minex.gg |
| Steam: retenciones y devolución de intercambios | Retrasar y poder deshacer frena a los ladrones | Los intercambios desde la web de una comunidad se pueden deshacer durante unos días |
| Permisos limitados (OAuth, Discord, EVE Online) | Una app de terceros solo puede hacer lo que se le permite, y se puede quitar | La sesión desde la web de una comunidad tiene menos permisos |
| World of Warcraft: funciones protegidas | Algunas acciones solo con una pulsación real del jugador | MineX no controla el cliente, así que eso se hace fuera, en minex.gg |
| RuneScape y Hypixel: clientes de terceros | Lista de clientes permitidos con reglas, y "bajo tu propio riesgo" | Lista de webs con reglas, revisión y desconexión |
| Polyfill.io y The Great Suspender | Algo que era de fiar cambia de dueño y se vuelve malo | La aprobación se revisa siempre y se puede quitar |
| British Airways y PCI DSS | Un solo script cambiado roba todo lo que se escribe. Ahora se exige lista de scripts y avisos de cambios | Lista de archivos con hashes y comprobación frecuente |
| WhatsApp Web Code Verify, Certificate Transparency, compilaciones reproducibles, SRI | Comprobar que el código servido es el publicado | `tools/check_site.py`, hashes públicos y versión fija |
| Chrome Manifest V3 | Prohibido cargar código de fuera del paquete revisado | La web de la comunidad no carga scripts de otros sitios |
| Mastodon, Matrix y el chat firmado de Minecraft | El servidor o el cliente ven los mensajes. El cifrado protege del servidor, no del programa que usas | Dejar claro que quien aloja el cliente ve el chat |
| Microsoft: editores verificados usados para engañar | Un sello de "verificado" se puede conseguir con engaño | El sello no basta: también límites, avisos y desconexión |
| fractureiser (mods de Minecraft, 2023) | Cuentas de comunidades honestas fueron robadas y usadas para repartir malware | Aunque la comunidad sea honesta, su web puede ser atacada |
| X11 y Wayland | Si todos comparten el mismo espacio, cualquiera espía. La solución fue separar | Lo que tiene valor no vive en la web de la comunidad |

## Los casos, uno a uno

### 1. Iniciar sesión dentro de la app de otro (OAuth, RFC 8252)

**Qué pasó.** Muchas apps mostraban la página de inicio de sesión de Google o Facebook dentro de su propia ventana. La app que contiene esa ventana puede leerlo todo.

**Qué hicieron.** El estándar RFC 8252 (BCP 212) dice que en ese caso la app "puede acceder a la credencial completa del usuario" y "puede grabar cada tecla". Por eso exige que las apps **no** usen ventanas propias para iniciar sesión, sino el navegador del sistema.

**¿Funcionó?** Es la práctica recomendada para apps desde 2017.

**Para MineX.** Escribir un código o una contraseña dentro del juego que sirve una comunidad es exactamente este caso. El inicio de sesión tiene que hacerse en minex.gg.

Fuentes: [RFC 8252, sección 8.12](https://rfc-editor.org/rfc/rfc8252.html#section-8.12) · [OAuth 2.0 for Native Apps (BCP 212)](https://www.rfc-editor.org/info/bcp212)

### 2. Correo: las contraseñas dadas a apps de terceros

**Qué pasó.** Durante años, los programas de correo de terceros pedían tu contraseña de Gmail u Outlook y la guardaban.

**Qué hicieron.** Microsoft apagó la "autenticación básica" en Exchange Online desde octubre de 2022. Dio sus datos: más del 99 % de los ataques de "password spray" usaban esa vía, y las empresas que la apagaron tuvieron un 67 % menos de cuentas robadas. Google quitó el acceso de las "apps menos seguras" en 2024 y 2025, porque compartir la contraseña con apps de terceros "facilita" el acceso a los atacantes. Ahora esas apps usan OAuth: la persona inicia sesión en Google o Microsoft, y la app recibe un permiso limitado.

**¿Funcionó?** Sí, con datos públicos de Microsoft.

**Para MineX.** El código de inicio de sesión de MineX nunca se escribe en la web de una comunidad. La comunidad recibe un billete de un solo uso, no la clave.

Fuentes: [Microsoft, 2022](https://www.microsoft.com/en-us/microsoft-365/blog/2022/09/01/microsoft-retires-basic-authentication-in-exchange-online/) · [Microsoft Learn: fin de la autenticación básica](https://learn.microsoft.com/en-us/exchange/clients-and-mobile-in-exchange-online/deprecation-of-basic-authentication-exchange-online) · [Google Workspace, 2023](https://workspaceupdates.googleblog.com/2023/09/winding-down-google-sync-and-less-secure-apps-support.html) · [Universidad de Michigan, aviso de 2024](https://its.umich.edu/communication/collaboration/google/update/less-secure-apps-access-going-away-beginning-june-15-2024)

### 3. Bancos en Europa: confirmar viendo la cantidad y a quién va (PSD2)

**Qué pasó.** Programas maliciosos cambiaban las transferencias dentro del navegador del cliente del banco.

**Qué hicieron.** La norma europea PSD2 exige la "vinculación dinámica" (artículo 5 de la norma técnica 2018/389): el cliente tiene que ver **la cantidad y a quién va**, el código de confirmación vale solo para esa cantidad y esa persona, y si algo cambia, el código deja de valer. El W3C trabaja en "Secure Payment Confirmation", una ventana del propio navegador que enseña la cantidad y el comercio, y que la página no puede falsificar.

**¿Funcionó?** Es la regla en toda la Unión Europea desde 2019.

**Para MineX.** Cuando un jugador hace algo de valor desde la web de una comunidad, MineX le pide confirmarlo en minex.gg, y allí se ve **qué** se va a hacer: qué objeto, a quién, cuánto. Si la acción cambia, la confirmación deja de valer.

Fuentes: [Reglamento delegado (UE) 2018/389, artículo 5](https://www.legislation.gov.uk/eur/2018/389/article/5/data.html) · [EBA, preguntas y respuestas](https://www.eba.europa.eu/single-rule-book-qa/qna/view/publicId/2018_4415) · [W3C Secure Payment Confirmation](https://www.w3.org/TR/2023/CR-secure-payment-confirmation-20230615/) · [MDN: Secure Payment Confirmation](https://developer.mozilla.org/en-US/docs/Web/API/Payment_Request_API/Using_secure_payment_confirmation)

### 4. Carteras de cripto: la pantalla de confirmación es lo que importa

**Qué pasó.** Con la "firma a ciegas", la persona aprueba datos que no puede leer. En febrero de 2025, en el robo a Bybit (unos 1.500 millones de dólares), los atacantes cambiaron el código JavaScript de la web de Safe{Wallet}. Los firmantes vieron una operación normal en su pantalla, pero firmaron otra.

**Qué hicieron.** Ledger y otros fabricantes impulsan la "firma clara": el dispositivo que firma enseña en su propia pantalla, que el ordenador no controla, qué se aprueba. Ledger lo explica así: nunca puedes estar 100 % seguro de que lo que ves en el ordenador o el móvil es lo que firmas.

**¿Funcionó?** La firma clara sí ayuda. Bybit muestra lo contrario: confirmar no sirve si la pantalla de confirmación la controla el atacante.

**Para MineX.** La confirmación tiene que estar en minex.gg y la sirve solo MineX. Nunca dentro de la web de una comunidad, ni en una ventana que esa web pueda dibujar.

Fuentes: [NCC Group sobre Bybit](https://www.nccgroup.com/research/in-depth-technical-analysis-of-the-bybit-hack/) · [SlowMist sobre Bybit](https://slowmist.medium.com/bybits-1-5-billion-theft-unveiled-safe-wallet-front-end-code-tampered-84b78f0fa9c2) · [Check Point sobre Bybit](https://research.checkpoint.com/2025/the-bybit-incident-when-research-meets-reality) · [Communications of the ACM](https://cacm.acm.org/news/behind-the-bybit-crypto-theft) · [Ledger: qué es la firma clara](https://www.ledger.com/academy/what-is-clear-signing) · [Ledger para desarrolladores](https://developers.ledger.com/docs/clear-signing)

### 5. Steam: retrasar y poder deshacer

**Qué pasó.** En 2015, Valve contó que veía unas 77.000 cuentas robadas y vaciadas cada mes. Los ladrones entraban y pasaban los objetos a otra cuenta enseguida.

**Qué hicieron.** En diciembre de 2015, Steam retiene los intercambios hasta 3 días, salvo que la persona confirme con la app móvil (Steam Guard). En 2025 añadió "Trade Protection": los objetos recibidos llegan al momento y se pueden usar, pero durante 7 días no se pueden pasar a otros, y el dueño anterior puede deshacer el intercambio.

**¿Funcionó?** En parte. Los atacantes se adaptaron con malware que actúa dentro del ordenador de la víctima (Malwarebytes lo documentó). Años después, Valve añadió la devolución.

**Para MineX.** Lo que se mueve desde la web de una comunidad se puede deshacer durante unos días, y el objeto recibido no se puede volver a pasar mientras tanto.

Fuentes: [Steam, 2015](https://store.steampowered.com/news/19618/) · [Malwarebytes](https://www.malwarebytes.com/?p=68559) · [PC Gamer, 2025](https://www.pcgamer.com/games/fps/steam-will-let-you-reverse-your-last-7-days-of-cs2-and-soon-other-trades-if-you-accidentally-swap-your-usd10-000-ak-47-for-some-magic-beans) · [TweakTown](https://www.tweaktown.com/news/106493/steam-launches-trade-protection-for-in-game-items-counter-strike-2-skins-protected-by-default/index.html)

### 6. Permisos limitados para apps de terceros (OAuth, Discord, EVE Online, Google)

**Qué pasó.** Las apps de terceros necesitan hacer algunas cosas en nombre de la persona, pero no todas.

**Qué hicieron.** Cada app pide permisos concretos ("scopes"). En EVE Online, el jugador ve qué permisos pide la app y los puede quitar cuando quiera, y la app no puede usar lo que no se le dio. Discord hace lo mismo con permisos de bots. Google, para los permisos más delicados, exige una revisión y una auditoría de seguridad independiente que se repite cada año.

**¿Funcionó?** Es la forma estándar en todo internet.

**Para MineX.** La sesión que llega desde la web de una comunidad es una sesión "de comunidad", con menos permisos que una sesión normal: puede jugar, pero no puede usar la cartera, las recompensas ni la tienda sin confirmar en minex.gg.

Fuentes: [EVE Online SSO](https://developers.eveonline.com/docs/services/sso/) · [EVE Online ESI](https://developers.eveonline.com/docs/services/esi/overview/) · [Discord OAuth2](https://docs.discord.com/developers/topics/oauth2) · [Discord permisos](https://docs.discord.com/developers/topics/permissions) · [Google: verificación de permisos restringidos](https://developers.google.com/identity/protocols/oauth2/production-readiness/restricted-scope-verification) · [Google: evaluación de seguridad anual](https://support.google.com/cloud/answer/13465431)

### 7. World of Warcraft: acciones que solo puede hacer el jugador

**Qué pasó.** Los addons de WoW (programas de terceros dentro del juego) podían automatizar el combate.

**Qué hicieron.** Blizzard marca algunas funciones como "protegidas". Algunas solo funcionan con una pulsación real del jugador (un clic o una tecla). Si un addon intenta llamarlas por su cuenta, el juego lo bloquea.

**¿Funcionó?** Sí, porque Blizzard controla el cliente.

**Para MineX.** MineX **no** controla el cliente que sirve una comunidad, así que no puede saber si un comando lo escribió el jugador. Lo que en WoW hace el cliente, en MineX lo tiene que hacer minex.gg.

Fuentes: [Warcraft Wiki: funciones protegidas](https://warcraft.wiki.gg/wiki/Category:World_of_Warcraft_API/Protected_Functions) · [Warcraft Wiki: ejecución segura](https://warcraft.wiki.gg/wiki/Secure_Execution_and_Tainting)

### 8. Clientes de terceros en juegos: RuneScape y Hypixel

**Qué pasó.** Muchos jugadores usan clientes no oficiales, con cosas útiles y con trampas.

**Qué hicieron.** Jagex (Old School RuneScape) redujo en 2022 la lista de clientes permitidos a tres (RuneLite, OSBuddy y HDOS) y publica qué funciones están prohibidas. Usar otro cliente puede llevar a una suspensión. Hypixel publica qué modificaciones están permitidas, dice que no recomienda ninguna, que no puede revisar cada versión y que usarlas es "bajo tu propio riesgo".

**¿Funcionó?** Funciona para poner reglas. Jagex reconoce que su sistema "está lejos de ser perfecto".

**Para MineX.** Lista de webs conectadas con reglas públicas, y la posibilidad de quitar una web de la lista. Y decir con honestidad lo que MineX no puede garantizar, como hace Hypixel.

Fuentes: [MMOs.com, 2022](https://mmos.com/news/old-school-runescape-third-party-clients) · [MMOBomb](https://www.mmobomb.com/news/jagex-changes-runescape-tos-to-only-allow-some-3rd-party-clients) · [Jagex: funciones no permitidas](https://legal.jagex.com/docs/rules/macro-and-client-features-not-permitted) · [Hypixel: modificaciones permitidas](https://support.hypixel.net/hc/en-us/articles/6472550754962/) · [Lunar Client sobre Hypixel](https://www.lunarclient.com/news/is-lunar-client-an-approved-mod-on-hypixel-network)

### 9. Algo de fiar que cambia de dueño: Polyfill.io y The Great Suspender

**Qué pasó.** En febrero de 2024, una empresa compró el dominio y el GitHub de Polyfill.io, un script usado por más de 100.000 webs. Empezó a servir código malicioso solo a algunos móviles, a ciertas horas, y no a los administradores ni cuando detectaba herramientas de análisis. Antes, en 2021, la extensión The Great Suspender pasó a un dueño nuevo y Google la quitó de la Chrome Web Store por malware.

**Qué hicieron.** Cloudflare y otros cambiaron las direcciones a una copia limpia, y el registrador bloqueó el dominio. Google retiró la extensión.

**¿Funcionó?** Se paró, pero tarde, y el código malicioso se escondía de quien lo revisaba.

**Para MineX.** Aprobar una web una vez no basta: hay que revisarla siempre y poder quitarla al momento. Y la comprobación en vivo se puede engañar, igual que con Polyfill.io.

Fuentes: [Sansec](https://sansec.io/research/polyfill-supply-chain-attack) · [BleepingComputer](https://www.bleepingcomputer.com/news/security/polyfillio-javascript-supply-chain-attack-impacts-over-100K-sites/) · [9to5Google](https://9to5google.com/2021/02/04/the-great-suspender-extension-has-been-removed-from-chrome-web-store-for-containing-malware/) · [The Register](https://www.theregister.com/2021/01/07/great_suspender_malware/)

### 10. Páginas de pago: British Airways y la norma PCI DSS

**Qué pasó.** En 2018, alguien cambió un script en la web de British Airways y robó los datos de tarjeta de unas 400.000 personas. La autoridad de protección de datos del Reino Unido le puso una multa de 20 millones de libras.

**Qué hicieron.** La norma de tarjetas PCI DSS 4.0 exige ahora en las páginas de pago: una lista de todos los scripts, una razón para cada uno, una forma de comprobar que no han cambiado (requisito 6.4.3) y un aviso si cambian, revisado al menos cada semana (requisito 11.6.1).

**¿Funcionó?** Es obligatorio desde 2025 para quien cobra con tarjeta.

**Para MineX.** Cada web conectada tiene una lista de archivos con sus hashes, y MineX la comprueba a menudo con `tools/check_site.py`.

Fuentes: [The Register, 2020](https://www.theregister.com/2020/10/16/british_airways_ico_fine_20m/) · [Security Affairs](https://securityaffairs.com/88083/data-breach/british-airways-fined-183m.html) · [SecurityMetrics: PCI DSS 6.4.3 y 11.6.1](https://www.securitymetrics.com/learn/pci-dss-v4-guidance-document) · [Adyen](https://docs.adyen.com/development-resources/pci-dss-compliance-guide/script-security) · [Report URI](https://blog.report-uri.com/pci-dss-4-0-1-and-requirements-6-4-3-and-11-6-1-what-changed-for-payment-page-scripts/)

### 11. Comprobar que el código es el publicado

**Qué hicieron otros.**
- **WhatsApp Web (Code Verify, 2022):** una extensión del navegador compara el código que recibe la persona con los hashes que guarda Cloudflare. Avisa si no coincide, pero no bloquea.
- **Certificate Transparency (RFC 9162):** los certificados se apuntan en registros públicos, así cualquiera puede ver uno falso.
- **Compilaciones reproducibles:** con el mismo código, cualquiera obtiene exactamente los mismos archivos y puede comprobarlo.
- **Subresource Integrity (W3C):** la página indica el hash de cada script, y el navegador no lo usa si no coincide.

**¿Funcionó?** Sirven para **detectar**, no para impedir. Dependen de que alguien mire.

**Para MineX.** Versión fija del cliente, hashes públicos, comprobación frecuente y una lista pública de webs conectadas para que cualquiera pueda comprobarla.

Fuentes: [Meta: Code Verify](https://engineering.fb.com/2022/03/10/security/code-verify/) · [Code Verify en Firefox](https://addons.mozilla.org/en-US/firefox/addon/code-verify/) · [RFC 9162](https://rfc-editor.org/rfc/rfc9162) · [Reproducible Builds](https://reproducible-builds.org/docs/definition/) · [W3C SRI](https://www.w3.org/TR/sri/)

### 12. Chrome Manifest V3: nada de código cargado de fuera

**Qué hicieron.** Las extensiones de Chrome ya no pueden cargar y ejecutar código de otros servidores. Todo tiene que estar en el paquete que se revisa.

**Para MineX.** La web de la comunidad no carga scripts de otros sitios. Así lo que se revisa es lo que se ejecuta.

Fuente: [Chrome: mejoras de seguridad en Manifest V3](https://developer.chrome.com/docs/extensions/develop/migrate/improve-security)

### 13. El servidor ve tus mensajes: Mastodon, Matrix y el chat de Minecraft

**Qué pasó.** En Mastodon, los mensajes directos no están cifrados de extremo a extremo. La EFF explica que el servidor que eliges, y sus administradores, pueden leerlos. Matrix sí cifra de extremo a extremo para que el servidor no pueda leerlos. Minecraft firma los mensajes de chat desde 2022 para saber si el servidor los cambió.

**La lección.** El cifrado protege del servidor, pero no del programa que usas para escribir, porque ese programa tiene la clave. En MineX, quien aloja el cliente controla ese programa.

**Para MineX.** Decirle al jugador con claridad: quien aloja la web ve lo que escribes en el juego.

Fuentes: [EFF, 2022](https://www.eff.org/deeplinks/2022/11/mastodon-private-and-secure-lets-take-look) · [Fedi.Tips](https://fedi.tips/?p=1169) · [Matrix: cifrado de extremo a extremo](https://matrix.org/docs/matrix-concepts/end-to-end-encryption/) · [Minecraft 1.19.1](https://minecraft.net/article/minecraft-java-edition-1-19-1)

### 14. Un sello de "verificado" no basta: Microsoft, 2022

**Qué pasó.** Atacantes se hicieron pasar por empresas para conseguir el sello de "editor verificado" de Microsoft. Luego usaron apps con ese sello para que la gente les diera permiso a su correo.

**Qué hizo Microsoft.** Desactivó esas apps en todas las empresas a la vez, avisó a los afectados y endureció la revisión.

**Para MineX.** Revisar una web no la hace segura para siempre. Hace falta poder desconectarla al momento para todos.

Fuentes: [Microsoft Security Response Center, 2023](https://msrc.microsoft.com/blog/2023/01/threat-actor-consent-phishing-campaign-abusing-the-verified-publisher-process) · [Microsoft Learn: protegerse del phishing de consentimiento](https://learn.microsoft.com/en-us/entra/identity/enterprise-apps/protect-against-consent-phishing)

### 15. fractureiser: comunidades de Minecraft atacadas (2023)

**Qué pasó.** En junio de 2023 robaron cuentas de autores en CurseForge y BukkitDev y metieron malware en mods populares. Robaba cookies del navegador y credenciales de Microsoft, Discord y Minecraft. Algunas cuentas tenían verificación en dos pasos y aun así fueron atacadas.

**Para MineX.** Una comunidad honesta también puede ser atacada. Por eso la protección no puede depender de que la comunidad sea buena.

Fuentes: [Investigación de fractureiser](https://github.com/fractureiser-investigation/fractureiser/) · [BleepingComputer](https://www.bleepingcomputer.com/news/security/new-fractureiser-malware-used-curseforge-minecraft-mods-to-infect-windows-linux/) · [Bitdefender](https://www.bitdefender.com/blog/labs/infected-minecraft-mods-lead-to-multi-stage-multi-platform-infostealer-malware) · [Kaspersky](https://www.kaspersky.com/blog/curseforge-compromised-fractureiser/48388/)

### 16. X11 y Wayland: separar en vez de vigilar

**Qué pasó.** En X11, el sistema gráfico clásico de Linux, cualquier programa podía leer las teclas de los demás. Hubo un parche en los años 90 con dos niveles (de confianza o no), pero rompía muchas cosas.

**Qué hicieron.** Wayland lo arregla separando los programas desde el diseño.

**Para MineX.** Vigilar la web de la comunidad no basta. Lo de valor tiene que estar en otro sitio, minex.gg, separado por el navegador.

Fuentes: [OSnews, 2025](https://www.osnews.com/story/142962/the-x11-security-extension-from-the-1990s/) · [LWN](https://lwn.net/Articles/1008579/)

## Lo que dice la historia, en cinco frases

1. **Quien controla el programa ve y hace todo** dentro de él (RFC 8252, X11, Bybit, British Airways). No hay truco técnico que lo evite.
2. **Lo que funciona es sacar lo importante a un sitio que el tercero no controla** y confirmar allí viendo qué se hace (PSD2, firma clara, inicio de sesión en el navegador del sistema).
3. **Dar menos permisos y poder quitarlos** reduce el daño (OAuth, EVE Online, Discord, Microsoft desactivando apps).
4. **Retrasar y poder deshacer** frena el robo cuando todo lo demás falla (Steam).
5. **Revisar y comprobar sirve para detectar, no para impedir** (Polyfill.io, Code Verify, PCI DSS). Hay que revisar siempre y poder desconectar al momento.

## La solución para MineX

### Lo que no se puede evitar

Mientras el jugador juega en la web de una comunidad, quien la aloja puede leer lo que escribe y mandar comandos en su nombre. MineX no puede saber si un comando lo escribió el jugador. Ningún caso de la historia lo ha resuelto sin controlar el programa.

### Lo que sí se puede hacer, en orden

| # | Medida | De dónde viene | Estado |
| --- | --- | --- | --- |
| 1 | El jugador inicia sesión en minex.gg. La comunidad solo recibe un billete de un solo uso, ligado a esa web, que caduca en 30 segundos | RFC 8252, Google y Microsoft | El billete existe en el protocolo de puertas, sin activar |
| 2 | La sesión que llega desde la web de una comunidad tiene menos permisos: puede jugar, pero no usar cartera, recompensas ni objetos reclamables | OAuth, EVE Online, rutas cortadas de las puertas | Pendiente |
| 3 | Lo que tiene valor (pagos, intercambios, tienda, retiradas) se confirma en minex.gg, viendo qué objeto, a quién y cuánto. Si cambia algo, hay que confirmar otra vez | PSD2, firma clara | Pendiente |
| 4 | Lo que se mueve desde la web de una comunidad se puede deshacer durante unos días, y el objeto recibido no se puede pasar a otro mientras tanto | Steam Trade Protection | Pendiente |
| 5 | Los objetos de valor no se pueden tirar al suelo ni dejar en cofres desde la web de una comunidad, porque eso no se puede confirmar fuera | Funciones protegidas de WoW, llevado al servidor | Pendiente |
| 6 | Límites de velocidad: si llegan muchos comandos de valor seguidos, o comandos que no parecen de una persona, el servidor los para | Detección de fraude de Steam y de los bancos | Pendiente |
| 7 | Registro en minex.gg: el jugador ve qué hizo su cuenta y desde qué web. Con un botón "No fui yo" se deshace lo que se pueda y se avisa a MineX | Historial de intercambios de Steam | Pendiente |
| 8 | Si una web hace trampas, MineX la desconecta para todos al momento | Microsoft, Google, Jagex | La lista de webs está probada en local |
| 9 | Lista pública de webs conectadas, versión fija del cliente, hashes públicos y comprobación frecuente | PCI DSS, Code Verify, Certificate Transparency | `tools/check_site.py` existe. Lista pública pendiente |
| 10 | La web de la comunidad no carga scripts de otros sitios | Manifest V3, SRI | Regla para comunidades, pendiente |

Las medidas 1 a 7 no dependen de que la comunidad sea honesta. Las 8 a 10 ayudan a detectar y cortar, pero no impiden.

## ¿Debería MineX tener acceso al GitHub o al servidor de cada comunidad?

**Recomendación: no pedir acceso al servidor, y no pedir permiso de escritura en su GitHub.** Pedir solo un repositorio público.

| Pedir… | Qué demuestra | Qué no demuestra | Recomendación |
| --- | --- | --- | --- |
| Repositorio público con la configuración y la versión del cliente | Qué dice la comunidad que sirve | Lo que sirve de verdad la web en cada momento | **Sí** (ya está en la propuesta) |
| Permiso de escritura en su GitHub | Nada más que lo anterior | Lo que sirve la web | No |
| Acceso al servidor | Lo que hay en el servidor el día que miras | Lo que sirve mañana, o a cada jugador | No |

Por qué no al servidor:

1. **No prueba nada duradero.** Polyfill.io enseñaba código limpio a los administradores y malo a otros. Quien controla el servidor puede cambiarlo justo después de la revisión.
2. **Haría de MineX el responsable de esas webs.** La idea es que la web y sus archivos son de la comunidad, no de MineX. Esto conviene que lo confirme un abogado.
3. **Sería un blanco enorme.** Una sola llave de MineX para cientos de servidores: si alguien la roba, entra en todos. fractureiser muestra que las cuentas de quien reparte código son el objetivo.
4. **Nadie lo hace.** Google, Microsoft, Discord, Jagex y Hypixel no entran en los servidores de terceros. Usan permisos limitados, reglas, revisiones que se repiten y desconexión.

Lo que sí recomendamos pedir a cada comunidad: repositorio público, la versión oficial del cliente sin cambios, hashes publicados, permitir comprobaciones frecuentes, no cargar scripts de otros sitios y aceptar que MineX puede desconectarla.

## Qué se deja fuera de este documento

Aquí no hay instrucciones para conseguir ni servir los archivos del juego. Eso no lo publica MineX.

> Esto no es la opinión de un abogado. Antes de abrirlo al público conviene una revisión legal.
