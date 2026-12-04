# Mozilla Common Voice — importación de transcripciones de entrenamiento

> **HISTÓRICO / SUPLANTADO — NO EJECUTAR:** esta ficha describe un pipeline, adquisición, auditoría o importación anterior de material lingüístico externo. La política vigente `OWNER-COPYRIGHT-REFERENCE-ONLY-2026-12-03` permite solo consulta lícita como referencia para desarrollo independiente; no autoriza copiar/descargar, importar, procesar, probar con texto externo, entrenar, redistribuir ni integrar esos materiales. No reutilizar corpus, perfiles o resultados históricos. Consultar [PROJECT_PERMISSIONS.md](../../PROJECT_PERMISSIONS.md) y [AGENTS.md](../../AGENTS.md).


> **HISTÓRICO / SUPLANTADO — NO EJECUTAR:** este documento describe una adquisición, importación o entrenamiento externo anterior. La política vigente permite únicamente consulta lícita como referencia para desarrollo independiente; no autoriza descarga/copia, importación, entrenamiento, redistribución ni incorporación al producto. Consultar [PROJECT_PERMISSIONS.md](../../PROJECT_PERMISSIONS.md) y [AGENTS.md](../../AGENTS.md).


**Área:** 1 — corpus externos, separado del contenido propio  
**Release objetivo:** Scripted Speech 27.0  
**Licencia admitida:** CC0-1.0, previa verificación del paquete exacto  
**Estado:** importador implementado y probado con fixtures; no se ha adquirido todavía un paquete real.

## 1. Qué se incorpora

Se utiliza únicamente el texto transcrito de la partición de entrenamiento `train.tsv` o `train.tsv.gz`. Los registros quedan marcados como datos externos de entrenamiento de lenguaje hablado, no como prosa literaria ni como ejemplos originales del proyecto.

El importador no incluye:
- archivos MP3 ni rutas/nombres de clips;
- identificadores `client_id` o cualquier ID de hablante;
- edad, género, acento, variante personal ni otros metadatos demográficos;
- particiones `dev`, `test`, `validated`, `invalidated` u `other`.

El lector comprueba que existe el campo `client_id` para reconocer el esquema esperado, pero lo descarta en memoria y nunca lo serializa. No se intenta identificar, vincular o perfilar a ninguna persona.

## 2. Procedencia, release y licencia

La documentación de Common Voice indica que los datasets de idioma tienen licencia CC0, que los paquetes actuales se descargan exclusivamente desde Mozilla Data Collective y que debe comprobarse una posible licencia distinta de los paquetes de dominio específico. Antes de importar, verificar en la ficha de descarga:

1. Nombre exacto: **Common Voice Scripted Speech**.
2. Release: **27.0**.
3. Locale exacto que se asignará al idioma del proyecto.
4. Licencia: **CC0-1.0**.
5. Que el archivo entregado sea la partición `train.tsv` o `train.tsv.gz`.

Fuentes oficiales:
- Documentación de datasets: https://common-voice.github.io/common-voice-docs/en/datasets/
- Derechos y licencia: https://common-voice.github.io/common-voice-docs/en/datasets/data-rights/
- Plataforma de descarga: https://mozilladatacollective.com/

La documentación de Mozilla prohíbe intentar determinar la identidad de los hablantes. Este importador reduce aún más los datos retenidos: no conserva IDs de hablantes, metadatos demográficos, identificadores de clip ni audio.

## 3. Comandos

Después de descargar y extraer el paquete desde Mozilla Data Collective:

```bash
npm install --prefix 1 --no-audit --no-fund
npm run import:common-voice --prefix 1 -- --input="RUTA/train.tsv" --language=es --locale=es --release=27.0 --license=CC0-1.0
npm run import:common-voice --prefix 1 -- --input="RUTA/train.tsv.gz" --language=no --locale=nb --release=27.0 --license=CC0-1.0
npm run verify:common-voice-import --prefix 1
```

Parámetros (release, licencia y locale se confirman de forma obligatoria):
- `--input`: ruta a `train.tsv` o `train.tsv.gz`.
- `--language`: código base del idioma del catálogo del proyecto.
- `--locale`: locale exacto del paquete descargado, por ejemplo `es`, `pt-BR` o `nb` cuando se haya verificado en la ficha.
- `--release=27.0` y `--license=CC0-1.0`: son obligatorios y deben confirmarse en la ficha del paquete descargado; no se aceptan otros releases/licencias.
- `--max-records=50000`: límite de seguridad configurable hasta 250.000 filas.
- `--overwrite`: reemplaza de forma expresa un JSONL/manifiesto previo del mismo locale y fecha.

La descarga desde Mozilla Data Collective requiere el flujo de acceso de esa plataforma; no se automatiza ni se sortea la autenticación. El importador trabaja sobre el archivo local elegido por el operador.

El índice de paquetes verificados está en `data/external-corpus/common-voice-v27-availability.json`. En la revisión del 2 de diciembre de 2026 se confirmaron **12 paquetes** que coinciden con idiomas del catálogo de 30: inglés, portugués, urdu, árabe, japonés, italiano, ruso, checo, tamil, persa, tailandés y hebreo. Los otros 18 están marcados como no verificados en esta revisión, no como inexistentes.

