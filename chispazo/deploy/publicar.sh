#!/usr/bin/env bash
# Publica CHISPAZO en esta VPS en un ENLACE PROVISIONAL Y PRIVADO:
#   https://<nombre-de-la-vps>/chispazo-xxxxxx/   + usuario y contraseña.
# Se lanza como root desde la Terminal del navegador de hPanel. Se puede repetir:
# actualiza el juego y conserva el mismo enlace y la misma contraseña.
# No toca otros proyectos: si el nombre de la VPS ya sirve algo, solo añade la subcarpeta.
# Para quitarlo: bash /opt/chispazo/deploy/quitar.sh
set -uo pipefail
SRC="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
DEST=/opt/chispazo
LOG=/root/chispazo-publicar.log
DATOS=/root/chispazo-acceso.txt
exec > >(tee -a "$LOG") 2>&1
say() { echo; echo "==> $*"; }
fail() { echo; echo "############ ALTO: $* ############"; echo "Haz una captura de esta pantalla y envíasela a Claude."; exit 1; }
export DEBIAN_FRONTEND=noninteractive
[ "$(id -u)" -eq 0 ] || fail "hay que lanzarlo como root"

HOST="$(hostname -f 2>/dev/null || hostname)"
case "$HOST" in *.*) ;; *) HOST="$(hostname).hstgr.cloud" ;; esac
say "VPS: $HOST"

# --- 1. Enlace secreto y contraseña (se conservan si ya existían) ---
if [ -f "$DATOS" ]; then . "$DATOS"; fi
SLUG="${SLUG:-chispazo-$(openssl rand -hex 3)}"
CLAVE="${CLAVE:-$(openssl rand -base64 12 | tr -dc 'a-zA-Z0-9' | head -c 10)}"
USUARIO="${USUARIO:-jugador}"
printf 'SLUG=%s\nCLAVE=%s\nUSUARIO=%s\n' "$SLUG" "$CLAVE" "$USUARIO" > "$DATOS"; chmod 600 "$DATOS"

