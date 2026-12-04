@echo off
setlocal EnableExtensions
title Motor Literario - entrenamiento lingüístico autorizado de 30 idiomas

set "AREA_DIR=%~dp0"
set "OUTPUT_ROOT=%TEMP%\MotorLiterario-Authorized-Corpus-Training-%RANDOM%-%RANDOM%"
set "MAX_PER_LANGUAGE=1000"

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
echo  ENTRENAMIENTO LINGUISTICO AUTORIZADO - RUNTIME/DATA 30
echo ============================================================
echo.
echo Permiso: PROJECT_PERMISSIONS.md
echo Fuente: Tatoeba; licencias registradas CC0 1.0 y CC BY 2.0 FR.
echo CC BY conserva colaborador, URL y atribucion en el manifiesto.
echo No se admite CC BY-SA, NC, ND ni licencia desconocida.
echo Uso de salida: privado y fuera de Git.
echo Cuota: %MAX_PER_LANGUAGE% registros maximos por idioma.
echo Salida: %OUTPUT_ROOT%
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

call npm run prepare:and-train:external-profiles --prefix "%AREA_DIR%" -- --languages=all --max-per-language=%MAX_PER_LANGUAGE% --page-size=500 --delay-ms=120 --output-root="%OUTPUT_ROOT%"
set "EXIT_CODE=%ERRORLEVEL%"

echo.
if "%EXIT_CODE%"=="0" (
  echo ENTRENAMIENTO TERMINADO. Revise cobertura y quality audit en el informe mostrado.
  echo No distribuya los perfiles sin revisar sus licencias de origen.
  echo Elimine la carpeta privada cuando ya no sea necesaria.
) else (
  echo PROCESO INCOMPLETO O BLOQUEADO. Codigo: %EXIT_CODE%
  echo Revise brechas de idioma, licencias, auditoria o entrenamiento.
  echo No cuente resultados parciales como 30/30.
)
echo.
exit /b %EXIT_CODE%
