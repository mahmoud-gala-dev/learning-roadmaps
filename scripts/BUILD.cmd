@echo off
REM Merge content\v3\**\*.json into index.html (idempotent).
setlocal
cd /d "%~dp0.."
echo === BUILD: merging V3 content ===
node build\v3-merge.mjs || (echo [X] merge failed & exit /b 1)
echo [OK] index.html rebuilt
endlocal
