# Tatoeba — adquisición y auditoría de corpus externos para entrenamiento

> **HISTÓRICO / SUPLANTADO — NO EJECUTAR:** este documento describe una adquisición, importación o entrenamiento externo anterior. La política `reference-only` descrita en esta ficha fue una restricción histórica y quedó supersedida como prohibición general por [PROJECT_PERMISSIONS.md](../../PROJECT_PERMISSIONS.md) el 2026-12-06. Esta ficha conserva un registro de ejecución anterior; cualquier nueva ejecución RUNTIME-30 debe cumplir su allowlist y controles específicos vigentes. Consultar [PROJECT_PERMISSIONS.md](../../PROJECT_PERMISSIONS.md) y [AGENTS.md](../../AGENTS.md).


**Área:** 1 — Ingesta y datos lingüísticos  
**Estado:** herramientas implementadas; adquisición real y entrenamiento del modelo todavía no demostrados  
**Fecha:** 2026-12-02  
**Rama de integración:** `main`

## 1. Alcance autorizado

El propietario autorizó el uso de corpus lingüísticos externos exclusivamente como datos de entrenamiento. Esta autorización no incluye código fuente, librerías, frameworks, SDK, pesos de modelos preentrenados, servicios externos de inferencia ni dependencias funcionales de terceros.

El código del importador y del auditor es propio del proyecto. La procedencia de los datos se mantiene separada y no se deben describir los textos externos como contenido original del equipo.

## 2. Fuente habilitada

La fuente inicial es la API oficial estable v1 de Tatoeba:

- Endpoint: `https://api.tatoeba.org/v1/sentences`
- Licencias admitidas: `CC0 1.0` y `CC BY 2.0 FR`.
- Filtros: idioma exacto, licencia, oración aprobada, colaborador identificado, sin traducciones incluidas en esta descarga.
- Orden: creación más reciente primero; la paginación se sigue solo mediante URLs HTTPS del endpoint oficial.
- Audio: no incluido. Las grabaciones requieren revisión independiente de la licencia individual.

Se conserva por registro: ID y URL de origen, colaborador, texto literal, idioma/código ISO, licencia y URL de licencia, indicador y texto de atribución, fecha de captura, SHA-256, finalidad de entrenamiento y estado de revisión.

## 3. Comandos

Desde la raíz del repositorio:

```bash
npm install --prefix 1 --no-audit --no-fund
npm run acquire:tatoeba --prefix 1 -- --dry-run
npm run acquire:tatoeba --prefix 1 -- --languages=all --max-per-language=2000
npm run audit:tatoeba --prefix 1
npm run verify:tatoeba-intake --prefix 1
npm run verify:tatoeba-regression --prefix 1
```

La adquisición real usa la API de Tatoeba. El modo `--dry-run` solo verifica el catálogo y produce las consultas; no descarga texto.

Parámetros disponibles: `--languages=all|en,es,...`, `--max-per-language=N`, `--page-size=N`, `--delay-ms=N`, `--cc0-only`, `--output-dir=RUTA`, `--overwrite` y `--dry-run`.

## 4. Destino y protección

Los lotes se guardan localmente en:

`1/data/external-corpus/acquired/tatoeba/`

El directorio está excluido en `1/.gitignore`. No se deben incluir los JSONL descargados ni sus copias en commits, releases o artefactos públicos. El repositorio conserva el código, la documentación, los manifiestos y pruebas; no las copias del corpus.

## 5. Estados y cobertura

El importador informa por idioma el número aceptado, rechazado por filtro, páginas consultadas y errores. También registra el total de idiomas con datos, los idiomas sin datos y el porcentaje de cobertura dentro de la selección solicitada.

- `acquired`: hubo registros y todos los idiomas seleccionados obtuvieron datos, sin errores.
- `acquired-with-gaps`: hay datos, pero al menos un idioma seleccionado quedó sin registros.
- `partial-with-errors`: hubo errores de API o de adquisición.
- `empty`: no se obtuvo ningún registro.

