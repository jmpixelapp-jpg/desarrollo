[CmdletBinding()]
param(
    [ValidateRange(1, 100000)]
    [int]$MaxPerLanguage = 4000,

    [switch]$Cc0Only,
    [switch]$Resume,
    [switch]$Overwrite,
    [switch]$DryRun,

    [string]$OutputRoot = ""
)

$ErrorActionPreference = "Stop"
Set-StrictMode -Version Latest

try {
    $areaDirectory = Split-Path -Parent $PSScriptRoot
    $repositoryRoot = Split-Path -Parent $areaDirectory
    Set-Location -LiteralPath $repositoryRoot

    if (-not (Test-Path -LiteralPath (Join-Path $areaDirectory "package.json") -PathType Leaf)) {
        throw "No se encontró 1/package.json; ejecute este script desde una copia completa del repositorio."
    }

    if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
        throw "Node.js no está instalado o no está disponible en PATH."
    }
    if (-not (Get-Command npm -ErrorAction SilentlyContinue)) {
        throw "npm no está instalado o no está disponible en PATH."
    }

    $nodeVersionText = (& node -p "process.versions.node").Trim()
    if ($LASTEXITCODE -ne 0) {
        throw "No se pudo consultar la versión de Node.js."
    }
    $nodeVersion = [version]$nodeVersionText
    if ($nodeVersion -lt [version]"22.13.0") {
        throw "Se requiere Node.js 22.13.0 o superior. Versión detectada: $nodeVersionText"
    }

    if ($Resume -and $Overwrite) {
        throw "No se pueden combinar -Resume y -Overwrite."
    }

    Write-Host "Instalando dependencias de desarrollo de Carpeta 1..."
    & npm install --prefix 1 --no-audit --no-fund
    if ($LASTEXITCODE -ne 0) {
        throw "La instalación de dependencias terminó con código $LASTEXITCODE."
    }

    $pipelineArguments = @(
        "--languages=all",
        "--max-per-language=$MaxPerLanguage"
    )

    if ($Cc0Only) { $pipelineArguments += "--cc0-only" }
    if ($Resume) { $pipelineArguments += "--resume" }
    if ($Overwrite) { $pipelineArguments += "--overwrite" }
    if ($DryRun) { $pipelineArguments += "--dry-run" }
    if (-not [string]::IsNullOrWhiteSpace($OutputRoot)) {
        $pipelineArguments += "--output-root=$OutputRoot"
    }

    Write-Host "Iniciando adquisición privada para los 30 idiomas."
    Write-Host "El pipeline audita licencias, procedencia, integridad y calidad antes de entrenar."
    Write-Host "No imprime transcripciones y no sube corpus/modelos a GitHub."

    $npmArguments = @(
        "run",
        "prepare:and-train:external-profiles",
        "--prefix",
        "1",
        "--"
    ) + $pipelineArguments

    & npm @npmArguments
    $pipelineExitCode = $LASTEXITCODE
    if ($pipelineExitCode -ne 0) {
        throw "El pipeline terminó con código $pipelineExitCode. Revise el estado parcial y reanude con -Resume usando los mismos parámetros."
    }

    exit 0
}
catch {
    [Console]::Error.WriteLine("ERROR: " + $_.Exception.Message)
    exit 1
}
