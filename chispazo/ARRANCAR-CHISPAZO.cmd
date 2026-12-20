@echo off
title CHISPAZO
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Falta Node.js. Te abro la pagina para instalarlo: elige la version LTS y vuelve a abrir este archivo.
  start "" https://nodejs.org
  pause
  exit /b
)
start "" http://localhost:4321
node server\server.js
pause
