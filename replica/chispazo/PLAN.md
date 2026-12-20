# PLAN · «CHISPAZO» — láser tag con la cámara del móvil

> Estado: **APROBADO** (20-12-2026) · con IA · construido en `chispazo/` y probado en local.

## 1. Qué hace y para quién
Un juego de disparos para el móvil en el que **tu entorno real es la arena**: miras a través de la
cámara, apuntas moviendo el teléfono (sin joystick) y disparas con un botón. Sin pistolas ni
chalecos: solo el móvil. Para grupos de amigos, fiestas, campamentos, familias y quien quiera
jugar solo en el salón o en el parque.

## 2. Cómo funciona la referencia (lo que entendí)
Fuentes: ficha de la tienda, una guía de juego y reseñas públicas. Desde este entorno **no se
pueden abrir las tiendas de apps** y la referencia es una app nativa de móvil (no una web), así
que **no hay capturas** y el motor de lectura REA no se puede apuntar a ella. Todo lo que
construyamos es una implementación nueva.
- El móvil hace de «pistola»: cámara + dibujo 3D por encima de la imagen real.
- Se apunta con los sensores de movimiento del teléfono; la mira va fija en el centro.
- Botones en pantalla para disparar y para el equipo especial (granadas, cohetes, cegadora).
- Muchas armas (unas 20) y un «taller» para mejorarlas.
- Modos: **Solo** (contra drones), **Todos contra todos** (hasta 4) y **Equipos** (3 contra 3).
- Funciona sin internet, cerca (hasta ~30 m), con cualquier luz. Gratis y sin anuncios.

**Lo que piden sus usuarios** (reseñas): más contenido para jugar solo, más armas, armas
automáticas y **poder apuntar con mira (zoom)**. Elogian que no presiona para pagar.

## 3. Marca propia
| | |
|---|---|
| **Nombre** | **CHISPAZO** · «La arena eres tú» |
| **Tono** | Callejero, español, con humor: «¡Chispazo!» al acertar, «Te han frito» al caer, «Recargando pilas…» |
| **Paleta** | Azul noche `#0A1620` con rejilla cian `#5CD6F0` (fondo y paneles, cambio pedido el 20-12-2026) · Ámbar eléctrico `#FFB020` (principal) · Magenta `#FF2E88` (enemigos/daño) · Lima ácida `#B6FF3B` (vida/escudo) · Hueso `#F4EFE6` (texto) |
| **Estilo** | Rayos en zigzag, tipografía gruesa redondeada, botones grandes con borde ámbar; nada de azul/cian «ciencia ficción». |
| **Enemigos** | Invasión de ovnis por clases, según la imagen de referencia del usuario (20-12-2026): Sonda (01), Platillo (02), Biomeca (03), Protector con escudo de panal (04), Defensor con anillos (05) y 4 naves nodriza como jefes. Cada clase aparece en una zona de la campaña; «Archivo de ovnis» con sus fichas. Disparo realista por capas (chasquido, cuerpo, golpe grave, mecánica y eco). |

## 4. Mapa de pantallas (recorrido principal ➜)
1. **Arranque** — logo CHISPAZO y lema.
2. **Inicio** ➜ alias, nivel, monedas «voltios», botón **JUGAR**.
3. **Elegir modo** ➜ **Solo** (activo). *Todos contra todos*, *Equipos* y *Presencial en grupo* visibles con sello «Muy pronto».
4. **Campaña solo** ➜ mapa de misiones por zonas (Salón, Garaje, Azotea…), con estrellas. ⭐ *mejora*
5. **Permisos y calibrado** ➜ pide cámara y sensores, explica por qué, y «gira hasta ver la flecha» para centrar.
6. **Partida** ➜ cámara de fondo, drones volando a tu alrededor (360°), mira central, vida + escudo, munición y recarga, radar, botón disparo, **botón mirilla (zoom)** ⭐, granada / cohete / cegadora, oleada y puntos, vibración al recibir.
7. **Pausa** ➜ seguir, recalibrar, salir.
8. **Resultado** ➜ puntos, precisión, bajas, estrellas, voltios ganados, «otra vez».
9. **Arsenal / Taller** ➜ ~20 armas (pistola, ráfaga, **automáticas** ⭐, escopeta, francotirador, lanzacohetes…) que se desbloquean con voltios; mejoras de daño, cargador, recarga y cadencia.
10. **Récords** ➜ mejores partidas y estadísticas.
11. **Ajustes** ➜ sensibilidad, modo zurdo, vibración, sonido, **modo sin cámara** (fondo virtual, para jugar donde no se puede grabar o en ordenador).

