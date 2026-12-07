@echo off
chcp 65001 >nul
title Falci Baci Sunucu (PC yayini)
cd /d "%~dp0"
where node >nul 2>nul || (
  echo Node.js bulunamadi. https://nodejs.org adresinden LTS surumunu kurup tekrar calistirin.
  pause
  exit /b
)
if not exist node_modules\tiktok-live-connector call npm install
if not exist node_modules\msedge-tts call npm install
if not exist node_modules\three call npm install
rem PC YAYINI: fal ekrani bilgisayarda dikey bir Edge penceresinde acilir (Edge'in "Emel" kadin sesiyle).
start "" cmd /c "timeout /t 3 >nul & start msedge --user-data-dir="%LOCALAPPDATA%\FalciBaciEdge" --no-first-run --autoplay-policy=no-user-gesture-required --app=http://localhost:3001/ --window-size=560,1000"
start "" cmd /c "timeout /t 4 >nul & start http://localhost:3001/panel"
node fal_server.js %*
pause
