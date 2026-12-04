@echo off
setlocal EnableExtensions
title Motor Literario - pruebas RUNTIME-30 con corpus CC0

set "AREA_DIR=%~dp0"
set "OUTPUT_ROOT=%TEMP%\MotorLiterario-CC0-TestCorpus-%RANDOM%-%RANDOM%"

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
echo  CORPUS REAL CC0 - SOLO PRUEBAS FUNCIONALES RUNTIME-30
echo ============================================================
echo.
echo Licencia admitida: CC0 1.0 exacta, verificada por registro.
echo Uso: pruebas funcionales; NO entrenamiento ni contenido del producto.
echo Sin traducciones, audio, corpus CC BY ni Universal Dependencies.
echo El texto se procesa solo en memoria; no se guarda en archivos.
echo Solo se guardan el informe agregado y los hashes en una carpeta temporal:
echo %OUTPUT_ROOT%
echo.

call npm install --prefix "%AREA_DIR%" --no-audit --no-fund
if errorlevel 1 (
  echo ERROR: no se pudieron instalar las dependencias.
  exit /b 3
)

call npm run build --prefix "%AREA_DIR%"
if errorlevel 1 (
  echo ERROR: no se pudo compilar RUNTIME-30.
  exit /b 4
)

node "%AREA_DIR%scripts\acquire-cc0-test-corpus.mjs" --output-dir="%OUTPUT_ROOT%" --max-per-language=30
set "EXIT_CODE=%ERRORLEVEL%"

echo.
if "%EXIT_CODE%"=="0" (
  echo PRUEBAS CC0 COMPLETADAS. Revise el informe agregado en:
  echo %OUTPUT_ROOT%\cc0-test-report.json
  echo El informe no contiene las frases; puede eliminar la carpeta temporal.
) else (
  echo EJECUCION INCOMPLETA O CON ERRORES. Codigo: %EXIT_CODE%
  echo Revise los codigos de error y las brechas de cobertura del informe.
  echo No use resultados parciales como aceptacion 30/30.
)
echo.
exit /b %EXIT_CODE%
