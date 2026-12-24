@echo off
rem Starts Tobi. Windows refuses screen capture to apps that run as
rem administrator, so an administrator start is handed to Explorer once.
set "again=%TEMP%\tobi-start.again"
net session >nul 2>&1
if errorlevel 1 goto normal
if exist "%again%" (
  del "%again%"
  echo Tobi is still starting as administrator, so it will not see the screen.
  echo Open this file from File Explorer instead of an administrator window.
  pause
  exit /b 1
)
echo.>"%again%"
explorer.exe "%~f0"
exit /b
:normal
if exist "%again%" del "%again%"
cd /d "%~dp0"
set ELECTRON_RUN_AS_NODE=
if not exist "node_modules\electron\dist\electron.exe" (
  echo Tobi is not set up yet. Run "npm ci" in this folder first.
  pause
  exit /b 1
)
node scripts\windows-helper.js >nul
if errorlevel 1 (
  echo Tobi could not build its screen helper. Check that Node.js is installed.
  pause
  exit /b 1
)
start "" "node_modules\electron\dist\electron.exe" .
