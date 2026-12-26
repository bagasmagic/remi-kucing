@echo off
cd /d "%~dp0"
node -e "fetch('http://localhost:4173').then(()=>process.exit(0)).catch(()=>process.exit(1))"
if errorlevel 1 (
  start "Server Remi Kucing" /min node server.js
  timeout /t 2 /nobreak >nul
)
start "" "http://localhost:4173"
