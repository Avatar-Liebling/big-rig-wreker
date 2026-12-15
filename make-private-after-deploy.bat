@echo off
REM Make the repository PRIVATE after deployment
powershell -ExecutionPolicy Bypass -File "%~dp0\toggle-repo-visibility.ps1" -Action Private
echo.
echo Repository is now PRIVATE again.
echo.
pause