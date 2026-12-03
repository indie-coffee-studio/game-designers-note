@echo off
setlocal
cd /d "%~dp0"

where npm >nul 2>nul
if errorlevel 1 (
  echo Node.js and npm are required.
  echo Please install Node.js LTS from https://nodejs.org/
  pause
  exit /b 1
)

echo Installing project dependencies...
call npm install
if errorlevel 1 (
  echo Dependency installation failed.
  pause
  exit /b 1
)

echo Building the Windows installer...
call npm run desktop:build
if errorlevel 1 (
  echo Installer build failed.
  pause
  exit /b 1
)

if exist "release\Game Designers Note Setup 0.0.0.exe" (
  echo Opening the installer...
  start "" "release\Game Designers Note Setup 0.0.0.exe"
) else (
  echo Installer was not found in the release folder.
  pause
)
