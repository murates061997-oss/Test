@echo off
chcp 65001 >nul
cd /d "%~dp0"
if not exist node_modules (
  echo Ilk calistirma: paketler yukleniyor...
  call npm install
)
node server.js %*
pause

