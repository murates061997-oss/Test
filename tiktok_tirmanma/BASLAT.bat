@echo off
chcp 65001 >nul
cd /d "%~dp0"
if not exist node_modules (
  echo Ilk calistirma: paketler yukleniyor...
  call npm install
)
rem 3 sn sonra oyunu dikey, adres cubugu olmayan ayri bir pencerede ac (Edge her Windows'ta var)
start "" cmd /c "timeout /t 3 >nul & start msedge --app=http://localhost:3000/ --window-size=560,1000"
node server.js %*
pause