Los tamaños mostrados son los archivos completos publicados, que incluyen audio: van desde 143.78 MB (hebreo) hasta 88.43 GB (inglés). El importador solo lee el TSV, pero el paquete de origen puede ser grande y requiere espacio/descarga antes de extraer el TSV. No se han descargado esos 12 paquetes por el mero hecho de catalogarlos.

## 4. Validación y privacidad

El importador comprueba:
- cabeceras requeridas, columnas consistentes y sintaxis TSV;
- locale declarado compatible con el idioma base solicitado;
- texto no vacío, límites de longitud, controles, correo y URL;
- duplicados exactos mediante SHA-256;
- partición train explícita por el nombre obligatorio del archivo;
- integridad de la entrada mediante SHA-256 del archivo completo.

Cada registro incluye idioma/locale, release, procedencia, línea fuente, licencia CC0, SHA-256 del texto, finalidad `model-training-only` y `split=train`. El manifiesto resume filas aceptadas/omitidas, bytes y digest del archivo fuente. La salida no contiene el texto de otras filas ni metadatos de hablantes.

Los duplicados se descartan dentro del archivo importado; la deduplicación global entre releases y entre Tatoeba/Common Voice se mantiene como paso separado para no colapsar registros sin trazabilidad.

## 5. Destino y contadores

Los datos se guardan en:

`1/data/external-corpus/acquired/common-voice/`

El directorio padre `acquired/` está excluido de Git. No subir los TSV ni sus transcripciones completas al repositorio.

No declarar cobertura de un idioma por tener un mapeo en el registro. Solo un manifiesto de adquisición local auditado puede aumentar el contador de datos adquiridos. El estado de este commit es: importador y pruebas implementados; **0 paquetes Common Voice reales adquiridos por este cambio**.

Los registros pertenecen a un corpus externo train-only. No se mezclan con los paquetes propios, development, validation, test ni gold. La licencia CC0 permite reutilizar el contenido, pero no transforma las transcripciones comunitarias en texto original del proyecto.

## 6. Límite funcional

Este paquete es transcripción de habla leída. Aporta vocabulario y formas de lenguaje oral/leído en voz alta, pero no equivale a una colección representativa de novelas, narrativa espontánea, dialectos completos ni corpus equilibrado de géneros. No prueba calidad lingüística humana del motor ni certifica que los 30 idiomas tengan cobertura.

Este importador prepara únicamente el corpus Common Voice; por sí solo no entrena un perfil. Sus JSONL y manifiestos locales se incorporan al pipeline combinado `prepare:and-train:external-profiles`, que vuelve a auditar Tatoeba y Common Voice, verifica el manifiesto y entrena un perfil estadístico de n-gramas. El pipeline ya pasó una E2E real con 115.414 filas Tatoeba en 30 idiomas (DATA-138); Common Voice todavía no se ha descargado/importado y sus filas siguen en cero. Para el top-up de Tamil/Urdu y los parámetros del lanzador, consulte [DATA-157](DATA_157_COMMON_VOICE_TAMIL_URDU_TOPUP.md).


## DATA-157 — ampliación de tamil y urdu con paquetes oficiales 27.0

El lote Tatoeba del 2026-12-03 tuvo 574 filas para tamil y 2.840 para urdu. Para complementar, el catálogo incluye los paquetes oficiales CC0:
- Tamil `ta`: [ficha](https://mozilladatacollective.com/datasets/cmu5x7cbc00dqo1071wdidlpf), ID `cmu5x7cbc00dqo1071wdidlpf`, 8,58 GB publicados, 46.529 clips train declarados en el datasheet.
- Urdu `ur`: [ficha](https://mozilladatacollective.com/datasets/cmu5x1w3400cyo107st8cgsoq), ID `cmu5x1w3400cyo107st8cgsoq`, 5,79 GB publicados, 7.306 clips train declarados.

Después de descargar desde Mozilla Data Collective y extraer `train.tsv` o `train.tsv.gz`, el lanzador PowerShell importa las particiones antes de ejecutar el pipeline combinado:

```powershell
powershell -ExecutionPolicy Bypass -File .\1\scripts\prepare-private-training-data.ps1 -CommonVoiceTamilTrainTsv 'D:\CV27\ta\train.tsv' -CommonVoiceUrduTrainTsv 'D:\CV27\ur\train.tsv'
```

Se puede pasar solo una ruta. `-CommonVoiceMaxRecords` controla el máximo de filas por paquete (predeterminado 50.000); `-Overwrite` reemplaza expresamente importaciones locales existentes. No combinar rutas nuevas TSV con `-Resume`; primero importa los TSV una sola vez y luego reanuda sin repetir rutas. Con `-OutputRoot`, los datos Common Voice se guardan en `<OutputRoot>\common-voice`.

El importador vuelve a validar locale, release y CC0-1.0, aplica deduplicación/filtros y descarta IDs de hablantes, rutas, audio y demografía. El pipeline posterior vuelve a auditar Tatoeba y Common Voice, construye manifiesto combinado, lee todas las filas verificadas y entrena un perfil común. Las cifras publicadas por Mozilla son metadatos del paquete; la cifra real del proyecto solo se actualizará después de una importación local que pase la auditoría.

Los paquetes son grandes (14,37 GB combinados según el tamaño publicado) y requieren espacio y acceso al portal oficial. No se automatiza autenticación. Los datasets no deben ser re-alojados ni redistribuidos. Common Voice es habla leída y no sustituye literatura, corpus equilibrado o gold humano. Hasta importar los TSV, el contador Common Voice del proyecto sigue siendo 0.
