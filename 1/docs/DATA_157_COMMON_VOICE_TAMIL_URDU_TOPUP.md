# DATA-157 — ampliación CC0 de Tamil y Urdu con Common Voice 27.0

> **HISTÓRICO / SUPLANTADO — NO EJECUTAR:** esta ficha registra una operación, adquisición, auditoría, métrica o procedimiento anterior para material externo. La política `OWNER-COPYRIGHT-REFERENCE-ONLY-2026-12-03` fue una restricción histórica y quedó supersedida como prohibición general por la autorización transversal de [PROJECT_PERMISSIONS.md](../../PROJECT_PERMISSIONS.md) del 2026-12-06. Esta ficha registra una exploración anterior; no habilita automáticamente Common Voice ni modifica las restricciones específicas de entrenamiento RUNTIME-30. Los archivos y cifras históricas no son corpus activo ni recursos reutilizables. Consultar [PROJECT_PERMISSIONS.md](../../PROJECT_PERMISSIONS.md) y [AGENTS.md](../../AGENTS.md).


**Área:** Carpeta 1  
**Rama:** `main`  
**Fecha:** 2026-12-03  
**Estado:** importación local implementada en el lanzador; paquetes aún no adquiridos/importados por el propietario.

## Punto de partida

El ensayo Tatoeba [DATA-138](DATA_138_TATOEBA_4000_PER_LANGUAGE_E2E.md) terminó con 115.414 registros y cobertura 30/30. Dos idiomas quedaron por debajo del máximo solicitado:

- Tamil (`ta`): 574 filas Tatoeba.
- Urdu (`ur`): 2.840 filas Tatoeba.

## Paquetes oficiales identificados

| Idioma | Locale | Dataset ID | Tamaño publicado | Clips de train informados |
|---|---|---|---:|---:|
| Tamil | `ta` | `cmu5x7cbc00dqo1071wdidlpf` | 8,58 GB | 46.529 |
| Urdu | `ur` | `cmu5x1w3400cyo107st8cgsoq` | 5,79 GB | 7.306 |

