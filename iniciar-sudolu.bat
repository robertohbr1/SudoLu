@echo off
setlocal
title SudoLu - Sudoku para PC
cd /d "%~dp0"

set "EXE_PATH=%~dp0release\SudoLu.exe"

if not exist "%EXE_PATH%" (
    echo ===================================================
    echo    Compilando o aplicativo desktop SudoLu...
    echo ===================================================
    call npm run build:desktop
    if %ERRORLEVEL% NEQ 0 (
        echo.
        echo [ERRO] Falha ao compilar o aplicativo desktop SudoLu.
        pause
        exit /b %ERRORLEVEL%
    )
)

start "" "%EXE_PATH%"
exit /b 0
