@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>&1 || goto install
node -e "if(Number(process.versions.node.split('.')[0])<24)process.exit(1)" || goto install
node setup.mjs
if errorlevel 1 goto failed
pause
exit /b
:install
echo Install Node.js 24 LTS including npm from https://nodejs.org and reopen this file.
pause
exit /b 1
:failed
echo Please keep this window open to read the error. To retry, run Repair-Hotel.bat.
pause
exit /b 1
