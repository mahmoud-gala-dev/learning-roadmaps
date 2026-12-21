@echo off
REM Learning Roadmaps V3 - environment check. No npm packages are needed.
setlocal
cd /d "%~dp0.."
echo === Learning Roadmaps V3 : SETUP ===
where node >nul 2>nul || (echo [X] Node.js is not installed. Install Node 18+ from https://nodejs.org then run this again. & exit /b 1)
for /f "delims=" %%v in ('node -v') do echo [OK] Node %%v
where google-chrome >nul 2>nul && echo [OK] Chrome found (render tests will run) || echo [!] Chrome not found - render tests will be skipped
echo.
echo Next: scripts\BUILD.cmd   (merge content\v3 into index.html)
echo       scripts\VALIDATE.cmd (content validation + progress)
echo       scripts\TEST.cmd     (validate + examples + render tests)
echo       scripts\SERVE.cmd    (open the site locally)
endlocal
