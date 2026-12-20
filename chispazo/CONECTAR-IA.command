#!/bin/bash
if ! command -v claude >/dev/null 2>&1; then
  echo "Instalando Claude Code, un momento..."
  npm install -g @anthropic-ai/claude-code || sudo npm install -g @anthropic-ai/claude-code
fi
echo
echo "Se abrirá tu navegador: entra con tu cuenta de Claude y pulsa Authorize."
echo "Si te da un código, pégalo aquí y pulsa Intro."
echo
claude auth login
claude auth status
echo
read -r -p "Listo. Pulsa Intro, cierra esta ventana y vuelve a abrir ARRANCAR-CHISPAZO."
