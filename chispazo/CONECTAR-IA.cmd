@echo off
title CHISPAZO - Conectar IA
where claude >nul 2>nul
if errorlevel 1 (
  echo Instalando Claude Code, un momento...
  call npm install -g @anthropic-ai/claude-code
)
echo.
echo Se abrira tu navegador: entra con tu cuenta de Claude y pulsa Authorize.
echo Si te da un codigo, pegalo aqui y pulsa Intro.
echo.
call claude auth login
call claude auth status
echo.
echo Listo. Cierra esta ventana y vuelve a abrir ARRANCAR-CHISPAZO.
pause
