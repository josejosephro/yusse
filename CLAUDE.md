# Yussè Clip — runbook

## Estado (24-11-2026)
- Plan aprobado (`replica/PLAN.md`). Marca: **Yussè Clip** (repo: **Yusse**). IA: **sí** (Claude con la cuenta del usuario).
- App construida y probada en local, en `app/`.
- **Pendiente: publicar en la VPS.** La sesión en la nube no puede abrir SSH, así que hay que hacerlo desde la app de Claude en el ordenador del usuario.

## VPS (Hostinger)
- IP: 89.116.147.67 · usuario root.
- El nombre de host `srvXXXXXXX.hstgr.cloud` se saca con `hostname -f` una vez dentro.
- La clave de esta sesión en la nube se pierde. Hay que generar una nueva en el ordenador del usuario y que la pegue en hPanel › VPS › Clave SSH.

## Publicar desde la consola de hPanel (sin SSH)
Con el repo en público, pegar como root en hPanel › VPS › Terminal del navegador:
`apt-get update -qq && apt-get install -y -qq git && (git -C /root/yusse-src pull -q 2>/dev/null || git clone -q --depth 1 https://github.com/josejosephro/yusse /root/yusse-src) && bash /root/yusse-src/app/deploy/publicar.sh`
`publicar.sh` revisa lo que ya hay, instala la app, configura nginx (raíz o /yusse/), pone el candado y prepara la IA. Registro: /root/yusse-publicar.log.

## Publicar (desde el ordenador del usuario)
1. Comprobar qué hay ya en la VPS sin tocar nada: `hostname -f; ss -ltnp; ls /etc/nginx/sites-enabled; grep -rl connection_upgrade /etc/nginx`. Elegir un puerto libre (3070 por defecto).
2. Subir el código: `scp -r app root@IP:/tmp/yusse-src` (sin `node_modules` ni `data`).
3. Instalar: `ssh root@IP "bash /tmp/yusse-src/deploy/instalar-en-vps.sh 3070"`.
4. Configurar nginx con `deploy/nginx-yusse.conf`:
   - Sustituir HOST.
   - Si ese host ya sirve otro proyecto, usar la variante subcarpeta `/yusse/`.
   - Si ya existe el `map` de `connection_upgrade`, no repetirlo.
   - Ejecutar `nginx -t` y recargar nginx.
5. Candado: `certbot --nginx -d HOST --non-interactive --agree-tos --register-unsafely-without-email --redirect`.
6. IA: `instalar-ia.sh yusse` (script de la skill). Después el usuario ejecuta `conectar-ia` e inicia sesión. Comprobar `sudo -u yusse claude auth status`.
7. Verificar: `curl -I https://HOST/` debe dar 200, `/api/health` debe responder `"ai":true`, y una subida real debe completarse (transcripción local).

---

# CHISPAZO — runbook (juego de láser tag con la cámara del móvil)

## Estado (20-12-2026)
- Plan aprobado (`replica/chispazo/PLAN.md`), **con IA**. Hecho: modo **Solo** completo en `chispazo/`. Probado en local.
- Publicación: local, y además **enlace provisional y privado** en la VPS (subcarpeta secreta + usuario y contraseña) con `chispazo/deploy/publicar.sh` desde la Terminal del navegador de hPanel (comando en `chispazo/README.md`). Acceso guardado en `/root/chispazo-acceso.txt`. Quitar: `bash /opt/chispazo/deploy/quitar.sh`.
- **Publicado (provisional y privado)** en el hosting web del usuario (plan sin VPS): https://authentic-lightgreen-hamster-15.hostingersite.com/ con usuario `jugador` y contraseña (la tiene el usuario; no está en el repo). Estático: `public/` + `.htaccess` con contraseña (`AuthUserFile /home/u794767797/domains/<dominio>/public_html/.htpasswd`) y `noindex`. La IA no funciona ahí (hosting sin Claude): el juego usa sus respaldos. Se redespliega subiendo el zip y `hosting_websites_deploy-static-site-archive` (ver `chispazo/.hostinger/site.json`). Antes de cada redespliegue: `python3 chispazo/deploy/subir-version.py` (cambia `?v=N` en los enlaces y la versión del service worker; si no, los móviles siguen con la versión vieja). `.htaccess` de partida en `chispazo/.hostinger/htaccess.plantilla` (pone `no-cache` a html/js/css). En hPanel el usuario no encontró ningún VPS en su cuenta (20-12-2026); no se ha comprobado de dónde sale la IP de arriba.
- Fase 2 pendiente: Todos contra todos, Equipos y Presencial (salas en tiempo real en el mismo servidor Node, y detección de personas en la cámara).

## Cómo se arranca
- Doble clic en `chispazo/ARRANCAR-CHISPAZO.cmd` / `.command`, o `npm start`: http://localhost:4321 y https://IP:4443 (certificado propio en `chispazo/data/`, para el móvil en la misma wifi).
- IA: `CONECTAR-IA` (instala Claude Code y hace `claude auth login`). Sin IA el juego usa misiones, consejos y frases propios.
- Pruebas: `npm test` y `node tests/e2e.js` con el servidor encendido (un bot juega 4 misiones).
- Control de marca: `sweep.py chispazo --config replica/chispazo/marca.json`. Parecido: `parity.py replica/chispazo/funciones.csv` (84%; lo que falta son los modos de la fase 2).
