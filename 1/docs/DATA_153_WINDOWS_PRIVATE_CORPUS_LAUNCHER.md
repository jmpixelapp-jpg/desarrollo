# DATA-153 — lanzador PowerShell para persistir corpus privado en Windows

> **HISTÓRICO / SUPLANTADO — NO EJECUTAR:** este documento describe una adquisición, importación o entrenamiento externo anterior. La política `reference-only` descrita en esta ficha fue una restricción histórica y quedó supersedida como prohibición general por [PROJECT_PERMISSIONS.md](../../PROJECT_PERMISSIONS.md) el 2026-12-06. El launcher concreto sigue archivado y no debe reactivarse sin revisar allowlist RUNTIME-30, derechos, privacidad y controles técnicos. Consultar [PROJECT_PERMISSIONS.md](../../PROJECT_PERMISSIONS.md) y [AGENTS.md](../../AGENTS.md).


**Área:** Carpeta 1  
**Rama:** `main`  
**Estado:** lanzador añadido; requiere ejecutarse en el PC del propietario.

## Ejecución rápida

Desde PowerShell en la carpeta raíz de `desarrollo`:

```powershell
powershell -ExecutionPolicy Bypass -File .\1\scripts\prepare-private-training-data.ps1
```

El script:
1. Comprueba Node.js 22.13.0 o superior y npm.
2. Instala las dependencias de desarrollo del Área 1.
3. Ejecuta el pipeline completo de adquisición Tatoeba para los 30 idiomas, auditoría, manifiesto, lector streaming, DATA-147, perfil Unicode y bandas DATA-151.
4. Mantiene corpus, manifiesto, informe y perfil en `1/data/external-corpus/acquired/`, excluido de Git.
5. Devuelve el código de salida real del pipeline; no oculta fallos.

## Opciones

```powershell
# Reducir el objetivo por idioma para una primera comprobación
powershell -ExecutionPolicy Bypass -File .\1\scripts\prepare-private-training-data.ps1 -MaxPerLanguage 100

# Entrenar únicamente con filas CC0
powershell -ExecutionPolicy Bypass -File .\1\scripts\prepare-private-training-data.ps1 -Cc0Only

# Reanudar una descarga interrumpida, conservando los mismos parámetros
powershell -ExecutionPolicy Bypass -File .\1\scripts\prepare-private-training-data.ps1 -Resume

# Elegir una ruta privada fuera del repositorio
powershell -ExecutionPolicy Bypass -File .\1\scripts\prepare-private-training-data.ps1 -OutputRoot "D:\MotorLiterario-Corpus"

# Mostrar consultas sin descargar ni entrenar
powershell -ExecutionPolicy Bypass -File .\1\scripts\prepare-private-training-data.ps1 -DryRun
```

`-Resume` requiere un checkpoint privado existente y los mismos idiomas, licencias, objetivo por idioma y tamaño de página. No combinar `-Resume` y `-Overwrite`. `-Overwrite` elimina/reemplaza el corpus local correspondiente a la fecha seleccionada y debe utilizarse solo cuando se desea empezar desde cero.

## Evidencia y privacidad

El lanzador no obtiene credenciales ni utiliza servicios de terceros. Consulta la API oficial de Tatoeba según los límites configurados; no imprime transcripciones. DATA-147 exige que recuento y hash del manifiesto coincidan antes de entrenar. El perfil producido es estadístico de n-gramas Unicode, no un LLM ni un modelo semántico.

Los datos de GitHub Actions permanecen temporales. **La copia persistente del propietario solo existe después de ejecutar este lanzador en su propio equipo** y comprobar que el resultado termine en `prepared-and-trained`.


## Validación Windows