Ningún idioma se considera cubierto por aparecer en el catálogo. La cobertura debe salir de registros recibidos y auditados.

La auditoría devuelve:
- `pass`: integridad correcta y cobertura de los 30 idiomas registrados;
- `pass-with-coverage-gaps`: integridad correcta, pero falta cobertura en uno o más idiomas;
- `blocked`: archivos ausentes, discrepancias de hashes/conteos, registros inválidos o ningún dato;
- `no-corpus-found`: todavía no existe adquisición local.

El informe no imprime frases, glosas ni fragmentos del corpus. Comprueba UTF-8, estructura JSONL, hashes de texto/archivo, licencia, atribución, mapeo de idioma, IDs duplicados y textos idénticos repetidos.

## 6. Separación de entrenamiento y evaluación

Los registros Tatoeba se marcan como `model-training-only` y `split=train`. No se reutilizan para validation/test; hacerlo contaminaría la evaluación. Las métricas de corpus propio, borradores asistidos por IA, datos externos, revisión humana y material gold se mantienen en contadores independientes.

Una auditoría correcta prueba integridad y trazabilidad del lote, no calidad lingüística, representatividad, privacidad completa ni aceptación humana.

## 7. Entrenamiento real: límite actual

La carpeta 1 incorpora adquisición, normalización y auditoría de los datos. No contiene todavía un entrenador de modelo multilingüe identificado por una arquitectura, objetivo de aprendizaje, tokenizer, configuración de parámetros, checkpoints y pruebas de evaluación. No se debe afirmar que el modelo fue entrenado por descargar o auditar un corpus.

El siguiente paso de entrenamiento requiere definir e implementar ese circuito de forma propia, compatible con el stack autorizado, sin introducir frameworks, pesos o servicios externos. Hasta entonces, los JSONL son datos de entrenamiento preparados y trazables, no un modelo entrenado.

## 8. Pruebas nuevas

`tests/tatoeba-corpus-regression.test.mjs` cubre:

1. Reintento de HTTP 429.
2. Paginación con filtros conservados y atribución de la URL real de la página.
3. Medición de cobertura sobre los 30 idiomas.
4. Estado `empty` cuando el origen no entrega registros.
5. Rechazo de texto alterado aunque se recalculase el hash del archivo JSONL.
6. Ausencia del texto original en el informe de auditoría.

La suite completa de Área 1 y su workflow independiente deben aprobarse antes de considerar aceptada la integración técnica.


## 9. Revalidación de disponibilidad — DATA-129 (2026-12-02)

