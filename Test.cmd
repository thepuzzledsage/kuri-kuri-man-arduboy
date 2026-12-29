@echo off
cd /d "%~dp0" || exit /b 1
call Build.cmd && node verify.js && node checkplayer.js
exit /b %errorlevel%
