[CmdletBinding()]
param(
    [ValidateRange(1, 100000)]
    [int]$MaxPerLanguage = 4000,

    [string]$Languages = "all",

    [switch]$Cc0Only,
    [switch]$Resume,
    [switch]$Overwrite,
    [switch]$DryRun,
    [switch]$ReuseExistingTatoeba,

    [string]$OutputRoot = "",

    [string]$CommonVoiceTamilTrainTsv = "",
    [string]$CommonVoiceUrduTrainTsv = "",
    [string]$CommonVoiceManifest = "",

    [ValidateRange(1, 250000)]
    [int]$CommonVoiceMaxRecords = 50000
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

    # Validate the private destination before npm installation or TSV import.
    # The exact repository root is protected as well as every tracked subfolder.
    $pathTrimChars = [char[]]@(
        [System.IO.Path]::DirectorySeparatorChar,
        [System.IO.Path]::AltDirectorySeparatorChar
    )
    $repositoryFullPath = [System.IO.Path]::GetFullPath($repositoryRoot)
    $repositoryNormalized = $repositoryFullPath.TrimEnd($pathTrimChars)
    $defaultPrivateRoot = [System.IO.Path]::GetFullPath(
        (Join-Path $areaDirectory "data\external-corpus\acquired")
    )
    $privateNormalized = $defaultPrivateRoot.TrimEnd($pathTrimChars)

    if ([string]::IsNullOrWhiteSpace($OutputRoot)) {
        $resolvedOutputRoot = $defaultPrivateRoot
    }
    else {
        $resolvedOutputRoot = [System.IO.Path]::GetFullPath($OutputRoot)
    }
    $outputNormalized = $resolvedOutputRoot.TrimEnd($pathTrimChars)

    $repositoryPrefix = $repositoryNormalized + [System.IO.Path]::DirectorySeparatorChar
    $privatePrefix = $privateNormalized + [System.IO.Path]::DirectorySeparatorChar
    $insideRepository = $outputNormalized.Equals(
        $repositoryNormalized,
        [System.StringComparison]::OrdinalIgnoreCase
    ) -or $outputNormalized.StartsWith(
        $repositoryPrefix,
        [System.StringComparison]::OrdinalIgnoreCase
    )
    $insidePrivateRoot = $outputNormalized.Equals(
        $privateNormalized,
        [System.StringComparison]::OrdinalIgnoreCase
    ) -or $outputNormalized.StartsWith(
        $privatePrefix,
        [System.StringComparison]::OrdinalIgnoreCase
    )

    if ($insideRepository -and -not $insidePrivateRoot) {
        throw "OutputRoot dentro del repositorio debe permanecer bajo 1/data/external-corpus/acquired/ o fuera del repositorio."
    }
    # Validate the requested language subset against the same source registry
    # used by the Node acquisition pipeline. The default remains all 30 languages.
    $languageSelection = $Languages.Trim()
    if ([string]::IsNullOrWhiteSpace($languageSelection)) {
        throw "Languages no puede estar vacío; use 'all' o códigos base separados por coma."
    }
    if ($languageSelection -ne "all") {
        $languageCodes = @($languageSelection.Split(",") | ForEach-Object { $_.Trim() })
        $invalidLanguageCodes = @($languageCodes | Where-Object { $_ -notmatch '^[a-z]{2,3}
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
    if ($Resume -and $ReuseExistingTatoeba) {
        throw "-Resume y -ReuseExistingTatoeba son incompatibles: el modo de reutilización requiere una adquisición Tatoeba completa."
    }
    if ($ReuseExistingTatoeba -and $Cc0Only) {
        throw "-Cc0Only no se puede aplicar retroactivamente a Tatoeba ya adquirido; reutilice sus licencias auditadas o ejecute una adquisición nueva."
    }
    if ($ReuseExistingTatoeba -and $DryRun) {
        throw "-ReuseExistingTatoeba no se combina con -DryRun; el modo de reutilización vuelve a auditar archivos privados."
    }

    Write-Host "Instalando dependencias de desarrollo de Carpeta 1..."
    & npm install --prefix 1 --no-audit --no-fund
    if ($LASTEXITCODE -ne 0) {
        throw "La instalación de dependencias terminó con código $LASTEXITCODE."
    }

    $hasIndividualCommonVoiceInput =
        -not [string]::IsNullOrWhiteSpace($CommonVoiceTamilTrainTsv) -or
        -not [string]::IsNullOrWhiteSpace($CommonVoiceUrduTrainTsv)
    $hasCommonVoiceManifest = -not [string]::IsNullOrWhiteSpace($CommonVoiceManifest)
    $hasCommonVoiceInput = $hasIndividualCommonVoiceInput -or $hasCommonVoiceManifest

    if ($hasCommonVoiceManifest -and $hasIndividualCommonVoiceInput) {
        throw "Usa -CommonVoiceManifest o las rutas individuales Tamil/Urdu, no ambos modos en la misma ejecución."
    }

    if ($DryRun -and $hasCommonVoiceInput) {
        throw "-DryRun no admite TSV Common Voice porque no debe escribir archivos."
    }
    if ($Resume -and $hasCommonVoiceInput) {
        throw "No combines -Resume con nuevas importaciones Common Voice. Importa una vez y después reanuda sin repetir las rutas TSV."
    }

    function Import-CommonVoiceTrainPartition {
        param(
            [Parameter(Mandatory = $true)][string]$InputPath,
            [Parameter(Mandatory = $true)][string]$Language
        )

        $resolvedInput = (Resolve-Path -LiteralPath $InputPath -ErrorAction Stop).Path
        $fileName = [System.IO.Path]::GetFileName($resolvedInput)
        if ($fileName -ne "train.tsv" -and $fileName -ne "train.tsv.gz") {
            throw "Common Voice solo admite train.tsv o train.tsv.gz; dev/test y otras particiones quedan excluidas."
        }

        $officialDatasetIds = @{
            "ta" = "cmu5x7cbc00dqo1071wdidlpf"
            "ur" = "cmu5x1w3400cyo107st8cgsoq"
        }
        if (-not $officialDatasetIds.ContainsKey($Language)) {
            throw "La importación individual solo admite Tamil/Urdu con ID oficial conocido; usa -CommonVoiceManifest para otros idiomas."
        }

        $importArguments = @(
            "run", "import:common-voice", "--prefix", "1", "--",
            "--input=$resolvedInput",
            "--language=$Language",
            "--locale=$Language",
            "--dataset-id=$($officialDatasetIds[$Language])",
            "--release=27.0",
            "--license=CC0-1.0",
            "--max-records=$CommonVoiceMaxRecords",
            "--output-dir=$commonVoiceDirectory"
        )
        if ($Overwrite) { $importArguments += "--overwrite" }

        Write-Host "Importando Common Voice 27.0 $Language, partición train y solo texto..."
        & npm @importArguments
        if ($LASTEXITCODE -ne 0) {
            throw "La importación Common Voice $Language terminó con código $LASTEXITCODE."
        }
    }

    if ($hasCommonVoiceManifest) {
        $resolvedManifest = (Resolve-Path -LiteralPath $CommonVoiceManifest -ErrorAction Stop).Path
        $batchArguments = @(
            "run", "import:common-voice-batch", "--prefix", "1", "--",
            "--manifest=$resolvedManifest",
            "--output-dir=$commonVoiceDirectory",
            "--max-records=$CommonVoiceMaxRecords"
        )
        if ($Overwrite) { $batchArguments += "--overwrite" }

        Write-Host "Importando paquetes Common Voice 27.0 declarados en el manifiesto y validados contra el catálogo local..."
        & npm @batchArguments
        if ($LASTEXITCODE -ne 0) {
            throw "La importación por lote Common Voice terminó con código $LASTEXITCODE. Revise el recibo privado y corrija las entradas fallidas antes de reintentar."
        }
    }

    if (-not [string]::IsNullOrWhiteSpace($CommonVoiceTamilTrainTsv)) {
        Import-CommonVoiceTrainPartition -InputPath $CommonVoiceTamilTrainTsv -Language "ta"
    }
    if (-not [string]::IsNullOrWhiteSpace($CommonVoiceUrduTrainTsv)) {
        Import-CommonVoiceTrainPartition -InputPath $CommonVoiceUrduTrainTsv -Language "ur"
    }

    $pipelineArguments = @(
        "--languages=$Languages",
        "--max-per-language=$MaxPerLanguage"
    )

    if ($Cc0Only) { $pipelineArguments += "--cc0-only" }
    if ($Resume) { $pipelineArguments += "--resume" }
    if ($ReuseExistingTatoeba) { $pipelineArguments += "--reuse-existing-tatoeba" }
    if ($Overwrite) { $pipelineArguments += "--overwrite" }
    if ($DryRun) { $pipelineArguments += "--dry-run" }
    if (-not [string]::IsNullOrWhiteSpace($OutputRoot)) {
        $pipelineArguments += "--output-root=$resolvedOutputRoot"
    }

    if ($ReuseExistingTatoeba) {
        Write-Host "Reutilizando el corpus Tatoeba local ya completo; no se repetirá la descarga."
        if ($Overwrite) {
            Write-Host "-Overwrite reemplaza el manifiesto/perfil de salida; no elimina los archivos Tatoeba reutilizados."
        }
    }
    else {
        Write-Host "Iniciando adquisición privada para los 30 idiomas."
    }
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
 })
        if ($languageCodes.Count -eq 0 -or $invalidLanguageCodes.Count -gt 0) {
            throw "Languages debe contener códigos base de 2 o 3 letras separados por coma."
        }
        if ((@($languageCodes | Select-Object -Unique)).Count -ne $languageCodes.Count) {
            throw "Languages no puede contener códigos de idioma duplicados."
        }

        $sourceRegistryPath = Join-Path $areaDirectory "data\external-corpus\sources.json"
        if (-not (Test-Path -LiteralPath $sourceRegistryPath -PathType Leaf)) {
            throw "No se encontró el registro de fuentes para validar Languages: $sourceRegistryPath"
        }
        try {
            $sourceRegistry = Get-Content -LiteralPath $sourceRegistryPath -Raw | ConvertFrom-Json
        }
        catch {
            throw "No se pudo leer el registro de fuentes para validar Languages."
        }
        $tatoebaSources = @($sourceRegistry.sources | Where-Object { $_.id -eq "tatoeba" })
        if ($tatoebaSources.Count -ne 1 -or -not $tatoebaSources[0].languageCodes) {
            throw "El registro de fuentes no contiene un catálogo Tatoeba válido."
        }
        $registeredLanguages = @($tatoebaSources[0].languageCodes | ForEach-Object { [string]$_.base })
        $unknownLanguages = @($languageCodes | Where-Object { $_ -notin $registeredLanguages })
        if ($unknownLanguages.Count -gt 0) {
            $unknownLanguageList = [string]::Join(", ", $unknownLanguages)
            throw "Languages contiene códigos no registrados: $unknownLanguageList."
        }
        $Languages = [string]::Join(",", $languageCodes)
    }
    else {
        $Languages = "all"
    }

    $commonVoiceDirectory = Join-Path $resolvedOutputRoot "common-voice"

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
    if ($Resume -and $ReuseExistingTatoeba) {
        throw "-Resume y -ReuseExistingTatoeba son incompatibles: el modo de reutilización requiere una adquisición Tatoeba completa."
    }
    if ($ReuseExistingTatoeba -and $Cc0Only) {
        throw "-Cc0Only no se puede aplicar retroactivamente a Tatoeba ya adquirido; reutilice sus licencias auditadas o ejecute una adquisición nueva."
    }
    if ($ReuseExistingTatoeba -and $DryRun) {
        throw "-ReuseExistingTatoeba no se combina con -DryRun; el modo de reutilización vuelve a auditar archivos privados."
    }

    Write-Host "Instalando dependencias de desarrollo de Carpeta 1..."
    & npm install --prefix 1 --no-audit --no-fund
    if ($LASTEXITCODE -ne 0) {
        throw "La instalación de dependencias terminó con código $LASTEXITCODE."
    }

    $hasIndividualCommonVoiceInput =
        -not [string]::IsNullOrWhiteSpace($CommonVoiceTamilTrainTsv) -or
        -not [string]::IsNullOrWhiteSpace($CommonVoiceUrduTrainTsv)
    $hasCommonVoiceManifest = -not [string]::IsNullOrWhiteSpace($CommonVoiceManifest)
    $hasCommonVoiceInput = $hasIndividualCommonVoiceInput -or $hasCommonVoiceManifest

    if ($hasCommonVoiceManifest -and $hasIndividualCommonVoiceInput) {
        throw "Usa -CommonVoiceManifest o las rutas individuales Tamil/Urdu, no ambos modos en la misma ejecución."
    }

    if ($DryRun -and $hasCommonVoiceInput) {
        throw "-DryRun no admite TSV Common Voice porque no debe escribir archivos."
    }
    if ($Resume -and $hasCommonVoiceInput) {
        throw "No combines -Resume con nuevas importaciones Common Voice. Importa una vez y después reanuda sin repetir las rutas TSV."
    }

    function Import-CommonVoiceTrainPartition {
        param(
            [Parameter(Mandatory = $true)][string]$InputPath,
            [Parameter(Mandatory = $true)][string]$Language
        )

        $resolvedInput = (Resolve-Path -LiteralPath $InputPath -ErrorAction Stop).Path
        $fileName = [System.IO.Path]::GetFileName($resolvedInput)
        if ($fileName -ne "train.tsv" -and $fileName -ne "train.tsv.gz") {
            throw "Common Voice solo admite train.tsv o train.tsv.gz; dev/test y otras particiones quedan excluidas."
        }

        $officialDatasetIds = @{
            "ta" = "cmu5x7cbc00dqo1071wdidlpf"
            "ur" = "cmu5x1w3400cyo107st8cgsoq"
        }
        if (-not $officialDatasetIds.ContainsKey($Language)) {
            throw "La importación individual solo admite Tamil/Urdu con ID oficial conocido; usa -CommonVoiceManifest para otros idiomas."
        }

        $importArguments = @(
            "run", "import:common-voice", "--prefix", "1", "--",
            "--input=$resolvedInput",
            "--language=$Language",
            "--locale=$Language",
            "--dataset-id=$($officialDatasetIds[$Language])",
            "--release=27.0",
            "--license=CC0-1.0",
            "--max-records=$CommonVoiceMaxRecords",
            "--output-dir=$commonVoiceDirectory"
        )
        if ($Overwrite) { $importArguments += "--overwrite" }

        Write-Host "Importando Common Voice 27.0 $Language, partición train y solo texto..."
        & npm @importArguments
        if ($LASTEXITCODE -ne 0) {
            throw "La importación Common Voice $Language terminó con código $LASTEXITCODE."
        }
    }

    if ($hasCommonVoiceManifest) {
        $resolvedManifest = (Resolve-Path -LiteralPath $CommonVoiceManifest -ErrorAction Stop).Path
        $batchArguments = @(
            "run", "import:common-voice-batch", "--prefix", "1", "--",
            "--manifest=$resolvedManifest",
            "--output-dir=$commonVoiceDirectory",
            "--max-records=$CommonVoiceMaxRecords"
        )
        if ($Overwrite) { $batchArguments += "--overwrite" }

        Write-Host "Importando paquetes Common Voice 27.0 declarados en el manifiesto y validados contra el catálogo local..."
        & npm @batchArguments
        if ($LASTEXITCODE -ne 0) {
            throw "La importación por lote Common Voice terminó con código $LASTEXITCODE. Revise el recibo privado y corrija las entradas fallidas antes de reintentar."
        }
    }

    if (-not [string]::IsNullOrWhiteSpace($CommonVoiceTamilTrainTsv)) {
        Import-CommonVoiceTrainPartition -InputPath $CommonVoiceTamilTrainTsv -Language "ta"
    }
    if (-not [string]::IsNullOrWhiteSpace($CommonVoiceUrduTrainTsv)) {
        Import-CommonVoiceTrainPartition -InputPath $CommonVoiceUrduTrainTsv -Language "ur"
    }

    $pipelineArguments = @(
        "--languages=all",
        "--max-per-language=$MaxPerLanguage"
    )

    if ($Cc0Only) { $pipelineArguments += "--cc0-only" }
    if ($Resume) { $pipelineArguments += "--resume" }
    if ($ReuseExistingTatoeba) { $pipelineArguments += "--reuse-existing-tatoeba" }
    if ($Overwrite) { $pipelineArguments += "--overwrite" }
    if ($DryRun) { $pipelineArguments += "--dry-run" }
    if (-not [string]::IsNullOrWhiteSpace($OutputRoot)) {
        $pipelineArguments += "--output-root=$resolvedOutputRoot"
    }

    if ($ReuseExistingTatoeba) {
        Write-Host "Reutilizando el corpus Tatoeba local ya completo; no se repetirá la descarga."
        if ($Overwrite) {
            Write-Host "-Overwrite reemplaza el manifiesto/perfil de salida; no elimina los archivos Tatoeba reutilizados."
        }
    }
    else {
        Write-Host "Iniciando adquisición privada para los 30 idiomas."
    }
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
