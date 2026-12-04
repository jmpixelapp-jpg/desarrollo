# DATA-161 — importación Common Voice 27.0 por manifiesto

> **HISTÓRICO / SUPLANTADO — NO EJECUTAR:** esta ficha registra una operación, adquisición, auditoría, métrica o procedimiento anterior para material externo. La política vigente `OWNER-COPYRIGHT-REFERENCE-ONLY-2026-12-03` permite únicamente consulta lícita como referencia para desarrollo independiente; no autoriza copias/descargas, importaciones, procesamiento, pruebas con texto externo, entrenamiento, redistribución ni integración al producto. Los archivos y cifras históricas no son corpus activo ni recursos reutilizables. Consultar [PROJECT_PERMISSIONS.md](../../PROJECT_PERMISSIONS.md) y [AGENTS.md](../../AGENTS.md).


**Área:** Carpeta 1  
**Rama:** `main`  
**Estado:** CLI y validación local implementados; paquetes descargados e importados siguen dependiendo de la obtención manual del propietario.

## Objetivo

Permitir importar más de un idioma Common Voice en una sola ejecución, sin limitar el lanzador de Windows a Tamil y Urdu. El lote se valida contra `data/external-corpus/common-voice-v27-availability.json`, que contiene los 27 paquetes exactos identificados en la consulta pública del catálogo.

La nueva función **no descarga** los paquetes ni evita el portal autenticado. El propietario descarga el archivo oficial, comprueba su ficha y extrae únicamente `train.tsv` o `train.tsv.gz`. El batch importer acepta un manifiesto privado que relaciona cada TSV con el paquete oficial exacto.

## Formato del manifiesto privado

Crear el archivo fuera del repositorio; por ejemplo `D:\\CV27\\intake-manifest.json`. No guardar este manifiesto en Git porque contiene rutas locales:

```json
{
  "schemaVersion": "common-voice-v27-intake-manifest/1.0.0",
  "release": "27.0",
  "license": "CC0-1.0",
  "datasets": [
    {
      "languageBase": "ta",
      "locale": "ta",
      "datasetId": "cmu5x7cbc00dqo1071wdidlpf",
      "trainTsvPath": "ta/train.tsv"
    },
    {
      "languageBase": "ur",
      "locale": "ur",
      "datasetId": "cmu5x1w3400cyo107st8cgsoq",
      "trainTsvPath": "ur/train.tsv"
    }
  ]
}
```

Las rutas relativas se resuelven desde el directorio del manifiesto. La plantilla asume que los archivos extraídos quedan en `D:\\CV27\\<idioma>\\train.tsv`; crea esas carpetas o edita `trainTsvPath` para apuntar a la ubicación real. También se aceptan rutas absolutas. Cada idioma solo puede aparecer una vez y cada TSV debe tener un nombre final exacto `train.tsv` o `train.tsv.gz`.

Para incluir otro de los 27 idiomas, añadir una entrada con el `datasetId` y `locale` exactos de la lista local vigente y la ruta al TSV extraído. El verificador rechaza:
- IDs no presentes o alterados respecto del catálogo local;
- locales regionales/alias cuando no exista una coincidencia exacta de locale base;
- releases/licencias distintas, idiomas repetidos, rutas duplicadas y otras particiones;
- TSV inexistentes/no regulares antes de empezar a escribir las salidas.

## Generar el manifiesto sin escribir los IDs manualmente

Desde la raíz del repositorio, crear un manifiesto privado para Tamil y Urdu:

```powershell
node .\\1\\scripts\\create-common-voice-batch-manifest.mjs --output="D:\\CV27\\intake-manifest.json" --languages=ta,ur
```

Para generar la plantilla completa de los **27 paquetes exactos** del catálogo:

```powershell
node .\\1\\scripts\\create-common-voice-batch-manifest.mjs --output="D:\\CV27\\intake-manifest.json"
```

La plantilla completa es solo una lista de disponibilidad: elimina las entradas de idiomas cuyos archivos todavía no descargaste antes de ejecutar la importación. La herramienta bloquea las rutas de salida dentro del repositorio. No descarga paquetes ni lee transcripciones. Para reemplazar un manifiesto que ya existe se debe declarar `--overwrite`.

## Ejecución desde Windows