Fichas del Mozilla Data Collective:
- [Common Voice Scripted Speech 27.0 — Tamil](https://mozilladatacollective.com/datasets/cmu5x7cbc00dqo1071wdidlpf)
- [Common Voice Scripted Speech 27.0 — Urdu](https://mozilladatacollective.com/datasets/cmu5x1w3400cyo107st8cgsoq)

Ambas fichas declaran release 27.0, locale exacto, tarea ASR y licencia CC0-1.0. El tamaño publicado corresponde al paquete completo, que incluye audio; el proyecto solo lee el TSV.

## Importación local

1. El propietario debe acceder al portal oficial, aceptar las condiciones y descargar los paquetes exactos.
2. Extraer únicamente `train.tsv` o `train.tsv.gz` de cada paquete.
3. Ejecutar desde la raíz del repositorio:

```powershell
powershell -ExecutionPolicy Bypass -File .\1\scripts\prepare-private-training-data.ps1 -CommonVoiceTamilTrainTsv "D:\CV27\ta\train.tsv" -CommonVoiceUrduTrainTsv "D:\CV27\ur\train.tsv"
```

También se puede importar un solo idioma. El límite de importación de cada paquete se controla con `-CommonVoiceMaxRecords` (predeterminado 50.000). Si se usa `-OutputRoot`, los datos Common Voice se escriben en la subcarpeta `common-voice` de esa raíz.

El lanzador llama al importador existente, que confirma release 27.0, CC0-1.0 y locale (`ta`/ `ur`), lee solo la partición train, deduplica textos y filtra entradas inseguras. Después, el pipeline de preparación construye un único manifiesto privado con Tatoeba y Common Voice, audita ambas fuentes, verifica recuento/SHA-256 y entrena el perfil combinado.

No pasar rutas TSV junto con `-Resume`: importar cada paquete una vez. Si una ejecución de Tatoeba se interrumpe, reanudar después sin volver a especificar las rutas TSV. `-Overwrite` reemplaza expresamente el JSONL y manifiesto de una importación existente.

## Privacidad y condiciones

- No se importan MP3, audio, `client_id`, rutas de clips, edad, género, acento ni otros datos demográficos.
- El importador no intenta identificar ni vincular hablantes.
- No se importan particiones dev/test; el flujo actual acepta solo train.tsv.
- Los paquetes no deben re-alojarse ni redistribuirse. La descarga no se automatiza ni sortea la autenticación de Mozilla.
- Common Voice contiene transcripciones de habla leída. No equivale a literatura, narrativa espontánea o gold humano.
- Los archivos importados, manifiestos e informes permanecen en almacenamiento privado excluido de Git.

## Contabilidad actual

- Common Voice Tamil descargado por el proyecto: 0.
- Common Voice Urdu descargado por el proyecto: 0.
- Registros Common Voice importados/auditados/entrenados: 0.
- El lote Tatoeba DATA-138 sigue contabilizado en su propio resultado: 115.414 filas, 30/30.
- El contador Common Voice solo aumentará cuando el propietario importe los TSV locales y la auditoría complete sin incidencias.

No se deben usar las cifras de clips o frases de las fichas oficiales como si fueran filas aceptadas por el proyecto. El número final depende de duplicados, filtros de seguridad y el límite configurado.


## Validación del importador Tamil/Urdu — DATA-158

Workflow [Área 1 #47035344069](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47035344069): **success** el 2026-12-03. Type-check/build, suite de **1.781/1.781 pruebas**, auditoría de los 30 paquetes propios, verificación de muestras y preflight pasaron. Las pruebas nuevas comprueban los locales exactos `ta`/`ur`, códigos de salida `tam`/`urd`, licencia CC0-1.0, hashes del TSV y descarte de speaker IDs/rutas MP3/demografía; la auditoría conjunta de ambos fixtures devuelve 0 incidencias y no imprime las oraciones.

Esta evidencia es una prueba sintética de importación/auditoría, no una descarga real de los paquetes Mozilla. La contabilidad real sigue siendo cero hasta que el propietario descargue los dos paquetes oficiales, extraiga `train.tsv` y ejecute el lanzador local.


## Integración de ambas fuentes hasta el perfil — DATA-159

Workflow Área 1 [#47035668966](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47035668966): **success** el 2026-12-03. Type-check/build, suite **1.782/1.782 pruebas**, auditoría de paquetes propios, verificación de muestras y preflight pasaron.

La prueba end-to-end creó TSV sintéticos con la estructura oficial `ta/train.tsv` y `ur/train.tsv`, importó dos filas CC0 y ejecutó el pipeline completo con una fila Tatoeba sintética para cada uno de los 30 idiomas. Resultado: manifiesto train-only de **32 filas**, lector de 32 filas verificadas, auditoría de calidad de 32 filas y entrenador que usó las mismas 32. Desglose del entrenamiento: 30 Tatoeba + 2 Common Voice; Tamil y Urdu conservan ambos identificadores de fuente dentro de sus perfiles. El manifiesto y el modelo no contienen las transcripciones de prueba.

Esta prueba confirma la integración técnica de las dos fuentes hasta el perfil, pero usa fixtures sintéticos: no descarga paquetes reales ni cambia la contabilidad de Common Voice, que permanece en 0 hasta la importación local del propietario.


## CI de integración de la revisión Common Voice — 2026-12-03

Área 1 [#47035668966](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47035668966) terminó `success`: type-check/build, **1.782/1.782 PASS**, auditorías y preflight. Incluye una prueba end-to-end con TSV sintéticos Tamil/Urdu CC0, 30 filas Tatoeba sintéticas, manifiesto de 32 filas, lector de 32, DATA-147 de 32 y perfil de 32; preserva las fuentes por idioma y no serializa las oraciones de fixture. La integración cruzada [#47035852157](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47035852157) también terminó `success` con builds, auditorías, suites de las tres áreas e integración real.

Esta validación no cambia la contabilidad: los paquetes oficiales siguen sin descargarse y el corpus Common Voice real incorporado permanece en cero hasta la importación local del propietario.


## DATA-160 — top-up Common Voice sin re-descargar Tatoeba

Tras una primera adquisición completa 30/30 de Tatoeba en el root privado, se puede importar Tamil/Urdu y reentrenar usando `-ReuseExistingTatoeba`. El lanzador vuelve a auditar los archivos Tatoeba ya guardados y verifica el resumen, 30 conteos y hashes; no llama a la API ni elimina los archivos existentes. Comando: el del apartado DATA-153 con `-ReuseExistingTatoeba` añadido. Si el manifiesto o el perfil del mismo día ya existen, la reutilización reemplaza los artefactos de salida; el corpus Tatoeba permanece intacto. Para reanudar una adquisición parcial, usar `-Resume` por separado y no usar el modo de reutilización.


Para importar los TSV nuevos sobre el Tatoeba ya persistido y evitar una segunda descarga, usar `-ReuseExistingTatoeba`. El modo reaudita 30/30 archivos/conteos/hashes y no llama a la API. Detalles y límites: [DATA-160](DATA_160_TATOEBA_REUSE_FOR_LOCAL_TOPUPS.md).

## Lanzador local con selección dirigida — DATA-168 (2026-12-03)

El lanzador PowerShell ahora acepta `-Languages "ta,ur"` y valida la lista contra el catálogo Tatoeba registrado antes de ejecutar npm. `all` sigue siendo el valor predeterminado. Se rechazan códigos vacíos, duplicados, mal formados o desconocidos; el workflow Windows comprueba estas condiciones y que las rutas con espacios se transmiten intactas.

Para descargar/importar Common Voice en una raíz privada y limitar el trabajo Tatoeba a Tamil/Urdu:

```powershell
.\1\scripts\prepare-private-training-data.ps1 `
  -Languages "ta,ur" `
  -MaxPerLanguage 4000 `
  -OutputRoot "D:\MotorLiterario-Corpus-ta-ur" `
  -CommonVoiceTamilTrainTsv "D:\CV27\ta\train.tsv" `
  -CommonVoiceUrduTrainTsv "D:\CV27\ur\train.tsv"
```

El workflow de Windows [#47051644426](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47051644426) pasó: dry-run sin adquisición real, forwarding de los argumentos Common Voice Tamil/Urdu, forwarding de manifiesto batch, rechazo de raíces dentro del repositorio y rechazo de selecciones de idioma inválidas. La ejecución real de Tatoeba [#47051331615](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47051331615) obtuvo 574 Tamil y 2.840 Urdu (3.414 en total), auditó el lote sin incidencias y entrenó perfiles estadísticos sobre las mismas filas verificadas. Esos archivos y perfiles estuvieron únicamente en el runner temporal; no cuentan como persistencia local.

Antes de ejecutar la orden de arriba, el propietario debe obtener los paquetes oficiales manualmente desde las fichas Mozilla, comprobar el release 27.0, locale exacto y licencia CC0-1.0 y extraer solo `train.tsv`. No subir paquetes, TSV, corpus, manifiestos ni perfiles privados al repositorio.
