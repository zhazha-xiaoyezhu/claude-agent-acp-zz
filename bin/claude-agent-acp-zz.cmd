@echo off
setlocal

set "ROOT=%~dp0.."
set CLAUDE_CODE_EXECUTABLE=
set "NODE_EXE="

if exist "%ProgramFiles%\nodejs\node.exe" (
  "%ProgramFiles%\nodejs\node.exe" --version >nul 2>nul && set "NODE_EXE=%ProgramFiles%\nodejs\node.exe"
)

if not defined NODE_EXE (
  for /f "delims=" %%N in ('where node 2^>nul') do (
    if not defined NODE_EXE (
      "%%N" --version >nul 2>nul && set "NODE_EXE=%%N"
    )
  )
)

"%NODE_EXE%" "%ROOT%\dist\index.js" %*

exit /b %ERRORLEVEL%
