@echo off
setlocal EnableExtensions
title Motor Literario - corpus externo autorizado para 30 idiomas

set "AREA_DIR=%~dp0"
if not defined MOTOR_LITERARIO_CORPUS_ROOT set "MOTOR_LITERARIO_CORPUS_ROOT=%USERPROFILE%\MotorLiterario-Corpus"
set "OUTPUT_ROOT=%MOTOR_LITERARIO_CORPUS_ROOT%"
set "MAX_PER_LANGUAGE=1000"
if not defined MOTOR_LITERARIO_COMMON_VOICE_LANGUAGES set "MOTOR_LITERARIO_COMMON_VOICE_LANGUAGES=ko,ur,tr,fa,id,vi,el,ro,th,ta"

where node >nul 2>nul
if errorlevel 1 (
  echo ERROR: Node.js no esta instalado o no esta disponible en PATH.
  exit /b 2
)
where npm >nul 2>nul
if errorlevel 1 (
  echo ERROR: npm no esta instalado o no esta disponible en PATH.
  exit /b 2
)

for /f "delims=" %%V in ('node -p "process.versions.node"') do set "NODE_VERSION=%%V"
node -e "const v=process.versions.node.split('.').map(Number); if(v[0]<22||(v[0]===22&&v[1]<13)) process.exit(1)"
if errorlevel 1 (
  echo ERROR: se requiere Node.js 22.13.0 o superior. Detectado: %NODE_VERSION%
  exit /b 2
)

echo.
echo ============================================================
echo  ENTRENAMIENTO LINGUISTICO EXTERNO AUTORIZADO - 30 IDIOMAS
echo ============================================================
echo.
echo Permiso permanente: PROJECT_PERMISSIONS.md
echo Tatoeba: CC0 1.0 + CC BY 2.0 FR con atribucion preservada.
echo Common Voice: Scripted Speech 27.0, CC0-1.0 por paquete verificado.
echo No incluye codigo de terceros, audio, speaker IDs ni datos demograficos.
echo Los datos y perfiles quedan privados fuera de Git:
echo %OUTPUT_ROOT%
echo Para reutilizar Tatoeba ya auditado: set MOTOR_LITERARIO_REUSE_TATOEBA=1
echo.

call npm install --prefix "%AREA_DIR%" --no-audit --no-fund
if errorlevel 1 (
  echo ERROR: no se pudieron instalar las dependencias.
  exit /b 3
)

call npm test --prefix "%AREA_DIR%"
if errorlevel 1 (
  echo ERROR: fallaron las comprobaciones tecnicas. No se inicia adquisicion ni entrenamiento.
  exit /b 4
)

