@echo off
REM Deploy = push the feature branch, then merge to main yourself after review.
REM This script never pushes by itself.
setlocal
cd /d "%~dp0.."
call scripts\TEST-ALL.cmd || (echo [X] tests failed - refusing to prepare a deploy & exit /b 1)
echo.
echo Branch: 
git rev-parse --abbrev-ref HEAD
echo Commits not on main:
git log --oneline main..HEAD
echo.
echo To publish after review:
echo   git push -u origin feature/learning-roadmaps-v3-content-rewrite
echo   (then open a pull request; main is what GitHub Pages serves)
endlocal
