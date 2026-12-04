# Common Voice 27.0 — ingreso de solo transcripciones desde TAR.GZ

> **HISTÓRICO / SUPLANTADO — NO EJECUTAR:** esta ficha describe un pipeline, adquisición, auditoría o importación anterior de material lingüístico externo. La política vigente `OWNER-COPYRIGHT-REFERENCE-ONLY-2026-12-03` permite solo consulta lícita como referencia para desarrollo independiente; no autoriza copiar/descargar, importar, procesar, probar con texto externo, entrenar, redistribuir ni integrar esos materiales. No reutilizar corpus, perfiles o resultados históricos. Consultar [PROJECT_PERMISSIONS.md](../../PROJECT_PERMISSIONS.md) y [AGENTS.md](../../AGENTS.md).


> **HISTÓRICO / SUPLANTADO — NO EJECUTAR:** este documento describe una adquisición, importación o entrenamiento externo anterior. La política vigente permite únicamente consulta lícita como referencia para desarrollo independiente; no autoriza descarga/copia, importación, entrenamiento, redistribución ni incorporación al producto. Consultar [PROJECT_PERMISSIONS.md](../../PROJECT_PERMISSIONS.md) y [AGENTS.md](../../AGENTS.md).


## Qué resuelve

El lector admite paquetes comprimidos de hasta **120 GiB**, una expansión TAR total de hasta **256 GiB**, `train.tsv` de hasta **2 GiB** y hasta **1.000.000** de textos admitidos. Los límites se dimensionaron para poder manejar paquetes grandes del release (incluido el paquete inglés indicado en el catálogo) sin cargar el archivo completo en memoria.

Los paquetes oficiales de Mozilla Data Collective se publican como archivos de dataset; el importador local existente recibía `train.tsv` o `train.tsv.gz`, no el paquete `.tar.gz` completo. Este adaptador acepta el archivo oficial descargado por el propietario, transmite el TAR.GZ en streaming, extrae únicamente el miembro `train.tsv`, importa las transcripciones mediante el importador ya auditado y elimina el TSV temporal en un bloque `finally`.

## Política aplicada

- Solo se admite Scripted Speech **27.0**, licencia **CC0-1.0**, ID de dataset y locale exactos presentes en `data/external-corpus/common-voice-v27-availability.json`.
- Solo se lee el miembro regular `train.tsv`. `dev.tsv`, `test.tsv`, `validated.tsv`, `invalidated.tsv`, `other.tsv`, clips MP3 y cualquier otro miembro se saltan sin extracción.
- El adaptador rechaza rutas TAR absolutas, traversal, enlaces llamados `train.tsv`, duplicados de `train.tsv`, cabeceras con checksum incorrecto, archivos truncados y tamaños fuera de límite.
- El TSV solo vive en una carpeta temporal privada; se borra después de importar o al fallar. El proceso guarda junto al lote privado un recibo de procedencia con el nombre base del archivo original, sus bytes y SHA-256, el SHA-256 del `train.tsv` extraído y el hash del JSONL importado; no guarda la ruta de origen ni copia el TAR.GZ. El importador descarta client_id, rutas de clips, audio y campos demográficos; el corpus resultante conserva únicamente los textos admitidos, licencia y procedencia exigidas.
- No se descarga ni solicita audio desde el portal en este adaptador, no se conserva el archivo fuente y no se re-publica el paquete.

## Requisito de acceso al portal

Mozilla Data Collective requiere que el titular del acceso complete el perfil, acepte los términos de uso del dataset y realice la descarga desde el portal. La API de descargas también requiere una clave y que los requisitos de acceso ya estén satisfechos. Este repositorio no contiene ni solicita esa clave; el archivo TAR.GZ debe ser descargado legítimamente por el propietario y mantenerse fuera de Git.

## Uso

Para Tamil:

```sh
npm run import:common-voice-archive -- --archive="RUTA\common_voice_ta_27.0.tar.gz" --language=ta --locale=ta --release=27.0 --license=CC0-1.0 --dataset-id=cmu5x7cbc00dqo1071wdidlpf --output-dir="RUTA_PRIVADA"
```

Para Urdu:

```sh
npm run import:common-voice-archive -- --archive="RUTA\common_voice_ur_27.0.tar.gz" --language=ur --locale=ur --release=27.0 --license=CC0-1.0 --dataset-id=cmu5x1w3400cyo107st8cgsoq --output-dir="RUTA_PRIVADA"
```

Se pueden limitar las filas importadas con `--max-records=1000000` (valor predeterminado y máximo actual). La salida muestra conteos, hashes y rutas de salida; nunca imprime textos de las transcripciones. El archivo de entrenamiento JSONL y su recibo se escriben en la carpeta privada `data/external-corpus/acquired/common-voice` o en otra ruta privada aprobada por el importador.

## Pruebas

```sh
npm run verify:common-voice-archive
npm run verify:common-voice-import
```

Las pruebas generan TAR.GZ sintéticos y verifican extracción exclusiva de train, rechazo de duplicados/traversal/ausencia de train, hashes, borrado del TSV temporal y descarte de audio, speaker IDs, rutas y demografía.

## Lo que no demuestra

Tener este adaptador no significa que los archivos Tamil/Urdu estén descargados. El contador Common Voice incorporado sigue siendo cero hasta que el propietario facilite las descargas legales y se complete el importador. Tampoco certifica el corpus como gold literario, ni prueba aceptación lingüística, ni entrena un modelo neuronal. Common Voice es material de voz/ASR; sus transcripciones son evidencia de lenguaje hablado y deben conservar esa etiqueta de dominio.

## Límites de entrada y expansión

El lector mantiene un flujo de memoria acotado: no carga el archivo completo, solo conserva los búferes de lectura y el TSV privado de entrenamiento. Rechaza miembros individuales mayores de 32 GiB, más de 2.000.000 de miembros y cualquier expansión por encima de 256 GiB. El importador retiene como máximo 1.000.000 de textos deduplicados por ejecución; el resumen debe revisarse para saber si `rowsBeyondLimit` es mayor que cero.
