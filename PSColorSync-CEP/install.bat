@echo off
setlocal
set "SRC=%~dp0"
set "DST=%APPDATA%\Adobe\CEP\extensions\PSColorSync-CEP"

echo Installing "Current Color Sync" CEP extension...
echo   from: %SRC%
echo   to:   %DST%
echo.

if not exist "%APPDATA%\Adobe\CEP\extensions" mkdir "%APPDATA%\Adobe\CEP\extensions"
xcopy "%SRC%*.*" "%DST%\" /E /I /Y /Q
echo Files copied.
echo.

echo Enabling CEP debug mode (allow unsigned extensions)...
reg add "HKCU\Software\Adobe\CSXS.8" /v PlayerDebugMode /t REG_SZ /d 1 /f >nul
reg add "HKCU\Software\Adobe\CSXS.9" /v PlayerDebugMode /t REG_SZ /d 1 /f >nul
reg add "HKCU\Software\Adobe\CSXS.10" /v PlayerDebugMode /t REG_SZ /d 1 /f >nul
reg add "HKCU\Software\Adobe\CSXS.11" /v PlayerDebugMode /t REG_SZ /d 1 /f >nul
reg add "HKCU\Software\Adobe\CSXS.12" /v PlayerDebugMode /t REG_SZ /d 1 /f >nul
reg add "HKCU\Software\Adobe\CSXS.13" /v PlayerDebugMode /t REG_SZ /d 1 /f >nul
echo Registry set.
echo.

echo DONE. Please fully quit and restart Photoshop, then open:
echo   Window - Extensions (Legacy) - Current Color Sync
echo.
echo If it still does not appear, in Photoshop go to:
echo   Edit - Preferences - Plugins, and enable "Allow Legacy Extensions".
echo.
pause