# --- 2. Lo que ya hay (no se pisa nada) ---
say "Revisando lo que ya hay en la VPS"
WEB="$(ss -ltnp '( sport = :80 or sport = :443 )' | grep -o 'users:(("[^"]*' | cut -d'"' -f2 | sort -u | tr '\n' ' ')"
echo "   quien usa los puertos web: ${WEB:-nadie}"
for p in $WEB; do [ "$p" = "nginx" ] || fail "los puertos web los usa '$p' (no nginx). Claude debe revisarlo antes"; done
PORT=3080
while ss -ltn "( sport = :$PORT )" | grep -q ":$PORT"; do
  if systemctl is-active --quiet chispazo && systemctl show -p Environment chispazo | grep -q "PORT=$PORT\b"; then break; fi
  PORT=$((PORT+1))
done
echo "   puerto interno del juego: $PORT"

# --- 3. Node (el juego no necesita nada más) ---
if ! command -v node >/dev/null || [ "$(node -p 'process.versions.node.split(".")[0]')" -lt 18 ]; then
  say "Instalando Node.js"
  curl -fsSL https://deb.nodesource.com/setup_22.x | bash - >/dev/null || fail "no se pudo preparar Node.js"
  apt-get install -y -qq nodejs >/dev/null || fail "no se pudo instalar Node.js"
fi
NODE="$(command -v node)"

# --- 4. Usuario que corre el juego (reutiliza el de Yussè para compartir la sesión de IA) ---
if id yusse >/dev/null 2>&1; then APPUSER=yusse
else
  APPUSER=chispazo
  id chispazo >/dev/null 2>&1 || useradd --create-home --home-dir /home/chispazo --shell /bin/bash chispazo
fi
echo "   el juego corre como el usuario: $APPUSER"

# --- 5. Copiar el juego ---
say "Instalando CHISPAZO"
mkdir -p "$DEST/data"
for d in public server deploy package.json README.md; do rm -rf "${DEST:?}/$d"; cp -r "$SRC/$d" "$DEST/"; done
chown -R "$APPUSER:$APPUSER" "$DEST"

cat > /etc/systemd/system/chispazo.service <<EOF
[Unit]
Description=CHISPAZO (juego)
After=network.target

[Service]
User=$APPUSER
WorkingDirectory=$DEST
Environment=PORT=$PORT
Environment=HOST=127.0.0.1
Environment=SIN_HTTPS=1
Environment=IA_LIMITE_DIA=100
Environment=PATH=/usr/local/bin:/usr/bin:/bin
ExecStart=$NODE $DEST/server/server.js
Restart=always
RestartSec=3

[Install]
WantedBy=multi-user.target
EOF
systemctl daemon-reload
systemctl enable chispazo >/dev/null 2>&1
systemctl restart chispazo
sleep 2
curl -sf "http://127.0.0.1:$PORT/api/salud" >/dev/null || fail "el juego no arranca (mira: journalctl -u chispazo -n 50)"

# --- 6. Dirección web con candado y contraseña ---
say "Configurando el enlace privado con candado"
command -v nginx >/dev/null || apt-get install -y -qq nginx >/dev/null || fail "no se pudo instalar nginx"
command -v certbot >/dev/null || apt-get install -y -qq certbot python3-certbot-nginx >/dev/null || fail "no se pudo instalar certbot"
mkdir -p /root/backups
tar -czf "/root/backups/nginx-antes-de-chispazo-$(date +%Y%m%d-%H%M%S).tgz" -C /etc nginx
printf '%s:%s\n' "$USUARIO" "$(openssl passwd -apr1 "$CLAVE")" > /etc/nginx/chispazo.htpasswd
chmod 644 /etc/nginx/chispazo.htpasswd

cat > /etc/nginx/snippets-chispazo.conf <<EOF
location = /$SLUG { return 301 /$SLUG/; }
location /$SLUG/ {
    auth_basic "CHISPAZO";
    auth_basic_user_file /etc/nginx/chispazo.htpasswd;
    proxy_pass http://127.0.0.1:$PORT/;
    proxy_http_version 1.1;
    proxy_set_header Host \$host;
    proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto \$scheme;
    proxy_read_timeout 180s;
}
EOF

OWNER="$(grep -rlsE "server_name[^;]*\b${HOST//./\\.}\b" /etc/nginx/sites-enabled /etc/nginx/conf.d 2>/dev/null | grep -v '/chispazo$' | head -n1)"
NUEVO=0
if [ -z "$OWNER" ]; then
  NUEVO=1
  cat > /etc/nginx/sites-available/chispazo <<EOF
server {
    listen 80;
    server_name $HOST;
    include /etc/nginx/snippets-chispazo.conf;
    location / { return 404; }
}
EOF
  ln -sf /etc/nginx/sites-available/chispazo /etc/nginx/sites-enabled/chispazo
else
  echo "   $HOST ya lo usa $OWNER -> solo añado la subcarpeta /$SLUG/"
  cp "$OWNER" "/root/backups/$(basename "$OWNER").antes-de-chispazo"
  if ! grep -q "snippets-chispazo.conf" "$OWNER"; then
    python3 - "$OWNER" "$HOST" <<'PY'
import re,sys
path,host=sys.argv[1],sys.argv[2]
s=open(path).read(); out=[]
for m in re.finditer(r'server_name[^;]*;',s):
    if re.search(r'(^|\s)'+re.escape(host)+r'(\s|;)',m.group(0)):
        out.append(m.end())
for pos in reversed(out): s=s[:pos]+'\n    include /etc/nginx/snippets-chispazo.conf;'+s[pos:]
open(path,'w').write(s)
PY
  fi
fi
if ! nginx -t >/dev/null 2>&1; then
  say "nginx no acepta el cambio: lo deshago"
  rm -f /etc/nginx/sites-enabled/chispazo
  [ -n "$OWNER" ] && cp "/root/backups/$(basename "$OWNER").antes-de-chispazo" "$OWNER"
  nginx -t && systemctl reload nginx
  fail "configuración de nginx"
fi
systemctl enable --now nginx >/dev/null 2>&1; systemctl reload nginx
if [ "$NUEVO" = 1 ]; then
  certbot --nginx -d "$HOST" --non-interactive --agree-tos --register-unsafely-without-email --redirect || fail "no se pudo poner el candado"
fi
command -v ufw >/dev/null && ufw status | grep -q "Status: active" && { ufw allow 80/tcp >/dev/null; ufw allow 443/tcp >/dev/null; }

# --- 7. Comprobación final ---
URL="https://$HOST/$SLUG/"
CODE="$(curl -s -o /dev/null -w '%{http_code}' -u "$USUARIO:$CLAVE" "$URL")"
SIN="$(curl -s -o /dev/null -w '%{http_code}' "$URL")"
SALUD="$(curl -s -u "$USUARIO:$CLAVE" "${URL}api/salud")"
echo
echo "=============== CHISPAZO PUBLICADO ==============="
echo "  Enlace:      $URL"
echo "  Usuario:     $USUARIO"
echo "  Contraseña:  $CLAVE"
echo "  Comprobación: con contraseña $CODE (200 = funciona) · sin contraseña $SIN (401 = protegido)"
echo "  Estado:      $SALUD"
echo "=================================================="
case "$SALUD" in *'"ia":true'*) echo "  IA conectada con tu cuenta de Claude." ;;
  *) echo "  IA sin conectar (el juego funciona igual)." ;; esac
echo "  Para quitarlo cuando quieras:  bash $DEST/deploy/quitar.sh"
