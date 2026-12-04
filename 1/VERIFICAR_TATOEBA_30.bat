@echo off
setlocal EnableExtensions
title Motor Literario - verificar Tatoeba privado 30 idiomas

if not defined MOTOR_LITERARIO_CORPUS_ROOT set "MOTOR_LITERARIO_CORPUS_ROOT=%USERPROFILE%\MotorLiterario-Corpus"

if not exist "%~dp0package.json" (
    echo ERROR: no se encuentra package.json dentro de la carpeta 1.
    echo Abra este iniciador desde una copia completa del repositorio.
    if not "%MOTOR_LITERARIO_NO_PAUSE%"=="1" pause
    exit /b 2
)

where node.exe >nul 2>nul
if errorlevel 1 (
    echo ERROR: Node.js no esta instalado o no esta disponible en PATH.
    if not "%MOTOR_LITERARIO_NO_PAUSE%"=="1" pause
    exit /b 3
)
where npm.cmd >nul 2>nul
if errorlevel 1 (
    echo ERROR: npm no esta instalado o no esta disponible en PATH.
    if not "%MOTOR_LITERARIO_NO_PAUSE%"=="1" pause
    exit /b 4
)

echo.
echo ============================================================
echo  MOTOR LITERARIO - VERIFICACION PRIVADA TATOEBA 30/30
echo ============================================================
echo.
echo Carpeta privada:
echo %MOTOR_LITERARIO_CORPUS_ROOT%
echo.
echo El preflight Tatoeba es de solo lectura: verifica 30/30, resumen,
echo auditoria, conteos y SHA-256.
echo npm puede instalar dependencias; el corpus no se descarga ni modifica.
echo No entrena ni sobrescribe perfiles.
echo.

call npm install --prefix "%~dp0." --no-audit --no-fund
if errorlevel 1 (
    echo ERROR: no se pudieron comprobar/instalar las dependencias.
    if not "%MOTOR_LITERARIO_NO_PAUSE%"=="1" pause
    exit /b 5
)

call npm run prepare:external-training-data --prefix "%~dp0." -- --reuse-existing-tatoeba --preflight-reuse-only --output-root="%MOTOR_LITERARIO_CORPUS_ROOT%"
set "EXIT_CODE=%ERRORLEVEL%"

echo.
if "%EXIT_CODE%"=="0" (
    echo VERIFICACION COMPLETADA: Tatoeba local supero el preflight.
    echo Revise el resultado JSON anterior; debe indicar reuse-preflight-passed.
) else (
    echo VERIFICACION BLOQUEADA. Codigo: %EXIT_CODE%
    echo Puede faltar el corpus, estar incompleto o no coincidir algun SHA-256.
    echo No borre ni sobrescriba los datos; revise primero el mensaje anterior.
)
echo.
if not "%MOTOR_LITERARIO_NO_PAUSE%"=="1" pause
exit /b %EXIT_CODE%