Conservar los TSV y el manifiesto en almacenamiento privado. Desde la raíz del repositorio:

```powershell
powershell -ExecutionPolicy Bypass -File .\\1\\scripts\\prepare-private-training-data.ps1 -CommonVoiceManifest "D:\\CV27\\intake-manifest.json" -CommonVoiceMaxRecords 50000
```

Para combinar paquetes Common Voice con el corpus Tatoeba local previamente adquirido, reauditarlo y evitar una nueva llamada a Tatoeba, añadir `-ReuseExistingTatoeba` y repetir exactamente el `-OutputRoot` utilizado en aquella adquisición:

```powershell
powershell -ExecutionPolicy Bypass -File .\\1\\scripts\\prepare-private-training-data.ps1 -ReuseExistingTatoeba -OutputRoot "D:\\MotorLiterario-Corpus" -CommonVoiceManifest "D:\\CV27\\intake-manifest.json" -CommonVoiceMaxRecords 50000
```

El modo `-ReuseExistingTatoeba` requiere que el corpus local ya esté completo y supere las comprobaciones de estado, conteos y SHA-256. No se combina con `-Resume`, `-Cc0Only` ni `-DryRun`. Para comenzar desde cero y persistir Tatoeba junto a Common Voice, omitir `-ReuseExistingTatoeba` y elegir la raíz privada deseada.

Si el lote ya se importó con esa fecha, `-Overwrite` permite reemplazar los JSONL/manifiestos de salida. Úsese solo tras revisar la raíz privada; no modifica los TSV de origen. Una ejecución parcial deja recibo con el estado y los paquetes procesados/fallidos; corregir las entradas indicadas antes de repetir.

## Procedencia obligatoria también en el importador individual

El comando individual `import:common-voice` ahora exige `--dataset-id=ID_OFICIAL`. Antes de leer el TSV coteja idioma base, locale exacto, release 27.0, licencia CC0-1.0, ID y URL con el catálogo local. Cada registro y resumen incluye siempre `sourceDatasetId` y `sourceDatasetUrl`. Si se pasa el ID de otro idioma o un ID no incluido en la allowlist, no se escribe el corpus.

Ejemplo de importación individual Tamil:

```powershell
npm run import:common-voice --prefix 1 -- --input="D:\\CV27\\ta\\train.tsv" --language=ta --locale=ta --release=27.0 --license=CC0-1.0 --dataset-id=cmu5x7cbc00dqo1071wdidlpf
```

La importación batch sigue siendo la opción recomendada para varios idiomas; también valida todos los IDs y rutas antes de procesar el primer archivo.

## Comandos directos

También se puede ejecutar el importador sin el lanzador de entrenamiento:

```powershell
npm run import:common-voice-batch --prefix 1 -- --manifest="D:\\CV27\\intake-manifest.json" --output-dir="D:\\MotorLiterario-Corpus\\common-voice" --max-records=50000
npm run audit:common-voice --prefix 1 -- --input-dir="D:\\MotorLiterario-Corpus\\common-voice"
```

El importador crea un JSONL y un resumen auditables por idioma, además de un recibo batch agregado. El resumen y los registros individuales preservan `sourceDatasetId` y `sourceDatasetUrl`; el auditor comprueba que coincidan.

## Privacidad, licencias y límites

- Solo se importa la partición `train` de Common Voice Scripted Speech 27.0 con licencia CC0-1.0.
- No se descarga ni almacena audio, IDs de hablante, rutas de clips ni datos demográficos.
- El manifiesto batch y los TSV pueden contener rutas locales y deben permanecer fuera de Git; el generador rechaza guardar el manifiesto dentro del repositorio.
- El importador batch rechaza escribir JSONL de entrenamiento en directorios versionables del repositorio; solo admite la carpeta ignorada `1/data/external-corpus/acquired/` o una raíz privada externa.
- Los JSONL, manifiestos de entrenamiento y perfiles permanecen en almacenamiento privado excluido del repositorio.
- El recibo batch contiene conteos, idiomas, IDs oficiales, URLs de fichas y hashes; no contiene frases ni rutas locales.
- El catálogo de 27 coincidencias significa metadatos encontrados, no paquetes descargados. No confundirlo con datos importados.
- Common Voice Scripted Speech es transcripción de habla leída; no representa por sí sola prosa literaria ni validación nativa del proyecto.
- La importación y las pruebas técnicas no convierten los datos en `gold` ni elevan DATA-30/RUNTIME-30/COMPRENSIÓN-30 a completos.

