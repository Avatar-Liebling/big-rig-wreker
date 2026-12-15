@echo off
REM Make the repository PUBLIC for deployment
powershell -ExecutionPolicy Bypass -File "%~dp0\toggle-repo-visibility.ps1" -Action Public
echo.
echo Repository is now PUBLIC. Proceed with deployment...
echo.
pause