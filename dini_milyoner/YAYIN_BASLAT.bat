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
if not exist cloudflared.exe (
  echo cloudflared indiriliyor - ilk seferde bir kez, yaklasik 60 MB...
  curl -L --fail -o cloudflared.exe https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-windows-amd64.exe
  if not exist cloudflared.exe powershell -NoProfile -Command "[Net.ServicePointManager]::SecurityProtocol='Tls12'; Invoke-WebRequest -UseBasicParsing -Uri 'https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-windows-amd64.exe' -OutFile 'cloudflared.exe'"
  if not exist cloudflared.exe (
    del cloudflared.exe >nul 2>nul
    echo cloudflared indirilemedi. Internet baglantisini kontrol edip tekrar deneyin.
    pause
    exit /b
  )
)
echo.
echo ==================================================================
echo  OYUN PENCERESI ACILMAZ - oyunu TikTok LIVE Studio gosterir.
echo  Birkac saniye icinde asagida "Link adresi" yazacak (https://...trycloudflare.com).
echo  TikTok LIVE Studio: Kaynak Ekle ^> Link ^> o adresi yapistir, 1080 x 1920.
echo  Adres kontrol panelinin en ustunde de gorunur, oradan kopyalayabilirsin.
echo  Adres her acilista degisir.
echo ==================================================================
echo.
set TUNEL=1
start "" cmd /c "timeout /t 3 >nul & start msedge --app=http://localhost:3002/panel.html --window-size=460,900"
node server.js %*
pause
