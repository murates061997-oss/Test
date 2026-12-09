@echo off
chcp 65001 >nul
title DINI MILYONER Sunucu (TikTok LIVE Studio - Link kaynagi)
cd /d "%~dp0"
where node >nul 2>nul || (
  echo Node.js bulunamadi. https://nodejs.org adresinden LTS surumunu kurup tekrar calistirin.
  pause
  exit /b
)
if not exist node_modules\msedge-tts call npm install
echo.
echo ==================================================================
echo  OYUN EKRANI PENCERESI ACILMAZ - oyunu TikTok LIVE Studio gosterir.
echo  TikTok LIVE Studio: Kaynak Ekle ^> Link
echo  Adres : http://localhost:3002/?temiz=1
echo  Boyut : 1080 x 1920  (sahneyi tamamen kaplayacak sekilde)
echo  Oyunu kontrol paneliyle yonet (asagida acilan pencere).
echo ==================================================================
echo.
start "" cmd /c "timeout /t 3 >nul & start msedge --app=http://localhost:3002/panel.html --window-size=460,900"
node server.js %*
pause