## Integración con el entrenamiento privado

La identidad `sourceDatasetId`/`sourceDatasetUrl` se conserva en cada registro importado y en el resumen auditado. Al construir el manifiesto combinado Tatoeba + Common Voice, esos dos campos se trasladan a la entrada Common Voice. El lector streaming los compara con cada registro, junto con release, locale, licencia y SHA-256 del TSV original. Un ID divergente bloquea la lectura antes de entrenar.

La prueba `tests/common-voice-batch-training-integration.test.mjs` ejecuta el recorrido con fixtures: adquiere y audita Tatoeba para los 30 idiomas, importa Tamil y Urdu por lote, reutiliza el corpus Tatoeba local sin una segunda llamada de red, crea el manifiesto combinado, verifica los 32 registros por streaming y entrena el perfil estadístico. Comprueba que el modelo no almacena frases ni cadenas de n-gramas y que la procedencia de los paquetes queda registrada en el manifiesto. Las frases de esta prueba son fixtures; no incrementan el contador de descargas/paquetes Common Voice reales.

## Protección de rutas privadas y enlaces simbólicos

La ingesta valida tanto la ruta declarada como su ruta física resuelta (`realpath`). Un manifiesto o TSV debe quedar fuera del repositorio o bajo `1/data/external-corpus/acquired/`; una ruta externa que sea un enlace simbólico hacia un archivo versionable se rechaza. La salida se resuelve físicamente antes de crear los JSONL y también se rechaza si apunta a una carpeta versionable. El generador de plantillas aplica la misma barrera a la carpeta de destino.

La prueba de seguridad en `tests/common-voice-batch-import.test.mjs` cubre un TSV enlazado a `1/package.json` y una carpeta de salida enlazada a la raíz versionable. Si el sistema de archivos de un host no permite crear symlinks, esa prueba se marca como omitida con la causa; las demás pruebas de bloqueo de rutas siguen ejecutándose.

El lector de manifiestos del entrenamiento también coteja `sourceDatasetId` y `sourceDatasetUrl` contra la lista oficial `common-voice-v27-availability.json` antes de verificar archivos y permitir el streaming. Además, cada registro debe repetir exactamente el ID/URL de la entrada correspondiente. Las pruebas `external-training-reader.test.mjs` fuerzan un ID de otro idioma en el manifiesto y otro en el registro (recalculando el SHA-256 del JSONL); ambos casos deben bloquearse.

