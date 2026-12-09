@echo off
chcp 65001 >nul
title DINI MILYONER Sunucu (tam ekran - ekran yakalama)
cd /d "%~dp0"
where node >nul 2>nul || (
  echo Node.js bulunamadi. https://nodejs.org adresinden LTS surumunu kurup tekrar calistirin.
  pause
  exit /b
)
if not exist node_modules\msedge-tts call npm install
echo.
echo ==================================================================
echo  Oyun TAM EKRAN acilir. Tam ekrandan cikmak icin: F11 ya da Alt+F4
echo  En iyi kalite icin monitoru DIKEY yap:
echo  Masaustu ^> sag tik ^> Ekran ayarlari ^> Ekran yonu: Dikey
echo  TikTok LIVE Studio'da bu monitoru "Ekran yakalama" ile ekle.
echo ==================================================================
echo.
rem sunucu bu pencerede arka planda calisir; pencere kapaninca o da kapanir
start "" /b node server.js %*
timeout /t 3 >nul
rem ayri Edge profili: tam ekran ayari, Edge zaten acik olsa da uygulanir
start "" msedge --user-data-dir="%~dp0edge_oyun" --app=http://localhost:3002/?temiz=1 --start-fullscreen --autoplay-policy=no-user-gesture-required
timeout /t 1 >nul
start "" msedge --app=http://localhost:3002/panel.html --window-size=460,900
echo Kapatmak icin bu pencereyi kapatin.
pause >nul