El workflow [#47033010559](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47033010559) finalizó `success` en `windows-latest`: Node.js 22, instalación y ejecución real del script PowerShell con `-DryRun -MaxPerLanguage 1`. No se descargó corpus ni se ejecutó entrenamiento durante esa prueba. La ejecución persistente del corpus completo debe hacerse en el PC del propietario.


## Importación multilingüe Common Voice — DATA-161

El lanzador admite `-CommonVoiceManifest` para importar en lote cualquier combinación de paquetes con coincidencia exacta en el catálogo local. El manifiesto debe permanecer fuera de Git porque contiene rutas a TSV privados. Formato, generador automático, validaciones y ejemplos: [DATA-161](DATA_161_COMMON_VOICE_BATCH_INTAKE_MANIFEST.md).

Generar una plantilla para Tamil y Urdu:

```powershell
node .\\1\\scripts\\create-common-voice-batch-manifest.mjs --output="D:\\CV27\\intake-manifest.json" --languages=ta,ur
```

Luego completar o eliminar las entradas según los TSV que hayas descargado y ejecutar el lanzador con `-CommonVoiceManifest`. La función no descarga paquetes; importa únicamente `train.tsv`/`train.tsv.gz` cuya identidad y locale se cotejan con el catálogo oficial local.

La ruta individual heredada `-CommonVoiceTamilTrainTsv`/`-CommonVoiceUrduTrainTsv` registra ahora los IDs oficiales conocidos de Tamil (`cmu5x7cbc00dqo1071wdidlpf`) y Urdu (`cmu5x1w3400cyo107st8cgsoq`) en los registros importados. Así el lector del manifiesto combinado puede aplicar la misma verificación de allowlist que en el modo batch. Para cualquier otro idioma, usar `-CommonVoiceManifest`, que coteja la entrada con el catálogo completo.

## Validación del lanzador con IDs de procedencia — 2026-12-03

Workflow Windows [#47042113902](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47042113902): **success**. El dry-run y el forwarding por PowerShell comprobaron tanto los IDs oficiales de Tamil/Urdu en la ruta individual como el parámetro `-CommonVoiceManifest` en batch, incluyendo rutas con espacios. Se usó npm simulado: no hubo descarga ni importación de transcripciones en ese test.

## Importación Common Voice opcional

El lanzador acepta `-CommonVoiceTamilTrainTsv` y `-CommonVoiceUrduTrainTsv`. Los archivos deben ser `train.tsv` o `train.tsv.gz` extraídos de los paquetes exactos CC0-1.0 Scripted Speech 27.0; los parámetros no descargan archivos ni validan una cuenta del portal. Las instrucciones, IDs de paquete y contabilidad inicial están en [DATA-157](DATA_157_COMMON_VOICE_TAMIL_URDU_TOPUP.md). No usar estos parámetros con `-Resume`: importa el TSV una sola vez y luego reanuda sin repetirlo. `-Overwrite` reemplaza de forma explícita las importaciones previas.


## Validación de parámetros Common Voice — DATA-160

Workflow Windows [#47035991716](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47035991716): **success**. Además del dry-run anterior, se ejecutó el lanzador con fixtures llamados `ta/train.tsv` y `ur/train.tsv`, reemplazando `npm` por un stub que solo registró argumentos. Se verificaron las dos invocaciones `import:common-voice`, locales `ta`/`ur`, release 27.0, CC0-1.0 y la llamada posterior a `prepare:and-train:external-profiles`.

La prueba valida el paso de parámetros de PowerShell; no descarga paquetes, no ejecuta el importador real y no incrementa el contador Common Voice.


## DATA-160 — reutilizar Tatoeba local sin repetir la descarga

Después de ejecutar DATA-153 y tener una adquisición Tatoeba completa 30/30, para incorporar Common Voice no es necesario volver a consultar Tatoeba. Usar el mismo `-OutputRoot` que contiene el corpus y el siguiente modo:

```powershell
powershell -ExecutionPolicy Bypass -File .\1\scripts\prepare-private-training-data.ps1 -ReuseExistingTatoeba -CommonVoiceTamilTrainTsv "D:\CV27\ta\train.tsv" -CommonVoiceUrduTrainTsv "D:\CV27\ur\train.tsv"
```

El modo reutiliza el último resumen Tatoeba local, exige que el auditor lo confirme completo y sin incidencias (30 idiomas, sin checkpoints parciales), compara conteos y hashes por idioma/archivo y después reconstruye manifiesto, lector, DATA-147 y perfil combinado. No realiza solicitudes HTTP a Tatoeba. El `-Overwrite` opcional reemplaza TSV Common Voice y artefactos de salida cuando ya existen; en modo `-ReuseExistingTatoeba` nunca borra los archivos Tatoeba que se reutilizan. `-Resume` es incompatible con este modo. Si se eligió un `-OutputRoot` personalizado al principio, debe repetirse la misma ruta.


Guía específica del modo de reuso con puertas de auditoría y sin red: [DATA-160](DATA_160_TATOEBA_REUSE_FOR_LOCAL_TOPUPS.md).


## Protección adicional de OutputRoot — DATA-168

Se corrigió el lanzador PowerShell para validar la ruta de salida antes de ejecutar `npm install` o importar TSV Common Voice. La comprobación ahora considera también la raíz exacta del repositorio, no solo sus subcarpetas; la única ruta interna admitida sigue siendo `1/data/external-corpus/acquired/`. Las rutas personalizadas externas al repositorio siguen permitidas. El forwarding de `--output-root` usa la ruta absoluta ya validada.

El workflow Windows añade una regresión con `-OutputRoot` igual a la raíz del repositorio y otra en una subcarpeta versionada. Ambas deben fallar antes de que el stub de npm reciba cualquier llamada. La suite JavaScript de preparación privada también verifica la raíz del repositorio y una subcarpeta no privada.


### DATA-168 — guard de salida también en el CLI Common Voice individual

El CLI individual `import-common-voice-transcripts.mjs` valida ahora `--output-dir` contra el mismo límite de privacidad que el importador por lotes y el lanzador PowerShell. Se rechaza la raíz del repositorio, cualquier subcarpeta versionada y ubicaciones de borradores; se permiten la carpeta `1/data/external-corpus/acquired/` y destinos fuera del repositorio. La validación se aplica tanto en `parseOptions()` como al entrar a `importCommonVoice()`, para bloquear objetos de opciones construidos manualmente.

El workflow Windows conserva la prueba de rechazos antes de npm/import. El proceso PowerShell hijo devuelve intencionadamente código 1 al rechazar la ruta; el test ahora limpia `LASTEXITCODE` después de verificar ambos rechazos, para que el paso de GitHub Actions no herede falsamente el código esperado del hijo.


La regresión del CLI individual usa un nombre de archivo de entrada admitido (`train.tsv`) y no crea directorios temporales innecesarios; también verifica el guard de runtime con un objeto de opciones construido manualmente.

## Preflight de reutilización antes de un top-up Common Voice — 2026-12-03

Cuando se usa -ReuseExistingTatoeba, el lanzador ejecuta primero el verificador solo lectura --reuse-existing-tatoeba --preflight-reuse-only --output-root=RUTA. Comprueba la auditoría completa 30/30, el resumen, los conteos y los SHA-256 del corpus Tatoeba en la misma raíz privada. No crea carpetas, manifiestos ni perfiles y no modifica los JSONL existentes.

Solo si la comprobación termina en success se importan los TSV Common Voice. Si el corpus falta, está parcial o su integridad no coincide, el lanzador termina antes de importar los TSV. Usa exactamente el mismo -OutputRoot de la adquisición previa.

El workflow Windows [#47078528684](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47078528684) validó ambos órdenes: ruta aprobada y rechazo simulado. El importador Common Voice no se ejecutó cuando el stub de preflight devolvió un código de error. Esta prueba no descarga datos reales.


## Integración con runtime multilingüe

Después de completar la adquisición/entrenamiento privado en el equipo local, el perfil estadístico puede cargarse en el scorer incremental de RUNTIME-30 sin introducir librerías ni servicios externos. La ruta predeterminada del JSON y la forma de validarlo por SHA-256 están documentadas en [LNG-003B — evidencia estadística opcional](CHARACTER_NGRAM_PROFILE_EVIDENCE.md). Allí también se describe cómo mantener una sesión reutilizable por manuscrito y puntuar fragmentos sin parsear repetidamente el modelo.

Esta conexión es opcional: no activa asignación automática de idioma ni convierte el perfil en gold. La validación del perfil y sus resultados siguen siendo privados.


## DATA-178 — Tatoeba + UD en una sola ejecución privada

El lanzador admite ahora la opción explícita `-IncludeUdWordSegmentation`. Ejecuta el pipeline Tatoeba/Common Voice solicitado y, solo después de que Tatoeba termine correctamente, descarga las cinco particiones UD `train`, verifica hashes y reconstruye los perfiles privados con Unicode propio 18.0.0.

Primera adquisición conjunta, guardando todo fuera del repositorio:

```powershell
powershell -ExecutionPolicy Bypass -File .\1\scripts\prepare-private-training-data.ps1 -IncludeUdWordSegmentation -OutputRoot "D:\MotorLiterario-Corpus"
```

Si Tatoeba 30/30 ya existe y fue auditado en esa misma raíz, evitar otra descarga:

```powershell
powershell -ExecutionPolicy Bypass -File .\1\scripts\prepare-private-training-data.ps1 -ReuseExistingTatoeba -IncludeUdWordSegmentation -OutputRoot "D:\MotorLiterario-Corpus"
```

El lanzador deja los archivos UD en `D:\MotorLiterario-Corpus\ud-word-segmentation\<UTC-run>\source\` y los cinco perfiles en el subdirectorio `profiles\`. La carpeta de cada ejecución tiene un timestamp UTC para no sobrescribir una adquisición anterior. El lock incluye la procedencia y SHA-256 de las cinco fuentes. La opción no descarga `dev` ni `test`, y no sube nada a GitHub. Si UD falla, el script devuelve error, pero conserva el resultado Tatoeba ya auditado.

`-DryRun` es incompatible con `-IncludeUdWordSegmentation` porque el segundo activa descargas reales; el lanzador rechaza esa combinación antes de instalar dependencias o ejecutar npm. La CI Windows comprueba el forwarding usando un stub de npm, sin descargar corpus.


## DATA-180 — iniciador de doble clic para Windows

Para usuarios que no quieran abrir PowerShell, hay un archivo `1/ADQUIRIR_30_IDIOMAS.bat`. Abra la carpeta `1` y haga doble clic en el archivo. El iniciador ejecuta Tatoeba para los 30 idiomas y, después, la adquisición UD de cinco fuentes `train` y sus perfiles Unicode 18.0.0.

Por defecto, los datos quedan en:

```text
%USERPROFILE%\MotorLiterario-Corpus
```

Ejemplo típico: `C:\Users\<usuario>\MotorLiterario-Corpus`. Para cambiar la carpeta sin editar el archivo, defina la variable de entorno `MOTOR_LITERARIO_CORPUS_ROOT` antes de ejecutarlo. Requisitos: Node.js 22.13.0 o superior y acceso a Internet. No descarga Common Voice, porque los paquetes oficiales se obtienen por separado desde Mozilla Data Collective.

La CI Windows ejecuta el archivo `.bat` con npm simulado y comprueba que los pasos Tatoeba/UD y las rutas con espacios se transmiten correctamente; esa prueba no descarga datos.


## DATA-181 — reintento de UD sin volver a descargar Tatoeba

Si la primera ejecución de `ADQUIRIR_30_IDIOMAS.bat` terminó la adquisición/entrenamiento Tatoeba pero falló después durante UD, no repitas el iniciador inicial: volvería a ejecutar el flujo completo de Tatoeba.

En ese caso, abre la carpeta `1` y haz doble clic en:

```text
REINTENTAR_UD_30_IDIOMAS.bat
```

El iniciador usa la misma carpeta privada (`%USERPROFILE%\\MotorLiterario-Corpus`, salvo que `MOTOR_LITERARIO_CORPUS_ROOT` se haya personalizado) y ejecuta el modo `-ReuseExistingTatoeba -IncludeUdWordSegmentation`. Antes de tocar UD, el lanzador realiza el preflight solo lectura del corpus ya guardado: exige 30/30 idiomas, resumen completo, conteos y SHA-256 correctos. Si falta Tatoeba, hay checkpoints parciales o falla un hash, se detiene sin descargar UD ni sustituir archivos. Si la auditoría pasa, vuelve a crear una carpeta UD con timestamp y descarga únicamente las cinco particiones `train`; no descarga `dev`, `test` ni vuelve a adquirir Tatoeba.

Este reintento es válido solo cuando Tatoeba ya terminó correctamente. Si la adquisición Tatoeba se interrumpió o no está completa, utiliza el modo de reanudación `-Resume` con los mismos parámetros originales; no uses el reintento UD.

La CI Windows comprueba el orden de instalación, preflight de reutilización, reutilización del perfil Tatoeba y ejecución UD con npm simulado y una ruta de salida con espacios. Esa prueba verifica el forwarding, no descarga corpus reales.


### CI de DATA-181 — reintento seguro validado

Workflow Windows [#47255434451](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47255434451), commit probado `3fbf38a1c39f0d617ab90db62cb54583ad14a3d3`: **success**. La nueva prueba ejecutó `REINTENTAR_UD_30_IDIOMAS.bat` con npm simulado y comprobó las cuatro llamadas esperadas: instalación, preflight Tatoeba de solo lectura, pipeline con `--reuse-existing-tatoeba` y adquisición UD train-only. También verificó que el OutputRoot con espacios y las rutas `source\\` / `profiles\\` se conservaran.

La prueba no descargó datos reales. Acredita el comportamiento del lanzador; la persistencia real sigue dependiendo de ejecutarlo en el PC del propietario.


## DATA-182 — comprobar Tatoeba local sin volver a descargar ni entrenar

Para verificar una adquisición Tatoeba ya guardada en el equipo, abre la carpeta `1` y ejecuta:

```text
VERIFICAR_TATOEBA_30.bat
```

Usa `%USERPROFILE%\\MotorLiterario-Corpus`, salvo que `MOTOR_LITERARIO_CORPUS_ROOT` apunte a otra carpeta. Instala o comprueba dependencias npm dentro de `1`, y después invoca exclusivamente:

```text
--reuse-existing-tatoeba --preflight-reuse-only
```

El preflight exige que el corpus esté completo y pase la auditoría, manifiesto, conteos y SHA-256. No crea carpetas, no escribe manifiestos/perfiles, no modifica JSONL, no adquiere Tatoeba por red y no entrena. La instalación de dependencias npm sí puede actualizar `1/node_modules`; esa operación no modifica el corpus privado.

El resultado correcto debe declarar `reuse-preflight-passed`, `corpusFilesModified: false` y `outputDirectoriesCreated: false`. Un error significa que la adquisición no está completa o que los archivos no pasan integridad; no borres ni reemplaces los originales antes de revisar el mensaje.

La CI Windows prueba el forwarding del iniciador con npm simulado. Esa comprobación no tiene corpus local y no demuestra persistencia del propietario.
