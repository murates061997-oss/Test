@echo off
chcp 65001 >nul
title Bilgi Milyoneri Sunucu
cd /d "%~dp0"
where node >nul 2>nul || (
  echo Node.js bulunamadi. https://nodejs.org adresinden LTS surumunu kurup tekrar calistirin.
  pause
  exit /b
)
if not exist node_modules\msedge-tts call npm install
start "" cmd /c "timeout /t 3 >nul & start msedge --app=http://localhost:3002/ --window-size=560,1000 --autoplay-policy=no-user-gesture-required"
node server.js %*
pause
