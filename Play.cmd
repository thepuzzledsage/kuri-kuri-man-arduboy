@echo off
cd /d "%~dp0" || exit /b 1
call Build.cmd && start "" "Kuri-Kuri-Man.html"
exit /b %errorlevel%