Validación aislada de esta cadena — workflow [#47041929338](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47041929338): **success**. Incluye las suites de importación, generación de manifiesto, privacidad, entrenamiento y lector streaming, además de la comprobación de los CLIs. No descarga paquetes Common Voice reales.


## CI específico del flujo de procedencia — 2026-12-03

Workflow [#47041929338](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47041929338): **success**. Ejecutó importación de transcripciones, batch, generador de manifiesto, test batch-a-entrenamiento y la regresión del lector streaming; comprobó los dos CLIs. Las pruebas usan TSV sintéticos y no incrementan paquetes descargados ni corpus real.

## Verificación añadida

`tests/common-voice-batch-import.test.mjs` cubre importación multilingüe con fixtures, validación del catálogo/IDs/locales exactos, rechazo de paquetes regionales no autorizados, duplicados y argumentos. Las pruebas usan TSV sintéticos: no incrementan los contadores de paquetes o registros reales descargados.

La suite completa se ejecuta en local con `npm run verify:common-voice-import --prefix 1`. El workflow Windows también prueba el parámetro `-CommonVoiceManifest` mediante un `npm` simulado; no descarga paquetes ni guarda transcripciones.

## DATA-172 — recuperación comprobada de una importación batch parcial (2026-12-03)

La suite batch ahora prueba el caso de dos idiomas en el que Tamil importa correctamente y el TSV Urdu tiene una cabecera inválida. El importador deja un recibo explícito `partial`, conserva la salida completa de Tamil y no crea JSONL ni resumen para Urdu. El recibo no incluye transcripciones, identificadores de hablante ni rutas locales.

Después de corregir el TSV Urdu, la misma ejecución se repite de forma explícita con `--overwrite`. La prueba verifica que el recibo final pasa a `acquired`, incluye ambos idiomas y que los dos JSONL contienen una fila íntegra. Así queda cubierto el ciclo de recuperación sin presentar el resultado parcial como éxito completo.

Esta prueba usa fixtures sintéticos y no cambia la contabilidad de Common Voice: los paquetes oficiales y sus transcripciones reales siguen requiriendo descarga e importación privadas por parte del propietario.

### CI de recuperación parcial y reintento — DATA-172

Workflow dedicado Common Voice [#47053611697](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47053611697): **success**. Pasaron las 28 pruebas de importación, batch, manifiesto, privacidad y procedencia, así como las 7 pruebas de lector externo. La nueva prueba fuerza un TSV Urdu con cabecera incompleta después de una importación Tamil válida, confirma recibo parcial sin archivos Urdu incompletos y reejecuta con `--overwrite` después de reparar el TSV; el recibo final queda `acquired` con ambos idiomas.

La suite general de Área 1 en [#47053611689](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47053611689) también terminó **success**: build/type-check y **1.898/1.898 pruebas, 0 fallos**, benchmark aprobado. Son fixtures de integración y recuperación; no incrementan las descargas ni los registros reales de Common Voice.


## Normalización de flags duplicados — 2026-12-03

Los tres CLIs de Common Voice (importación individual, importación por lote y creación de manifiesto) ahora rechazan una segunda aparición de `--overwrite`, igual que ya rechazan opciones con valor duplicadas. El reemplazo debe ser una decisión explícita única, no una repetición accidental de flags. Cada CLI tiene una regresión específica para este caso.


## Prueba aislada de la raíz privada — corrección de integración 2026-12-03

La regresión de symlink de la raíz `acquired/` se ejecuta ahora contra una estructura de repositorio temporal y controlada. Ya no crea ni elimina un enlace en la carpeta `1/data/external-corpus/acquired` del checkout que comparten otros tests. El helper físico recibe raíces explícitas solo para probar el mismo algoritmo en la estructura aislada; la importación de producción continúa llamándolo con las rutas fijas del repositorio. Esto evita interferencias entre workers paralelos sin relajar el bloqueo de destinos versionables.


## Validación de flags y aislamiento del checkout — 2026-12-03

El importador individual, el importador por lotes y el generador de manifiesto rechazan una repetición de `--overwrite`; cada CLI tiene una prueba independiente. La prueba de la raíz privada `acquired/` usa un repositorio temporal en lugar de modificar una ruta global del checkout, para no competir con importaciones paralelas.

CI Common Voice [#47067350239](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47067350239): **32/32 pruebas PASS**, 0 fallos; lector **7/7 PASS**. Integración [#47067350314](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47067350314): **success**, suites de las tres áreas y contratos 23/23.


## Permisos del manifiesto de entrada — 2026-12-03

El generador crea cada directorio nuevo del manifiesto con modo POSIX `0700` y escribe el manifiesto/temporal con modo `0600`. No cambia los permisos de directorios preexistentes. En Windows, los bits POSIX no representan las ACL completas: el archivo hereda las ACL de su carpeta, que el propietario debe mantener limitada a su usuario. La prueba verifica estos modos en POSIX y se omite explícitamente en Windows.


### Refinamiento de creación de directorios
La creación privada se hace ahora nivel a nivel: cada componente nuevo recibe `0700`; los componentes que ya existían no se chmod-ean. Antes de crear se resuelve el ancestro físico y se rechaza una ruta que vaya a terminar dentro del repositorio; después se vuelve a comprobar el destino físico. La prueba cubre ambos niveles anidados y conserva exactamente el modo de una carpeta preexistente.


## Protección física del directorio del manifiesto — 2026-12-03

La plantilla valida el destino físico antes de crear cada nivel. Si la ruta externa se encuentra bajo un symlink/junction que resuelve a `1/docs` u otra carpeta versionable, la escritura se rechaza antes de crear el manifiesto. La prueba usa un alias temporal hacia `1/docs` y confirma que no aparece ningún archivo allí.
