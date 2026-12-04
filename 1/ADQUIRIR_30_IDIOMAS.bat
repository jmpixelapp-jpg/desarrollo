@echo off
setlocal EnableExtensions
title Motor Literario - adquisicion privada de 30 idiomas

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
echo  MOTOR LITERARIO - ADQUISICION PRIVADA
echo ============================================================
echo.
echo Se prepararan los corpus Tatoeba para los 30 idiomas y los
echo cinco corpus UD train-only para segmentacion.
echo La salida privada sera:
echo %MOTOR_LITERARIO_CORPUS_ROOT%
echo.
echo Se requiere Node.js 22.13.0 o superior y conexion a Internet.
echo No se descargan paquetes Common Voice en esta ejecucion.
echo No se suben corpus ni perfiles al repositorio.
echo.

powershell.exe -NoLogo -NoProfile -ExecutionPolicy Bypass -File "%LAUNCHER%" -IncludeUdWordSegmentation -OutputRoot "%MOTOR_LITERARIO_CORPUS_ROOT%"
set "EXIT_CODE=%ERRORLEVEL%"

echo.
if "%EXIT_CODE%"=="0" (
    echo ADQUISICION TERMINADA. Conserve la carpeta privada indicada arriba.
) else (
    echo LA ADQUISICION NO TERMINO CORRECTAMENTE. Codigo: %EXIT_CODE%
    echo Conserve la carpeta de salida para diagnostico; no la suba a Git.
)
echo.
if not "%MOTOR_LITERARIO_NO_PAUSE%"=="1" pause
exit /b %EXIT_CODE%
