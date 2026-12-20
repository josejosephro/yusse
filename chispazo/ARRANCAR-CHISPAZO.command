#!/bin/bash
cd "$(dirname "$0")"
if ! command -v node >/dev/null 2>&1; then
  echo "Falta Node.js. Te abro la página para instalarlo: elige la versión LTS y vuelve a abrir este archivo."
  open https://nodejs.org; read -r -p "Pulsa Intro para cerrar"; exit 1
fi
(sleep 2; open http://localhost:4321) &
node server/server.js
