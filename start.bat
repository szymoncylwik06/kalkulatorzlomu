@echo off
setlocal
title Kalkulator kosztow zlomu - dev server

cd /d "%~dp0app"

echo ============================================
echo   Kalkulator kosztow zlomu - lokalny serwer deweloperski
echo ============================================
echo.
echo Otwieram przegladarke za 3 sekundy...
echo Aby zakonczyc serwer: zamknij to okno lub Ctrl+C
echo.

start "" cmd /c "timeout /t 3 /nobreak >nul && start http://localhost:5173/"

call npm run dev

echo.
echo Serwer zatrzymany. Nacisnij dowolny klawisz...
pause >nul