if /I "%MOTOR_LITERARIO_DOWNLOAD_COMMON_VOICE%"=="1" (
  echo Descarga/importacion Common Voice 27.0 CC0 via API o reutilizacion local: %MOTOR_LITERARIO_COMMON_VOICE_LANGUAGES%
  echo MDC_API_KEY se necesita solo para descargar paquetes que aun no existan.
  echo Cree la clave en Mozilla Data Collective ^> Profile ^> API; nunca la guarde en el repositorio.
  if not defined MOTOR_LITERARIO_MAX_COMMON_VOICE_GIB set "MOTOR_LITERARIO_MAX_COMMON_VOICE_GIB=20"
  node "%AREA_DIR%scripts\download-and-import-common-voice.mjs" --output-root="%OUTPUT_ROOT%" --languages=%MOTOR_LITERARIO_COMMON_VOICE_LANGUAGES% --max-archive-gib=%MOTOR_LITERARIO_MAX_COMMON_VOICE_GIB% --max-records=50000 --reuse-existing
  if errorlevel 1 (
    echo ERROR: la descarga/importacion Common Voice no se completo.
    echo Revise perfil, terminos, permiso de descarga, espacio en disco e informe privado.
    exit /b 5
  )
) else if /I "%MOTOR_LITERARIO_DOWNLOAD_COMMON_VOICE%"=="1" (
  if not defined MDC_API_KEY (
    echo ERROR: falta MDC_API_KEY. Cree su clave en Mozilla Data Collective ^> Profile ^> API.
    echo No guarde la clave en archivos del repositorio.
    exit /b 5
  )
  echo Descargando e importando Common Voice 27.0 CC0 via API: %MOTOR_LITERARIO_COMMON_VOICE_LANGUAGES%
  if not defined MOTOR_LITERARIO_MAX_COMMON_VOICE_GIB set "MOTOR_LITERARIO_MAX_COMMON_VOICE_GIB=20"
  node "%AREA_DIR%scripts\download-and-import-common-voice.mjs" --output-root="%OUTPUT_ROOT%" --languages=%MOTOR_LITERARIO_COMMON_VOICE_LANGUAGES% --max-archive-gib=%MOTOR_LITERARIO_MAX_COMMON_VOICE_GIB% --max-records=50000
  if errorlevel 1 (
    echo ERROR: la descarga/importacion Common Voice no se completo.
    echo Revise perfil, terminos, permiso de descarga, espacio en disco e informe privado.
    exit /b 5
  )
) else if defined MOTOR_LITERARIO_COMMON_VOICE_ARCHIVE_DIR (
  if exist "%MOTOR_LITERARIO_COMMON_VOICE_ARCHIVE_DIR%" (
    echo Importando paquetes Common Voice locales: %MOTOR_LITERARIO_COMMON_VOICE_LANGUAGES%
    node "%AREA_DIR%scripts\import-common-voice-archives.mjs" --package-dir="%MOTOR_LITERARIO_COMMON_VOICE_ARCHIVE_DIR%" --output-dir="%OUTPUT_ROOT%\common-voice" --languages=%MOTOR_LITERARIO_COMMON_VOICE_LANGUAGES% --max-records=50000 --allow-partial --overwrite
    if errorlevel 1 (
      echo ERROR: no se pudo importar ningun paquete Common Voice.
      echo Revise informe de paquetes y licencia. No se inicia entrenamiento.
      exit /b 5
    )
  ) else (
    echo AVISO: MOTOR_LITERARIO_COMMON_VOICE_ARCHIVE_DIR no existe; se omite Common Voice.
  )
) else (
  echo Common Voice omitido; se entrenara Tatoeba y cualquier lote Common Voice ya importado.
  echo Para descargar automaticamente:
  echo set MDC_API_KEY=SU_CLAVE
  echo set MOTOR_LITERARIO_DOWNLOAD_COMMON_VOICE=1
  echo Para importar archivos locales use MOTOR_LITERARIO_COMMON_VOICE_ARCHIVE_DIR.
)

set "TATOEBA_REUSE_ARG="
if /I "%MOTOR_LITERARIO_REUSE_TATOEBA%"=="1" (
  set "TATOEBA_REUSE_ARG=--reuse-existing-tatoeba"
  echo Reutilizando lote Tatoeba privado existente; validara manifest, auditoria e integridad.
)
call npm run prepare:and-train:external-profiles --prefix "%AREA_DIR%" -- --languages=all --max-per-language=%MAX_PER_LANGUAGE% --page-size=500 --delay-ms=120 --output-root="%OUTPUT_ROOT%" %TATOEBA_REUSE_ARG% --overwrite
set "EXIT_CODE=%ERRORLEVEL%"

echo.
if "%EXIT_CODE%"=="0" (
  echo ENTRENAMIENTO TERMINADO. Revise la cobertura real de los 30 idiomas.
  echo Los perfiles son estadisticos n-grama, no un LLM ni comprension semantica.
  echo La carpeta privada puede conservarse para reanudar/mejorar el entrenamiento.
) else (
  echo PROCESO INCOMPLETO O BLOQUEADO. Codigo: %EXIT_CODE%
  echo Revise idiomas faltantes, licencias, auditoria o calidad antes de repetir.
)
echo.
exit /b %EXIT_CODE%
