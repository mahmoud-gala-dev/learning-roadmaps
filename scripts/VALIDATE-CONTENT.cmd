@echo off
REM Automated content validation (spec 14) + progress file (spec 18).
setlocal
cd /d "%~dp0.."
echo === VALIDATE: content rules ===
node build\v3-validate.mjs || (echo [X] validation errors - see reports\content-validation.md & exit /b 1)
echo [OK] reports\content-validation.md and reports\CONTENT-REWRITE-PROGRESS.json updated
endlocal
