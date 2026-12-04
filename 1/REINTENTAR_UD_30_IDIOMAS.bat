@echo off
setlocal EnableExtensions
title Motor Literario - reintento privado de segmentacion UD

if not defined MOTOR_LITERARIO_CORPUS_ROOT set "MOTOR_LITERARIO_CORPUS_ROOT=%USERPROFILE%\MotorLiterario-Corpus"
set "LAUNCHER=%~dp0scripts\prepare-private-training-data.ps1"

if not exist "%LAUNCHER%" (
    echo ERROR: no se encuentra scripts\prepare-private-training-data.ps1.
    echo Abra este iniciador desde la carpeta 1 de una copia completa del repositorio.
    if not "%MOTOR_LITERARIO_NO_PAUSE%"=="1" pause
    exit /b 2
)

echo.
echo ============================================================
echo  MOTOR LITERARIO - REINTENTO UD SIN REDESCARGAR TATOEBA
echo ============================================================
echo.
echo Se reutilizara el corpus Tatoeba existente de:
echo %MOTOR_LITERARIO_CORPUS_ROOT%
echo.
echo Antes de continuar se verificaran los 30 idiomas, manifiestos,
echo conteos y SHA-256. Si falta algo o hay cambios, se detendra.
echo Solo despues de esa validacion se intentara UD train-only.
echo No se descargara Tatoeba de nuevo.
echo El preflight debe aprobar los 30 idiomas y todos los SHA-256.
echo.

powershell.exe -NoLogo -NoProfile -ExecutionPolicy Bypass -File "%LAUNCHER%" -ReuseExistingTatoeba -IncludeUdWordSegmentation -OutputRoot "%MOTOR_LITERARIO_CORPUS_ROOT%"
set "EXIT_CODE=%ERRORLEVEL%"

echo.
if "%EXIT_CODE%"=="0" (
    echo REINTENTO UD TERMINADO. Tatoeba fue reutilizado tras superar la auditoria.
) else (
    echo REINTENTO NO TERMINADO. Codigo: %EXIT_CODE%
    echo Conserve la carpeta privada y revise el error. No borre el corpus existente.
)
echo.
if not "%MOTOR_LITERARIO_NO_PAUSE%"=="1" pause
exit /b %EXIT_CODE%
