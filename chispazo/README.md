# ⚡ CHISPAZO · La arena eres tú

Láser tag con la cámara del móvil. Apuntas moviendo el teléfono, disparas con el botón y derribas
una **invasión de ovnis**: sonda, platillo, biomeca, protector y defensor, que van apareciendo según
avanzas, más 4 naves nodriza. Modo **Solo** completo: campaña de 24 misiones, archivo de ovnis, 21 armas con taller, granada, cohete y cegadora, mirilla con zoom, récords,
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

## Enlace provisional y privado en tu VPS de Hostinger
En hPanel › VPS › **Terminal del navegador**, pega esta línea y pulsa Intro:
```
apt-get update -qq && apt-get install -y -qq git && rm -rf /root/chispazo-src && git clone -q --depth 1 -b claude/dreamy-edison-m7rwww https://github.com/josejosephro/yusse /root/chispazo-src && bash /root/chispazo-src/chispazo/deploy/publicar.sh
```
Al terminar muestra el enlace (`https://srvXXXX.hstgr.cloud/chispazo-xxxxxx/`), el usuario y la contraseña
(también guardados en `/root/chispazo-acceso.txt`). Repetirla actualiza el juego sin cambiar el enlace.
Quitarlo: `bash /opt/chispazo/deploy/quitar.sh`.
