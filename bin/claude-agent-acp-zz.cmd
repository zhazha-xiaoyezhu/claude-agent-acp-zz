@echo off
setlocal

set "ROOT=%~dp0.."
set CLAUDE_CODE_EXECUTABLE=

node "%ROOT%\dist\index.js" %*

exit /b %ERRORLEVEL%
