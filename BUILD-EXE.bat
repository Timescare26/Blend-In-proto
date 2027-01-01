@echo off
cd /d "%~dp0"
where node >nul 2>nul || (echo Install Node.js 22 from https://nodejs.org and run this again. & pause & exit /b 1)
echo Installing packages...
call npm install || goto fail
echo Building BlendIn.exe...
call npm run exe || goto fail
echo Done. BlendIn.exe is in this folder.
pause
exit /b 0
:fail
echo Build failed. See the messages above.
pause
exit /b 1
