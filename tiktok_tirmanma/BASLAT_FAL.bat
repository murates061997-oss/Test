@echo off
chcp 65001 >nul
title Falci Baci Sunucu
cd /d "%~dp0"
where node >nul 2>nul || (
  echo Node.js bulunamadi. https://nodejs.org adresinden LTS surumunu kurup tekrar calistirin.
  pause
  exit /b
)
if not exist node_modules\tiktok-live-connector call npm install
if not exist node_modules\msedge-tts call npm install
if not exist node_modules\three call npm install
rem TELEFON YAYINI: bilgisayarda fal ekrani ACILMAZ (yoksa ses bilgisayardan cikar).
rem Bilgisayarda sadece kontrol paneli acilir. Fal ekranini telefonda acin.
rem Yayini bilgisayardan yapacaksaniz BASLAT_FAL_PC.bat kullanin.
start "" cmd /c "timeout /t 3 >nul & start http://localhost:3001/panel"
node fal_server.js %*
pause
