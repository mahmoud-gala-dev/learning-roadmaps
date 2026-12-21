@echo off
REM Show the current rewrite progress (reads reports\06-CONTENT-REWRITE-PROGRESS.json).
setlocal
cd /d "%~dp0.."
node build\v3-progress.mjs || (echo [X] could not compute progress & exit /b 1)
echo.
echo Full detail: reports\06-CONTENT-REWRITE-PROGRESS.json
echo Traceability: reports\05-TOPIC-TRACEABILITY-MATRIX.md
endlocal
