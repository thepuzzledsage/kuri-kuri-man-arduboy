@echo off
cd /d "%~dp0" || exit /b 1
node build.js && node player.js
exit /b %errorlevel%
