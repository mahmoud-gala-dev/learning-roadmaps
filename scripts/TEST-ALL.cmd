@echo off
REM Full gate: build, validate, run code examples, render every written lesson.
setlocal
cd /d "%~dp0.."
call scripts\BUILD.cmd || exit /b 1
call scripts\VALIDATE-CONTENT.cmd || exit /b 1
echo === TEST: code examples ===
node tests\v3-examples.mjs || (echo [X] example output mismatch & exit /b 1)
echo === TEST: scripts + rendered lessons ===
node tests\v3-static.mjs --all || (echo [X] site tests failed & exit /b 1)
node build\v3-preview.mjs
echo [OK] all gates passed (v3-preview rebuilt)
endlocal