## 5. Lo que el original no tiene y CHISPAZO sí
1. **Campaña solo con 24 misiones y jefes** (lo más pedido: «falta juego en solitario»): objetivos variados — aguanta X segundos, protege la batería, élite con escudo, jefe final por zona.
2. **Mirilla con zoom** y **armas automáticas** (pedidas literalmente en reseñas).
3. **Modo zurdo y modo sin cámara**: accesibilidad y jugar en sitios donde no se puede grabar.
4. Es una **web instalable**: se abre con un enlace, sin tienda, y funciona sin conexión una vez cargada.

## 6. Modelo de datos
Todo se guarda en el propio móvil (sin cuentas en esta fase).
- **Perfil**: alias, nivel, experiencia, voltios, armaEquipada, equipoEspecial[], misionesSuperadas{id: estrellas}.
- **Arma**: id, nombre, tipo (semi/ráfaga/auto/escopeta/francotirador/explosiva), daño, cadencia, cargador, recarga, dispersión, zoom, precio.
- **MejoraArma**: armaId, nivelDaño, nivelCargador, nivelRecarga, nivelCadencia.
- **Misión**: id, zona, título, objetivo (eliminar/aguantar/proteger/jefe), oleadas[{tipoDron, cantidad, intervalo}], límiteTiempo, recompensa, umbrales de estrellas.
- **Dron (tipo)**: vida, velocidad, patrón de vuelo, daño, escudo, puntos.
- **Partida**: misiónId, fecha, puntos, disparos, aciertos, bajas, daño recibido, duración, estrellas.
- **Ajustes**: sensibilidad, zurdo, vibración, volumen, sinCámara.
- *Preparado para multijugador (fase 2)*: **Sala** (código, modo, estado), **Jugador** (id, alias, color, equipo, vida, bajas), **Equipo** (color, puntos), **Evento** (impacto: quién, a quién, arma, hora).

## 7. Stack
- **Web instalable (PWA)**: HTML + JavaScript sin dependencias de pago. Dibujo 3D ligero propio sobre la imagen de la cámara; sensores de orientación para apuntar; sonidos generados en el propio navegador (sin archivos de terceros).
- **Servidor pequeño en Node** para servirla en local (y con candado autofirmado para poder abrirla desde tu móvil en la misma wifi: el navegador solo da la cámara con candado).
- **Fase 2 (multijugador)**: el mismo servidor Node con **tiempo real** (salas con código), y reconocimiento de personas en la cámara para saber a quién aciertas (modelo de visión que corre en el propio móvil, gratis). El modelo de datos ya lo deja previsto.

## 8. Qué se construye ahora y cuánto cuesta
- **Ahora (este encargo)**: modo **Solo completo** — todas las pantallas de arriba, 24 misiones, ~20 armas con taller, 3 equipos especiales, 5 tipos de dron + jefes, récords, ajustes, marca aplicada, pruebas en local y «publicado» en local (un comando y lo abres en el móvil). **Esfuerzo: un finde. Coste: 0 €.**
- **Fase 2**: Todos contra todos, Equipos y Presencial (salas, detección de personas, tiempo real): **unas 2-3 semanas**. Coste 0 € en local; si luego lo quieres en internet, sirve tu VPS actual.

## 9. Funciones de IA (opcional)
Con tu cuenta de Claude, sin coste extra:
1. **Misión del día** generada (objetivo, oleadas y una historia corta con el tono CHISPAZO).
2. **Entrenador** tras cada partida: «fallas mucho a la izquierda; prueba la escopeta en la zona Garaje».
3. **Locutor**: frases de narración propias durante la partida.
Ojo: en local la IA necesita Claude instalado en tu ordenador; sin ella el juego funciona igual.