El workflow [#47001114883](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47001114883) consultó una muestra por cada idioma objetivo, utilizando CC0 1.0 y CC BY 2.0 FR. Resultado: **30/30 idiomas, 30 registros temporales, cero errores, auditoría `pass` y cero incidencias**. La distribución fue 20 registros CC0 y 10 CC BY; persa (`fa`) llegó por el código individual `pes` con licencia CC BY 2.0 FR.

La corrección mantiene la distinción entre el código macro ISO `fas` del objetivo y el código individual Tatoeba `pes` para Persian/Western Farsi. No atribuye automáticamente cobertura de Dari ni de todas las variedades persas. La prueba automatizada ejecuta la misma función de selección de código que usa el importador.

El lote fue **temporal y de una muestra por idioma**: no se publicó en Git, no se subió como artefacto y no persistió tras el runner. No constituye corpus suficiente, revisión humana ni entrenamiento ejecutado. El siguiente ensayo acotado `[live-tatoeba-e2e]` comprobará hasta 100 registros por idioma a través de adquisición → auditoría → manifiesto → lector streaming, sin entrenar el modelo.


## 10. Validación end-to-end de 3.000 registros — DATA-130

El workflow [#47001787296](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47001787296) confirmó que la ruta real funciona con `--max-per-language=100`:

- Adquisición: 30 idiomas, 100 registros por idioma, 3.000 en total, sin errores.
- Auditoría: `pass`, 3.000 registros auditados, cero incidencias.
- Manifiesto: `ready`, 30 archivos, 3.000 registros, cobertura 30/30.
- Lectura: streaming `consumed`, 3.000 registros, 30 archivos y 3.272.900 bytes verificados.
- Integridad: SHA-256 del manifiesto y del lector idénticos: `c4ddb3c766dc4b77bb5b2656ddddcfa2afab7d86774263adc92ac074e1e55a9e`.
- Licencias recibidas: 956 CC0 1.0 y 2.044 CC BY 2.0 FR.
- Distribución: exactamente 100 registros para cada uno de los 30 códigos base; `fa` consultado vía `pes`.

La adquisición, auditoría, manifiesto y lectura se ejecutaron en almacenamiento temporal privado; no se publicaron corpus ni artefactos en GitHub Actions. Esto es una validación E2E de preparación de datos, no persistencia final, ni entrenamiento del modelo, ni aprobación humana de los registros. La separación `train-only` se conserva y la evaluación posterior requiere datos independientes.


## 11. Preparación local privada en una sola orden — DATA-131

Para que el corpus adquirido no dependa de un runner temporal, se añadió el orquestador propio `scripts/prepare-private-external-training-data.mjs`, registrado como `npm run prepare:external-training-data`.

Ejecución predeterminada desde la raíz del repositorio:

```bash
npm run prepare:external-training-data --prefix 1 -- --languages=all --max-per-language=2000
```

El comando realiza, en orden:

1. Consulta Tatoeba para los 30 idiomas con límite configurable (predeterminado del importador: 2.000 por idioma).
2. Guarda los JSONL locales en `1/data/external-corpus/acquired/tatoeba/`.
3. Ejecuta la auditoría de procedencia, licencia, estructura, unicidad y hashes.
4. Crea un manifiesto privado sin transcripciones en `training-manifests/`.
5. Vuelve a verificar todos los SHA-256 y recorre los registros con el lector streaming, contando por idioma, licencia y fuente sin imprimir textos.

La carpeta predeterminada `data/external-corpus/acquired/` está excluida de Git. También se permite `--output-root=RUTA` únicamente para una ruta fuera del repositorio; cualquier ubicación personalizada dentro de una carpeta versionable del repositorio se rechaza. `--overwrite` es explícito y no se activa automáticamente. `--dry-run` solo presenta las consultas y no escribe archivos.

Ejemplos:

```bash
npm run prepare:external-training-data --prefix 1 -- --languages=all --max-per-language=2000 --cc0-only
npm run prepare:external-training-data --prefix 1 -- --output-root="D:\MotorLiterario-Corpus" --languages=all --max-per-language=2000
```

El proceso puede reutilizar también un Common Voice ya importado localmente en `common-voice/`; si no hay tal paquete, el manifiesto se prepara con la fuente Tatoeba disponible y declara sus huecos. No descarga Common Voice ni requiere tokens de terceros.

**Límite funcional:** el comando deja datos de entrenamiento externos auditados y preparados; no entrena parámetros, no crea gold, no genera validation/test y no valida naturalidad humana. Los registros CC BY conservan su atribución por fila. La suficiencia del corpus, privacidad contextual y revisión lingüística siguen siendo tareas separadas.

### CI verificada de DATA-131

El workflow Area 1 [#47018277394](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47018277394) terminó `success` sobre el commit `590dd021f1845911ee99252b6bad64d6346e16ab`: type-check/build PASS, suite completa **1.740/1.740 PASS**, auditoría de los paquetes propios PASS, verificación de muestras base PASS y preflight externo PASS. Los tres tests de la nueva herramienta fueron aprobados como pruebas 1444–1446: pipeline local 30/30, dry-run sin escrituras y bloqueo de rutas versionadas.

La integración cruzada [#47018277384](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47018277384) terminó `success`: build/type-check y suites de las tres carpetas PASS; Carpeta 1 **1.740/1.740**, Carpeta 2 **2.243/2.243**, Carpeta 3 **1.078/1.078**, auditoría QA 30/97 PASS e integración real **23/23 PASS**.

Esta CI ejecutó el orquestador con datos simulados aislados en pruebas. No se ha ejecutado todavía el comando de adquisición masiva desde el PC del usuario; los 3.000 registros de DATA-130 fueron un ensayo temporal privado de GitHub Actions. La primera ejecución local real debe realizarse en una carpeta privada excluida de Git y guardar su resumen de auditoría para fijar el volumen persistente disponible.

## 12. Deduplicación lingüísticamente acotada — DATA-133

La auditoría de Tatoeba identifica texto duplicado dentro de un mismo idioma, no mediante comparación global de cadenas entre idiomas. La misma forma literal puede ser válida en más de una lengua (por ejemplo, interjecciones, préstamos, nombres o respuestas breves); no debe bloquear el lote solo por igualdad de bytes entre idiomas.

El auditor aplica la clave `languageBase + ':' + SHA-256(text)`. Los IDs de oración de Tatoeba siguen comprobándose globalmente para impedir que un mismo registro de origen se importe dos veces. El recuento de duplicados de texto se interpreta como repetición intralingüística dentro del conjunto auditado.

CI Area 1 [#47018974733](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47018974733): type-check/build PASS y suite **1.741/1.741 PASS**, cero fallos. La prueba `la misma cadena breve en idiomas distintos no se trata como duplicado` pasó como test 1606. La integración cruzada [#47018974750](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47018974750) terminó success: F1 **1.741/1.741**, F2 **2.243/2.243**, F3 **1.080/1.080**, y pruebas de integración **23/23 PASS**.

Este cambio altera únicamente el criterio de auditoría de duplicados; no reescribe textos, no hace traducciones, no reduce el requisito de licencia/procedencia y no aprueba la calidad lingüística ni la privacidad contextual de los registros.

## 13. Adquisición de gran volumen 30 × 2.000 — DATA-137

El workflow [#47020370054](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47020370054) confirmó que el orquestador puede preparar un lote real de **58.574 registros**:

- Adquisición Tatoeba: 30/30 idiomas, 58.574 registros, cero errores de API.
- Límite: hasta 2.000 por idioma, 500 registros por página.
- Distribución: 2.000 en 29 idiomas; tamil (`ta`) 574 registros disponibles en esta selección.
- Persian: `fa` → código individual `pes`, con 2.000 registros.
- Auditoría: `pass`, 58.574 registros, cero incidencias.
- Manifiesto: `ready`, 30 archivos, 58.574 registros.
- Lector streaming: `consumed`, 58.574 registros y 65.007.922 bytes verificados.
- Licencias: 8.957 CC0 1.0 y 49.617 CC BY 2.0 FR.
- El filtrado preventivo descartó cuatro registros por patrón de posible dato de contacto (dos ruso y dos vietnamita).
- SHA-256 de manifiesto y lector: `954352edc73811c0b98aa7e93059e0a00dd5e2e9fe8565e9cb5a6b1d877e9d12`.

El conjunto y el manifiesto existieron únicamente en el almacenamiento temporal privado del runner; no se versionaron, no se adjuntaron como artifact y no se conservaron tras cerrar el runner. Esto demuestra la preparación externa de un lote real, no la persistencia local del propietario, revisión lingüística humana ni entrenamiento del modelo. Para persistirlo en el equipo local, usar el comando DATA-131 y revisar el informe local resultante antes de habilitar entrenamiento.

## 14. Selección dirigida de idiomas desde el lanzador local — DATA-168 (2026-12-03)

El lanzador de Windows `scripts/prepare-private-training-data.ps1` incorpora ahora el parámetro `-Languages`. Su valor predeterminado sigue siendo `all`; para una ejecución enfocada se admiten códigos base separados por coma, por ejemplo:

```powershell
.\1\scripts\prepare-private-training-data.ps1 `
  -Languages "ta,ur" `
  -MaxPerLanguage 4000 `
  -OutputRoot "D:\MotorLiterario-Corpus-ta-ur"
```

El lanzador valida la selección contra `data/external-corpus/sources.json` antes de instalar dependencias o importar paquetes. Rechaza una selección vacía, códigos mal formados, códigos repetidos y códigos no declarados. La selección se transmite sin cambios al pipeline Node; la validación de catálogo del propio importador Tatoeba permanece activa como segunda barrera. `-Languages all` conserva el comportamiento anterior de los 30 idiomas.

Esta modalidad permite priorizar Tamil (`ta`) y Urdu (`ur`) sin ejecutar de nuevo la adquisición para los otros 28 idiomas. El máximo indicado es un límite, no una promesa de disponibilidad: Tatoeba puede devolver menos registros. Los volúmenes previos (Tamil 574 y Urdu 2.840) son observaciones de una ejecución real concreta, no garantías de nuevas capturas ni umbrales de calidad.

### Common Voice para Tamil y Urdu

Cuando el propietario haya descargado personalmente desde Mozilla Data Collective los paquetes oficiales Scripted Speech 27.0 y haya extraído únicamente sus archivos `train.tsv` o `train.tsv.gz`, el mismo lanzador puede importar ambas particiones:

```powershell
.\1\scripts\prepare-private-training-data.ps1 `
  -Languages "ta,ur" `
  -MaxPerLanguage 4000 `
  -OutputRoot "D:\MotorLiterario-Corpus-ta-ur" `
  -CommonVoiceTamilTrainTsv "D:\CV\ta\train.tsv" `
  -CommonVoiceUrduTrainTsv "D:\CV\ur\train.tsv"
```

Paquetes oficiales del release 27.0: [Tamil](https://mozilladatacollective.com/datasets/cmu5x7cbc00dqo1071wdidlpf) y [Urdu](https://mozilladatacollective.com/datasets/cmu5x1w3400cyo107st8cgsoq). Antes de importar, comprobar en la ficha del paquete el locale exacto, release y licencia CC0-1.0. La importación está limitada a `train`; descarta IDs de hablante, rutas de clips y columnas demográficas, no procesa audio y no incluye `dev` ni `test`. No se deben republicar ni subir a Git el archivo descargado, TSV, corpus importado o recibos privados.

La ejecución local es la que produce persistencia en el almacenamiento privado del propietario. Los datos de runner de GitHub Actions son temporales y no sustituyen esa copia local. La adquisición y preparación tampoco constituyen revisión lingüística humana ni aceptación gold; los perfiles generados siguen siendo estadísticos de n-gramas, no un LLM.

### Resultado del ensayo Tatoeba dirigido — 2026-12-03

La ejecución en vivo de GitHub Actions [#47051331615](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47051331615) ejecutó la adquisición real para `ta,ur`, con límite de 4.000 por idioma:

| Idioma | Registros aceptados |
|---|---:|
| Tamil (`ta`) | 574 |
| Urdu (`ur`) | 2.840 |
| **Total** | **3.414** |

No hubo errores de API ni registros descartados por los filtros de esa captura. La auditoría terminó `pass-with-coverage-gaps` con cero incidencias; el manifiesto quedó `ready-with-coverage-gaps`, porque esta ejecución deliberadamente cubrió solo dos de los 30 idiomas. El lector verificó los 3.414 registros y sus bytes. El entrenador de perfiles Unicode confirmó 3.414 registros, cobertura solicitada 2/2 y un SHA-256 de perfil; `neuralModelTrained=false`.

Esta ejecución es evidencia de disponibilidad real de Tatoeba y de que el flujo focalizado completa adquisición, auditoría, manifiesto, lectura y perfil. **No es una copia persistente del corpus**: archivos, manifiesto y perfil se conservaron solo en el almacenamiento temporal del runner, no se subieron como artefactos ni se escribieron en el repositorio. Tampoco incorpora Common Voice: sus paquetes siguen necesitando descarga local verificada por el propietario.

## DATA-170 — cierre privado del importador Tatoeba (2026-12-03)

El comando directo `acquire:tatoeba` valida ahora las rutas de salida antes de crear archivos y vuelve a comprobar la ruta física justo antes de cada escritura atómica. Solo permite una ruta fuera del repositorio o dentro de `data/external-corpus/acquired/`, excluida de Git. Resuelve el ancestro existente para rechazar symlinks cuyo destino físico esté dentro de carpetas versionadas.

Los temporales se crean de forma exclusiva (`wx`) para que un nombre preexistente —incluido un symlink— no sea seguido ni truncado. En POSIX, los temporales y los ficheros de corpus/resumen quedan en modo `0600`; las carpetas nuevas usan `0700`. En Windows, el modo POSIX no sustituye la configuración ACL heredada de la carpeta privada.

El registro de fuentes también valida la unicidad de los códigos base, ISO 639-3 y códigos reales de consulta Tatoeba, y exige una nota explícita cuando un código de fuente difiere del ISO, como `fa/fas → pes`. El parser rechaza parámetros repetidos como `--languages=ta --languages=ur`.

Evidencia: workflow Área 1 [#47053024771](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47053024771) terminó **success** con 1.896/1.896 pruebas, cero fallos y benchmark aprobado. Los controles se ejecutan antes de la consulta HTTP y antes de cada escritura.

## DATA-171 — matriz de disponibilidad y top-up dirigida (2026-12-03)

La nueva matriz `data/external-corpus/language-source-signals-2026-12-03.json` conserva las capturas históricas separadas y añade el top-up en vivo de Tatoeba para Tamil/Urdu: **574 Tamil + 2.840 Urdu = 3.414 filas**. El informe de auditoría registró cero incidencias, el lector consumió 3.414 filas y el entrenador produjo un perfil estadístico con SHA-256. Es una captura temporal del runner; `localPersistenceAchieved=false`, `storedInRepository=false` y `uploadedAsArtifact=false`.

La misma matriz enlaza el catálogo Common Voice revalidado el 3 de diciembre: 410 entradas leídas, 27 locales exactos y cuatro candidatos regionales. El archivo no altera los contadores de descargas/importaciones Common Voice (siguen en cero). Las nuevas pruebas de `external-corpus-language-source-signals.test.mjs` verifican el desglose dirigido, hashes, estado de perfil, ausencia de persistencia y el resultado actual del catálogo.

## DATA-174 — manifiesto y perfil estadístico con almacenamiento privado (2026-12-03)

La protección de rutas y permisos se extendió desde los importadores hasta la preparación unificada, el manifiesto de entrenamiento y el perfil estadístico:

- `prepare-private-external-training-data.mjs` valida la ruta física de `outputRoot`, `tatoeba/` y `training-manifests/` antes de crear carpetas; las carpetas nuevas usan modo POSIX `0700`.
- `prepare-external-training-manifest.mjs` valida el destino antes de auditar; crea la carpeta de manifiestos en `0700` y el JSON en `0600`.
- `train-character-ngram-profiles.mjs` valida la ruta física del perfil antes de leer registros; crea la carpeta de salida en `0700` y el perfil JSON en `0600`.
- Los temporales se crean con `wx` y modo `0600`; el destino físico se vuelve a comprobar antes del renombrado atómico.
- La raíz de salida no puede resolverse mediante symlink a carpetas versionadas. No se modifican recursivamente permisos de directorios/archivos que ya existían. En Windows los bits POSIX no sustituyen las ACL del directorio privado.

Evidencia Área 1 [#47055056584](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47055056584): **success**, 1.902/1.902 pruebas, cero fallos, benchmark aprobado. Integración transversal [#47055056627](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47055056627): **success** para builds, suites, auditorías e integración real de las tres áreas.

La corrección protege la creación de nuevos artefactos; no convierte los ensayos temporales de GitHub Actions en una copia local persistente ni eleva el perfil de n-gramas a un LLM.
