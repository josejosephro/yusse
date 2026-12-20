# ⚡ CHISPAZO · La arena eres tú

Láser tag con la cámara del móvil. Apuntas moviendo el teléfono, disparas con el botón y fríes
a los **Mosquitrones**, drones-insecto de chatarra. Modo **Solo** completo: campaña de 24 misiones
con 4 jefes, 21 armas con taller, granada, cohete y cegadora, mirilla con zoom, récords,
modo zurdo, modo sin cámara y misión del día, entrenador y locutor con IA.

## Jugar en tu ordenador
1. Instala Node.js (versión LTS) si no lo tienes: https://nodejs.org
2. Doble clic en **ARRANCAR-CHISPAZO** (`.cmd` en Windows, `.command` en Mac).
   Se abre el juego en `http://localhost:4321`. Sin sensores se juega con ratón y teclado:
   flechas o WASD para girar, espacio para disparar, R para recargar, Z mirilla, 1-2-3 equipo.

## Jugar con el móvil (misma wifi)
La ventana de ARRANCAR-CHISPAZO muestra una dirección `https://192.168.x.x:4443`. Ábrela en el móvil.
El aviso del certificado es normal (el candado lo ha creado tu ordenador): «Avanzado» › «Continuar».
Acepta cámara y movimiento. Desde el menú del navegador, «Añadir a pantalla de inicio».

## IA con tu cuenta de Claude (opcional)
Doble clic en **CONECTAR-IA**, entra con tu cuenta de Claude y vuelve a abrir ARRANCAR-CHISPAZO.
Sin IA el juego funciona igual: usa sus propias misiones, consejos y frases.
Tope diario de peticiones: variable `IA_LIMITE_DIA` (150 por defecto).

## Para desarrolladores
- `npm start` · `npm test` · prueba de punta a punta: `node tests/e2e.js` (con el servidor encendido).
- Sin dependencias. `public/` es el juego (web instalable), `server/` el servidor local y la IA.
- Fase 2 (multijugador): ver `../replica/chispazo/PLAN.md`.
