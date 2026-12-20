#!/usr/bin/env bash
# Quita el enlace provisional de CHISPAZO de esta VPS sin tocar nada más.
set -uo pipefail
[ "$(id -u)" -eq 0 ] || { echo "Hay que lanzarlo como root"; exit 1; }
systemctl disable --now chispazo >/dev/null 2>&1
rm -f /etc/systemd/system/chispazo.service; systemctl daemon-reload
rm -f /etc/nginx/sites-enabled/chispazo /etc/nginx/sites-available/chispazo
for f in $(grep -rls "snippets-chispazo.conf" /etc/nginx 2>/dev/null); do
  sed -i '/include \/etc\/nginx\/snippets-chispazo.conf;/d' "$f"
done
rm -f /etc/nginx/snippets-chispazo.conf /etc/nginx/chispazo.htpasswd /root/chispazo-acceso.txt
nginx -t >/dev/null 2>&1 && systemctl reload nginx
rm -rf /opt/chispazo
echo "CHISPAZO quitado de la VPS. Lo demás sigue igual."
