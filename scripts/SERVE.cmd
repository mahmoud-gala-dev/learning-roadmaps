@echo off
REM Serve the site locally (GitHub Pages behaves the same way: plain static files).
setlocal
cd /d "%~dp0.."
where python >nul 2>nul || (echo [X] Python not found. You can still double-click index.html & exit /b 1)
start "" http://localhost:8080/index.html
python -m http.server 8080
endlocal
