> **REGLA MAESTRA VIGENTE — 2026-12-04:** las carpetas 1/ (RUNTIME-30), 2/ (DATA-30) y 3/ (COMPRENSIÓN-30) se desarrollan simultáneamente. Ninguna espera el cierre/gate de otra para desarrollar tareas independientes. El orden RUNTIME-30 → DATA-30 → COMPRENSIÓN-30 rige integración y aceptación dependiente, nunca el inicio del trabajo. Los gates solo limitan aceptación e integración que requiera esa entrada. Las instrucciones históricas incompatibles quedan sustituidas. Política completa: [DESARROLLO_PARALELO_3_AREAS.md](../DESARROLLO_PARALELO_3_AREAS.md).

---

# Directiva histórica de trabajo real y cierre — 3 de diciembre de 2026

> **SUPERSEDIDA EL 2026-12-03 — NO EJECUTAR LAS INSTRUCCIONES DE ESTA DIRECTIVA.**
>
> Esta directiva fue redactada bajo una autorización de corpus externos que quedó revocada. Las órdenes de adquirir Tatoeba/Common Voice/UD, guardar corpus, ejecutar DATA-179 o entrenar perfiles ya no están vigentes. Prevalecen /AGENTS.md, PROJECT_PERMISSIONS.md y la política reference-only actual. El material externo se consulta únicamente como referencia lícita para desarrollo original e independiente; no se descarga, copia, importa, reutiliza como fixture/validación/holdout ni se usa para entrenamiento o producto.
>
> La prioridad vigente de Área 1 es el runtime propio RUNTIME-30, con cobertura y brechas reportadas honestamente por idioma y variante. Esta directiva se conserva solo como historial de decisiones y cambios anteriores.

**Repositorio:** `jmpixelapp-jpg/desarrollo`  
**Directorio de trabajo:** `1/`  
**Rama obligatoria:** `main`  
**Prioridad solicitada por el propietario:** avanzar sobre el desarrollo real y dejar el trabajo entregable hoy, 3 de diciembre de 2026.

> Esta directiva no es una tarea de planificación. Es una orden operativa para ejecutar cambios reales en el repositorio.

## Mandato obligatorio

El trabajo de esta área debe realizarse directamente en los archivos de `1/`: código, datos, pruebas, integración y documentación técnica necesaria. No se debe limitar la sesión a explicar planes, repetir estados, crear listas de tareas o pedir al propietario que programe.

Cada ciclo de trabajo debe producir, siempre que el repositorio lo permita, al menos uno de estos resultados verificables: código implementado, datos nuevos correctamente registrados, pruebas añadidas/corregidas o una integración ejecutada. Los cambios deben quedar guardados en `main` y vinculados a evidencia de validación.

## Alcance inmediato

1. **Adquisición y preparación de datos lingüísticos:** continuar el flujo Tatoeba/Common Voice y ampliar las capacidades reales de importación cuando haya paquetes oficiales disponibles. Priorizar los déficits de volumen de Tamil (`ta`) y Urdu (`ur`), sin abandonar el control de calidad de los otros 28 idiomas.
2. **Procedencia y privacidad:** cada registro externo debe conservar la fuente, idioma/locale, release, licencia, fecha y hashes exigidos por el contrato. Solo se retiene texto de entrenamiento autorizado. No guardar audio, IDs de hablante, rutas de clips ni datos demográficos.
3. **Separación de datos:** no mezclar corpus externos con borradores originales asistidos por IA, fixtures, datos de QA, manuscritos ni datos gold. Un borrador generado por IA sigue siendo candidato pendiente de revisión humana.
4. **Persistencia privada:** corpus, TSV, manifiestos con datos de entrenamiento, informes sensibles y perfiles entrenados deben permanecer en almacenamiento privado excluido de Git. Los workflows temporales no cuentan como persistencia en el PC del propietario.
5. **Pruebas e integración:** verificar cada cambio con pruebas específicas y, cuando corresponda, type-check/build y suite de Área 1. Revisar el resultado real de CI antes de afirmar que algo pasó.
6. **Coordinación:** trabajar únicamente en `main`, inspeccionar el estado antes de modificar y no revertir, sobrescribir ni duplicar el trabajo concurrente de otras áreas. No modificar Carpetas `2/` o `3/` desde esta responsabilidad.

## Estado de partida verificado en el repositorio

- La ejecución Tatoeba DATA-155 terminó correctamente en CI el 2026-12-03: **115.414 registros** adquiridos, auditados, leídos por streaming y usados para entrenar perfiles estadísticos en **30/30 idiomas**.
- Volumen de esa ejecución: 28 idiomas alcanzaron 4.000 registros; Urdu alcanzó 2.840 y Tamil 574. El déficit respecto a 4.000 fue 1.160 en Urdu y 3.426 en Tamil.
- Esos archivos vivieron en `RUNNER_TEMP`: no se guardaron en Git ni en el ordenador del propietario. Por tanto, el resultado demuestra adquisición y entrenamiento temporales, no una copia local persistente.
- Common Voice Scripted Speech 27.0 tiene 27 coincidencias exactas de locale base en el catálogo consultado. El importador y el pipeline combinado tienen pruebas CI, pero los paquetes oficiales todavía no han sido descargados/importados por el propietario; el contador real Common Voice permanece en cero.
- El perfil entrenado descrito por DATA-155 es estadístico de n-gramas Unicode; no es un LLM, no demuestra comprensión semántica ni validación lingüística humana.

## Criterio de entrega de hoy

El objetivo de hoy es dejar implementado y probado todo lo que puede cerrarse desde el repositorio y dejar el proceso privado de adquisición listo para ejecutarse sin pasos de programación manual. Se debe intentar cerrar, en este orden:

- completar las mejoras pendientes de adquisición/importación y sus pruebas;
- validar que la importación admite únicamente los locales, releases y licencias declarados;
- auditar procedencia, duplicados, privacidad, conteos y SHA-256 antes de generar manifiestos o entrenar;
- garantizar reanudación segura y reutilización del corpus ya adquirido;
- ejecutar y registrar type-check, build, pruebas y CI;
- documentar de forma breve los bloqueos externos reales que no pueden resolverse dentro de GitHub (por ejemplo, una descarga autenticada que debe realizar el propietario o una revisión lingüística humana).

No declarar el proyecto completo por tener 30 idiomas en un catálogo, por haber creado fixtures, por un ensayo temporal o por pasar pruebas sintéticas. Tampoco declarar un bloqueo como trabajo terminado. Si una dependencia requiere una acción del propietario, el código y la preparación que no dependen de esa acción deben quedar terminados.

## Reglas de reporte

En cada actualización indicar cambios de código/datos realizados, rutas afectadas, commit, pruebas efectivamente ejecutadas y resultado observado. Distinguir siempre entre:

- candidato encontrado;
- paquete descargado;
- registro importado;
- registro auditado;
- registro leído;
- registro realmente usado para entrenamiento;
- artefacto persistido localmente;
- dato revisado/aprobado por personas.

**Prohibido:** afirmar que se está trabajando si no hubo cambios reales; convertir documentación o fixtures en datos adquiridos; inventar conteos o resultados de CI; marcar como completo algo que depende de una descarga, persistencia o revisión aún no realizada.

## Continuidad

Esta directiva debe consultarse al retomar el trabajo. La prioridad es continuar implementando en `1/` sobre `main`, no volver a preguntar qué debe hacerse ni volver a producir otra planificación sin ejecutar trabajo.

## Bitácora de ejecución — actualización del 3 de diciembre de 2026

Esta sesión produjo cambios reales en `main`, además de los resultados DATA-155 ya descritos:

### Código y pruebas

- `scripts/acquire-tatoeba-corpus.mjs`: el selector `--languages` ahora rechaza códigos duplicados y elementos vacíos en vez de normalizarlos silenciosamente. También mantiene la validación del catálogo de idiomas antes de crear archivos de adquisición.
- `tests/tatoeba-corpus-acquisition.test.mjs`: pruebas para selección duplicada, vacía, código no registrado y adquisición fixture estrictamente dirigida a Tamil/Urdu (sin crear archivos de los otros 28 idiomas).
- `scripts/prepare-private-training-data.ps1`: nuevo parámetro `-Languages`, con valor predeterminado `all`; valida contra `data/external-corpus/sources.json` antes de instalar dependencias y reenvía el subconjunto al pipeline. Para el caso dirigido se usa `-Languages "ta,ur"`.
- `.github/workflows/windows-private-corpus-launcher.yml`: validación de rutas con espacios, parámetros Tamil/Urdu, manifiesto Common Voice y rechazo temprano de códigos vacíos, repetidos y desconocidos.
- `.github/workflows/area-1-runtime-and-corpus.yml`: paso de ejecución real, activado explícitamente por etiqueta de commit, para adquisición/auditoría/lectura/entrenamiento de perfiles Tamil y Urdu en almacenamiento temporal del runner.

Commits relevantes: `967b6d8`, `a883dc4`, `8f48f5f`, `55aef4e`, `30dffce`, `0bf893e`, `e5d44d2`, `f4244f3`, `b2f8c1d`, `f0fa3dc`, `7d95d64`.

### Ejecuciones verificadas

- Área 1 [workflow #47051782408](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47051782408): **1.891 pruebas aprobadas, 0 fallos**, type-check/build, auditoría de los 30 paquetes lingüísticos propios, muestras originales y benchmark completados.
- Windows [workflow #47051644426](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47051644426): **success**; dry-run, transmisión de parámetros/rutas, manifiesto y validación negativa del selector completados.
- Integración de las tres áreas [workflow #47051782329](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47051782329): **success**; builds, auditorías, suites e integración cruzada completadas en ese commit.
- Tatoeba en vivo [workflow #47051331615](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47051331615): adquirió 574 filas Tamil + 2.840 Urdu = **3.414**. Auditoría con cero incidencias; 3.414 leídas y usadas para crear perfiles estadísticos. La cobertura solicitada 2/2 se completó; el manifiesto correctamente informa cobertura parcial respecto a 30 idiomas. No es un LLM ni un corpus local persistente: el runner fue temporal.
- Catálogo Common Voice en vivo [workflow #47051714428](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47051714428): 410/410 metadatos leídos; 27 locales exactos, cuatro candidatos regionales y tres códigos sin coincidencia exacta (`no`, `sv`, `zh`). Ningún paquete descargado.

### Documentación y datos actualizados

- `docs/TATOEBA_CORPUS_TRAINING_AND_AUDIT.md`: procedimiento de selección dirigida, ejemplos PowerShell y evidencia del ensayo Tamil/Urdu.
- `docs/COMMON_VOICE_V27_PACKAGE_CATALOG_AUDIT.md` y `docs/DATA_156_COMMON_VOICE_LIVE_CATALOG_DISCOVERY.md`: revalidación del catálogo del 3 de diciembre.
- `docs/DATA_157_COMMON_VOICE_TAMIL_URDU_TOPUP.md`: importación privada, selector dirigido, ejecución Windows y separación entre pruebas y datos reales.
- `data/external-corpus/common-voice-v27-availability.json`: snapshot actualizado al 2026-12-03; 27 exactos, cuatro regionales, tres sin coincidencia, cero descargas.

### Bloqueos que permanecen abiertos

1. Los 3.414 registros y perfiles del ensayo Tatoeba permanecen en el runner temporal. No se han copiado al almacenamiento privado del propietario ni deben contarse como persistidos en su PC.
2. Common Voice Tamil y Urdu tienen fichas oficiales exactas, pero los paquetes y TSV reales todavía no han sido descargados/importados por el propietario. El contador de registros Common Voice importados sigue en cero.
3. Noruego (`no`), sueco (`sv`) y chino (`zh`) carecen de locale base exacto en el corte de Common Voice 27.0; `sv-SE`, `zh-CN`, `zh-HK` y `zh-TW` siguen siendo candidatos regionales, no sustituciones automáticas.
4. Los perfiles actuales son estadísticos de n-gramas. La cobertura de idiomas, el volumen y las pruebas automatizadas no sustituyen revisión lingüística humana ni validación gold.

### CI de los últimos cambios

El commit `c050e8c` (documentación DATA-168) terminó con Área 1 **success** en el workflow [#47052119145](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47052119145): type-check, build, **1.891/1.891 pruebas**, benchmark, auditoría de 30 paquetes propios y muestras originales completados. La integración cruzada de las tres áreas para ese mismo commit [#47052119140](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47052119140) seguía en ejecución al actualizar esta nota; la integración cruzada anterior del commit `7d95d64` sí terminó **success** en [#47051782329](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47051782329).

El commit posterior de esta bitácora `ed280a1` solo actualiza documentación operativa. No se presenta como validado por una ejecución específica todavía no terminada.

**Estado de la entrega:** selector dirigido, controles de entrada, pruebas, lanzador Windows, adquisición focalizada temporal, catálogo Common Voice y documentación están implementados. La persistencia privada de corpus/TSV y la revisión humana continúan pendientes; no se declara el proyecto completo ni 30 idiomas lingüísticamente validados.
## Bitácora adicional — DATA-170/171 y seguridad del almacenamiento privado

### Nuevas mejoras reales sobre main

- scripts/acquire-tatoeba-corpus.mjs:
  - Rechaza destinos de salida dentro de carpetas versionadas y resuelve symlinks de ancestros antes de crear corpus/checkpoints.
  - Revalida la ruta física antes de cada escritura atómica.
  - Usa temporales de creación exclusiva (wx) para no seguir enlaces simbólicos preexistentes ni truncar destinos ajenos.
  - Crea carpetas nuevas con modo POSIX 0700 y ficheros JSONL, checkpoints y resúmenes con 0600; Windows continúa dependiendo de las ACL aplicadas a la carpeta.
  - Rechaza opciones CLI repetidas y valida que los códigos base, ISO 639-3 y códigos Tatoeba sean únicos. Los mapeos especiales necesitan una nota explícita (por ejemplo, Persian fas → pes).
- tests/tatoeba-corpus-acquisition.test.mjs:
  - Cubre rechazo de raíz/carpeta versionada y aceptación de destino privado.
  - Cubre symlink físico hacia el repositorio antes de cualquier HTTP.
  - Cubre registro/códigos fuente duplicados y mapeos sin explicación.
  - Cubre symlink temporal preexistente, sin modificación del fichero de destino.
  - Comprueba modos POSIX 0700/0600, además de los casos de selección dirigida ta,ur.
- data/external-corpus/language-source-signals-2026-12-03.json:
  - Matriz nueva de evidencia por fuente, con el top-up Tatoeba dirigido de 574 Tamil y 2.840 Urdu (3.414 en total), auditoría, lector, perfil estadístico y estado de retención temporal.
  - Revalida el catálogo Common Voice 27.0: 410 entradas, 27 locales exactos, cuatro candidatos regionales, cero paquetes descargados.
  - Mantiene explícitamente localPersistenceAchieved=false; no cuenta los snapshots repetidos como registros independientes.
- Documentación:
  - docs/DATA_170_TATOEBA_PRIVATE_PATH_AND_ATOMIC_WRITE_GUARD.md
  - Sección DATA-170/171 en docs/TATOEBA_CORPUS_TRAINING_AND_AUDIT.md.

### Evidencia CI observada

- Área 1 [#47053024771](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47053024771): success, type-check/build, 1.896/1.896 pruebas, 0 fallos, benchmark aprobado. Incluye controles de symlink, escritura exclusiva y permisos POSIX.
- Integración cruzada [#47053024753](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47053024753): success para builds y contratos en las tres carpetas en el commit 83c3597.
- Área 1 [#47053147636](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47053147636): success para la nueva matriz de disponibilidad.
- Área 1 [#47053174173](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47053174173): success para las pruebas de la matriz del 3 de diciembre, incluido el top-up y sus contadores.
- La ejecución posterior del commit de documentación DATA-170/171 y la integración cruzada [#47053263202](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47053263202) / [#47053263167](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47053263167) estaban en curso al escribir esta actualización. No se presupone su éxito hasta observar el resultado terminal.

### Bloqueos que siguen siendo externos

- El top-up de 3.414 filas fue real pero temporal en GitHub Actions; el proyecto todavía no tiene esa copia persistida en el ordenador del propietario.
- El importador Common Voice está listo y probado con fixtures; los paquetes oficiales Tamil/Urdu deben descargarse manualmente desde el portal oficial y después importarse en la carpeta privada local. El contador real Common Voice permanece en cero.
- La disponibilidad de metadatos Common Voice para no, sv y zh sigue sin locale base exacto; las variantes regionales no se aceptan sin revisión explícita.
- Los perfiles implementados siguen siendo estadísticos de n-gramas, no un LLM ni una aprobación lingüística humana.

**Estado de esta ronda:** se cerró una brecha concreta de privacidad del escritor Tatoeba y se amplió la matriz de evidencia. La adquisición dirigida quedó probada, pero la persistencia local y las validaciones humanas aún impiden declarar terminado el proyecto completo.

## Bitácora adicional — DATA-172 y cierre de importación batch Common Voice

### Implementación y pruebas añadidas

- tests/common-voice-batch-import.test.mjs: nueva prueba de recuperación de importación parcial de dos idiomas. Tamil se importa; un TSV Urdu con cabecera incompleta queda marcado como fallido. El recibo persiste con estado partial y no se crean JSONL/resumen para el idioma fallido. Tras corregir el TSV, una reejecución explícita con --overwrite termina acquired para ambos idiomas. El recibo persistido se comprueba para asegurar que no incluye rutas locales, frases ni IDs de hablante.
- docs/DATA_161_COMMON_VOICE_BATCH_INTAKE_MANIFEST.md: procedimiento y resultado DATA-172 documentados.
- No se cambió la política de adquisición Common Voice: el flujo continúa admitiendo exclusivamente locales exactos autorizados, release 27.0, CC0-1.0 y partición train. No se descargó ningún paquete real en esta prueba.

### CI verificado para la recuperación

- Área 1 [#47053611689](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47053611689): **success**; type-check, build, **1.898/1.898 pruebas, 0 fallos**, benchmark aprobado, auditoría de los 30 paquetes propios y preflight completados.
- Common Voice batch [#47053611697](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47053611697): **success**; 28 pruebas de importación/batch/manifiesto/procedencia/privacidad y 7 pruebas del lector externo, todas aprobadas. La prueba DATA-172 de partial → reparación → overwrite → acquired aparece aprobada.
- Integración cruzada [#47053611681](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47053611681): **success**; builds de Carpetas 1, 2 y 3; auditoría de paquetes propios y muestras originales de 30 idiomas; ingestión de recursos locales de Área 2; interpretación de borradores; suites de las tres áreas; auditoría del corpus QA de 30 idiomas/97 variantes e integración real de contratos.
- La evidencia de CI anterior corresponde al commit de código d2e4ad1. El commit posterior cc72308 actualiza únicamente la documentación DATA-161 con esa evidencia; no modifica el código validado.

### Estado actualizado

La protección privada de Tatoeba (DATA-170), la matriz de evidencia de disponibilidad y top-up (DATA-171) y la recuperación batch Common Voice (DATA-172) están implementadas y verificadas en CI. Aún no se puede declarar terminado el producto completo: el top-up Tatoeba permanece temporal en Actions, Common Voice real sigue con cero paquetes importados hasta la descarga manual del propietario, y la revisión lingüística humana sigue pendiente. El perfil sigue siendo estadístico de n-gramas, no un LLM ni un modelo neuronal.

## Bitácora adicional — DATA-174: permisos privados hasta manifiesto y perfil

### Cambios reales incorporados a main

- `scripts/acquire-tatoeba-corpus.mjs`: exporta el guardián compartido de rutas físicas privadas.
- `scripts/prepare-private-external-training-data.mjs`: valida físicamente outputRoot, tatoeba/ y training-manifests/ antes de crear carpetas; crea directorios nuevos con modo POSIX 0700.
- `scripts/prepare-external-training-manifest.mjs`: valida el destino antes de auditar, crea el directorio en 0700, el manifiesto JSON en 0600, usa temporales exclusivos wx y vuelve a comprobar la ruta antes del rename.
- `scripts/train-character-ngram-profiles.mjs`: valida la ruta física del perfil antes de consumir registros; crea el directorio en 0700, el archivo de perfil en 0600, usa temporal wx y revalida antes del rename.
- `tests/external-training-manifest.test.mjs`: comprueba permisos 0700/0600 y rechaza un symlink de salida a docs/ antes de llamar a los auditores.
- `tests/train-character-ngram-profiles.test.mjs`: comprueba perfil 0600 y rechaza un symlink antes de consumir registros.
- `tests/private-external-training-preparation.test.mjs`: comprueba los modos de outputRoot, corpus, manifiesto y rechaza un outputRoot externo enlazado a docs/ antes de adquirir datos.

No se cambian permisos de forma recursiva sobre carpetas/archivos ya existentes. En Windows los modos POSIX no sustituyen las ACL: los artefactos heredan los permisos del directorio privado.

### Evidencia CI confirmada

- Área 1 [#47055056584](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47055056584): **success**; type-check/build; **1.902/1.902 pruebas, 0 fallos**; benchmark aprobado; auditorías y preflight de 30 idiomas.
- Integración de Carpetas 1, 2 y 3 [#47055056627](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47055056627): **success**; tres builds; auditoría de 30 idiomas; verificación de muestras; ingestión local de Área 2; interpretación de borradores; suites de las tres áreas; auditoría del corpus QA de 30 idiomas/97 variantes; integración real de contratos.
- Common Voice privado [#47054522085](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47054522085): **success**; 28/28 pruebas de importación/privacidad/procedencia y 7/7 de lector. Incluye bloqueo de la raíz acquired/ como symlink hacia carpetas versionadas.

La validación completa de código corresponde al commit `9a2da91`; las actualizaciones de documentación DATA-173/174 posteriores son commits solo de documentación.

### Estado honesto de entrega

Está implementado y probado el almacenamiento privado de Tatoeba, Common Voice, manifiestos y perfiles estadísticos. Esto no significa que se hayan descargado paquetes Common Voice reales ni que los 3.414 registros del ensayo Tatoeba temporal estén guardados en el ordenador del propietario. Los paquetes Common Voice siguen con cero importaciones reales; requieren descarga manual autenticada e importación en la carpeta privada local. Continúan pendientes la revisión lingüística humana y la resolución de locales regionales no equivalentes automáticamente. El perfil sigue siendo estadístico de n-gramas, no LLM ni modelo neuronal.


## Bitácora adicional — LNG-004A 0.3.0 — tokenización numérica Unicode

### Cambio aplicado
- Commit de código: `b53a17aa966f3d2ff89314f855e61cbe358c3716`.
- `src/language-segmenter.ts`: motor LNG-004A **0.3.0**. El tokenizador ortográfico ahora mantiene en una sola unidad los dígitos Unicode nativos, separadores decimales/agrupadores del locale, signo inicial, símbolo monetario inicial o final y sufijos de porcentaje/por mil.
- `tests/language-segmenter.test.mjs`: seis casos nuevos sobre Tamil (`ta-IN`), Urdu (`ur-PK`), árabe (`ar-EG`), inglés, francés (`fr-FR`) e hindi (`hi-IN`). Comprueban reconstrucción literal y offsets UTF-16 absolutos.
- `docs/LANGUAGE_SEGMENTER.md`: documentación y limitación semántica de la clasificación numérica.

### Validación observada
- Área 1 [workflow #47061471272](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47061471272), commit `b53a17aa966f3d2ff89314f855e61cbe358c3716): **success**.
- Type-check y build: PASS.
- Suite completa de Área 1: **1.913/1.913 PASS**, 0 fallos.
- Benchmarks: PASS.
- Auditoría de los 30 paquetes de idioma propios, verificación de muestras y preflight Tatoeba: PASS.
- Integración cruzada [#47061471261](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47061471261): **success**. Type-check/build de Áreas 1, 2 y 3: PASS; Área 1 **1.913/1.913**, Área 2 **1.110/1.110**, Área 3 **2.303/2.303**, contratos compartidos **23/23**. También pasaron la auditoría de paquetes propios, verificación de muestras base, ingestión local de recursos en Área 2 y auditoría del corpus QA de 30 idiomas/97 tags.

### Límites del ensayo
- Los pasos de adquisición Tatoeba en vivo y Common Voice fueron omitidos en este workflow; no se descargó un nuevo lote real.
- No se importaron paquetes Common Voice, no se persistió corpus en el equipo del propietario y no se aumentan los contadores de datos externos.
- La mejora clasifica números; no calcula magnitudes, no interpreta importes y no valida contenido lingüístico gold.


## Bitácora adicional — LNG-004A 0.3.2: sufijos monetarios separados por espacio

### Implementación publicada en main
- Commit: `73e37cd93b73735b73077f5cfe8439c0e5dfd856`.
- `src/language-segmenter.ts`: versión **0.3.2**. El token numérico mantiene símbolos monetarios y sufijos porcentuales incluso cuando los precede un único espacio ordinario, NBSP (U+00A0) o NNBSP (U+202F); conserva el carácter exacto y el span UTF-16.
- Pruebas: `tests/language-segmenter.test.mjs` y `tests/language-document-runtime.test.mjs`. El caso francés `1 234,56 €` se ejecuta tanto en el tokenizador como en la API pública `processLanguageDocument`; exige una sola unidad numérica y offsets exactos.
- Documentación: `docs/LANGUAGE_SEGMENTER.md` y `docs/LANGUAGE_DOCUMENT_RUNTIME.md`.

### CI observada
- Área 1 [#47065399722](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47065399722): **success**; type-check/build, **1.915/1.915 pruebas**, 0 fallos; benchmarks, auditoría de paquetes propios, verificación de muestras y preflight completados.
- Integración cruzada [#47065399744](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47065399744): **success**; builds de Áreas 1/2/3, Área 1 **1.915/1.915**, Área 2 **1.110/1.110**, Área 3 **2.303/2.303**, auditoría de corpus QA 30 idiomas/97 tags e integración real **23/23**.
- La prueba pública `RUNTIME-30 public pipeline classifies signed native-script amounts end to end` y la prueba de tokenizador `el motor propio conserva cifras nativas, signos y sufijos monetarios/porcentuales` aparecen PASS en los logs.

### Límites del resultado
- Esta ejecución no descargó un nuevo lote Tatoeba ni paquetes Common Voice; los pasos de adquisición en vivo fueron omitidos.
- No se aumentan contadores de corpus externo real ni de persistencia local.
- La clasificación de importe no calcula magnitudes ni valida semántica monetaria; los datos de test son sintéticos.
- RUNTIME-30 no se declara completo: quedan las limitaciones documentadas de dependencia ICU/CLDR para grafemas, reglas lingüísticas propias, validación humana y paridad multiplataforma.


## Cierre de integración por lotes y aislamiento de privacidad — 2026-12-03

### Implementación final
- Commit de la corrección: `0014f9e515d1d6a675935fb5477eca11c373d6ee`.
- La prueba de symlink para `1/data/external-corpus/acquired` ya no crea enlaces en el checkout compartido. Usa un repositorio temporal aislado con una raíz privada enlazada a `docs/`.
- La función de guardia física conserva sus rutas de producción por defecto y permite raíces explícitas solo en el test aislado.
- No se relajó el rechazo de destinos físicos versionables ni se modificaron datos privados preexistentes.

### Validación terminal
- Área 1 [#47067350196](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47067350196): **success**, TypeScript/build, **1.919/1.919**, 0 fallos, benchmark aprobado; auditoría de 30 paquetes, muestras originales y preflight también aprobados.
- Common Voice [#47067350239](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47067350239): **success**, importadores y lector.
- Integración cruzada [#47067350314](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47067350314): **success**; Área 1 **1.919/1.919**, Área 2 **1.110/1.110**, Área 3 **2.303/2.303**, auditoría de 30 idiomas/97 variantes e integración contractual real **23/23**.
- La prueba integrada que anteriormente fallaba por interferencia sobre la raíz `acquired/` ahora pasa con la raíz de prueba aislada.

### Alcance no cerrado
Las etapas de adquisición Tatoeba/Common Voice en vivo aparecieron como `skipped` en estos workflows. Esta CI no descargó nuevos paquetes ni escribió una copia persistente en el PC del propietario. La validación gold humana, semántica y la paridad multiplataforma permanecen separadas de estas pruebas técnicas.


## Creación privada unificada por nivel — validación completa 2026-12-03

### Implementación
- Commit funcional: `6ef3aa3190283e7e151e2cc0dc8f967b3ab320c7`.
- Nuevo helper `ensurePrivateOutputDirectory` en `acquire-tatoeba-corpus.mjs`.
- Migrados los escritores de Tatoeba, preparación privada, manifiesto de entrenamiento, modelos n-gram y las importaciones Common Voice individual/por lotes.
- Cada nivel de directorio que no existía se crea individualmente con modo POSIX `0700`; archivos temporales/finales permanecen en `0600`.
- No se hace chmod a directorios preexistentes. Se mantiene la validación física contra symlinks que redirijan a rutas versionadas. En Windows, los permisos efectivos dependen de ACL heredadas de la carpeta.
- Una prueba compartida comprueba niveles anidados, conservación del modo existente y bloqueo de symlink hacia `1/docs`.

### Validación terminal
- Área 1 [#47069944826](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47069944826): **success**, build/type-check, **1.922/1.922 PASS**, 0 fallos; benchmarks y auditoría de 30 paquetes aprobados.
- Common Voice [#47069944607](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47069944607): **success**, **35/35 PASS**, 0 fallos; lector de entrenamiento **7/7 PASS**.
- Lanzador Windows [#47069944508](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47069944508): **success**, dry-run, parámetros Tamil/Urdu, forwarding del manifiesto y rechazo de salida en raíz del repositorio; sin adquisición de red.
- Integración [#47069944676](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47069944676): **success**, Área 1 **1.922/1.922**, Área 2 **1.110/1.110**, Área 3 **2.303/2.303**, auditoría QA 30 idiomas/97 tags y contratos reales **23/23**.

### Pendientes que no se deben sobreinterpretar
Los pasos de adquisición en vivo Tatoeba/Common Voice fueron omitidos en los workflows. Esta ronda no descargó corpus ni los persistió en el equipo del propietario. La validación lingüística gold humana y la paridad de hosts Windows/Android/macOS/Electron siguen fuera de lo que demuestran estas pruebas.

## Bitácora adicional — endurecimiento de intake y segmentación de importes Unicode — 2026-12-03

### Frente de seguridad y adquisición Common Voice

- El helper compartido `ensurePrivateOutputDirectory` se reutiliza en el generador del manifiesto Common Voice.
- La regresión de la prueba de symlink se corrigió para afirmar el contrato real: el destino físico dentro de una carpeta versionada debe rechazarse, sin acoplar el test al texto interno del componente que produce el error.
- El selector `--languages` del manifiesto Common Voice ya no descarta elementos vacíos. Entradas como `ta,,ur`, `,ta`, `ta,`, `ta, ,ur` y una lista vacía se rechazan; `ta, ur` sigue siendo válida.
- Código del selector: `3ff98627c08b31f8fe11fdf0774cc90648e33209`.
- Regresiones del selector y del contrato del guardián: `5a20000907a6398d6b33246d321a711f54f520ff`, `6b264a698ec8c9267b0bd42ae0d2dcbfaf603d25`.
- Área 1 [#47071249503](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47071249503): **success**.
- Common Voice [#47071249335](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47071249335): **35/35 PASS**, lector **7/7 PASS**.
- Integración cruzada [#47071249274](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47071249274): **success**. La ejecución anterior que reportó el rechazo físico también concluyó correctamente en [#47070924843](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47070924843).

### LNG-004A 0.3.3 — espacio de divisa inicial

- `src/language-segmenter.ts` avanza a `0.3.3` y conserva una divisa inicial separada de la cantidad por exactamente un espacio ordinario, NBSP (U+00A0) o NNBSP (U+202F).
- El token completo conserva el texto original, los dígitos nativos, los separadores numéricos y los offsets UTF-16. Los espacios repetidos no se incorporan como una única cantidad.
- Pruebas unitarias en `tests/language-segmenter.test.mjs`: Urdu, Tamil y francés; además se comprueba que dos espacios no se absorben.
- Prueba integrada en `tests/language-document-runtime.test.mjs`: la API pública procesa cantidades con divisa inicial y NBSP/NNBSP, manteniendo la reconstrucción literal, las señales numéricas y los spans absolutos.
- Documentación actualizada en `docs/LANGUAGE_SEGMENTER.md`.
- Commit funcional: `08f993f386446aaa05c044923ea8b8811c73b1c7`; pruebas unitarias e integración documental: `1bca4811a99e7d0b20f11b0d01e1fb8ad7ade73d`, `0d1a79c0a0468df358ec37202b13f9f2e66bdebd`; documentación: `baf7b7c7735af2825bc23aa4e34d6b648cf5ec6f`.
- Área 1 [#47071540729](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47071540729): **success**, **1.924/1.924 PASS**, 0 fallos; el log incluye la regresión de espacios repetidos.
- Área 1 [#47071557472](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47071557472): **success**, **1.924/1.924 PASS**, 0 fallos; incluye la regresión de la API pública `processLanguageDocument`.
- Integración cruzada del cambio funcional base [#47071416765](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47071416765): **success**, builds de las tres áreas y contratos compartidos aprobados. La integración cruzada de las pruebas unitarias [#47071540668](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47071540668) y la integración de la prueba de la API pública [#47071557533](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47071557533) finalizaron ambas en **success**. La segunda validó Área 1 **1.924/1.924**, Área 2 **1.110/1.110**, Área 3 **2.303/2.303** y contratos compartidos **23/23**.

### Límites que siguen vigentes

Estos cambios no descargaron ni persistieron un nuevo corpus Common Voice/Tatoeba. No alteran los conteos de registros reales ni su disponibilidad local. La nueva regla clasifica la forma ortográfica de una cantidad: no calcula su magnitud ni interpreta el importe. RUNTIME-30 continúa en progreso; revisión humana, corpus gold, reglas morfosintácticas propias y paridad de los hosts objetivo permanecen pendientes.

## Bitácora adicional — allowlist de locales exactos en importación batch Common Voice — 2026-12-03

### Cambio funcional

- `scripts/import-common-voice-batch.mjs` valida ahora por sí mismo que cada fila del catálogo de confianza tenga un `languageBase` válido de dos o tres letras y que `locale === languageBase`.
- Se cierra la diferencia entre el generador del manifiesto —que ya exigía locale base exacto— y el importador batch, que antes podía confiar en un catálogo local alterado que declarase `ta` como `ta-IN`.
- Las pruebas nuevas modifican catálogos fixture en memoria para intentar introducir tanto `locale: ta-IN` como `languageBase: ta-IN`; ambas alteraciones se rechazan.
- Implementación: `f68523b0c5863892c13211889d4ff48d781609f4`.
- Regresión: `05afd84869bc7d83f206f07e07673547088920fc`.
- Common Voice [#47072168415](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47072168415): **36/36 PASS**, 0 fallos; lector de entrenamiento **7/7 PASS**.
- Área 1 y la integración cruzada del commit de regresión todavía estaban ejecutándose al registrar esta nota; se actualizarán únicamente con sus resultados terminales.

### Alcance

No se descargaron paquetes Common Voice ni se cambió el contador de datos reales importados. La mejora valida la integridad del catálogo local y la política de locales exactos; no elimina la necesidad de descargar/importar los TSV oficiales CC0 en la carpeta privada del propietario.

## Extensión de la allowlist al importador individual — 2026-12-03

- La misma defensa de locale exacto se aplicó a `importCommonVoice`, no solo a la vía batch: se verifica que el locale del paquete siga siendo igual a su propio código base y al idioma solicitado antes de leer/procesar la transcripción.
- Se añadió una regresión que altera en memoria la fila Tamil a `ta-IN`, intenta importar un TSV sintético con ese locale y comprueba que la operación falla antes de crear el archivo JSONL.
- Implementación individual: `4d72c3f1eddb3dc6a0da8856104143b2595f748f`.
- Regresión individual y fixture TSV: `c080761631513dc33e94d1e1d9119d32307e75ad`, `63188729c63f36439b28df994b002f34fca5d48b`.
- Common Voice [#47072448699](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47072448699): **37/37 PASS**, lector **7/7 PASS**, 0 fallos. Los logs muestran PASS de las nuevas pruebas batch e individual sobre catálogos regionales alterados.
- La validación independiente de typecheck, suite completa de Área 1 e integración cruzada para el último commit queda reflejada en sus propios workflows; no se infiere a partir de la suite Common Voice.

## Cierre de procedencia Common Voice — auditoría, manifiesto maestro y lector streaming — 2026-12-03

### Implementación

Se cerró la comprobación de locale exacto en las etapas posteriores al importador:

- audit-common-voice-corpus.mjs: valida la estructura del catálogo oficial y exige que cada paquete tenga locale igual a languageBase, ID/URL oficiales y base única. Los resúmenes deben declarar sourceLocale igual a languageBase; el ID, URL y código de idioma se contrastan con la identidad esperada. Los registros JSONL deben coincidir con el resumen.
- prepare-external-training-manifest.mjs: no produce manifiestos Common Voice con locale regional ni con identidad de dataset ausente.
- read-external-training-manifest.mjs: exige locale exacto e ID/URL obligatorios en el manifiesto, valida las filas del catálogo local y vuelve a verificar la identidad de cada registro antes de entregarlo al consumidor streaming.
- Se mantienen intactas las fronteras de privacidad, SHA-256, licencia CC0, release y train-only.

### Regresiones y commits

- Auditoría de catálogo/resúmenes/registros: 217573a3ce.
- Generador del manifiesto maestro: 37355c61bb.
- Lector de manifiestos y registros: b2a2d8ded3.
- Regresiones del generador, lector y auditor: 03da58398c, 8d737f1ea1, 5961fd5122.
- Corrección de importación de readFile en la prueba de catálogo manipulado: 433e8d31a0.

### Validación terminal observada

- Common Voice [#47073617357](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47073617357): **success**, **38/38 PASS**, 0 fallos; lector streaming **9/9 PASS**, 0 fallos.
- Área 1 [#47073617274](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47073617274): **success**, type-check/build, **1.930/1.930 PASS**, 0 fallos y benchmarks aprobados.
- Integración cruzada [#47073617305](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47073617305): **success**; builds 1/2/3, Área 1 **1.930/1.930**, Área 2 **1.110/1.110**, Área 3 **2.303/2.303**, integración de contratos **23/23**.

### Límite de datos

Este cierre valida seguridad de metadatos y procedencia con fixtures. No descargó paquetes Common Voice, no ejecutó adquisición Tatoeba y no guardó nuevos corpus en el equipo del propietario; por tanto, no modifica los contadores de datos reales adquiridos/importados. Los catálogos regionales continúan separados y bloqueados hasta un mapeo explícito revisado.

## Preflight sin escritura para reutilización Tatoeba — 2026-12-03

### Implementación

Se añadió el modo --preflight-reuse-only a prepare-private-external-training-data.mjs. Solo se admite junto con --reuse-existing-tatoeba; no acepta --overwrite. Comprueba las rutas físicas privadas y ejecuta la auditoría completa de Tatoeba antes de crear directorios de salida, manifiestos o perfiles. Su respuesta de éxito declara corpusFilesModified=false y outputDirectoriesCreated=false.

prepare-private-training-data.ps1 ejecuta ese preflight después de instalar dependencias pero **antes** de llamar a los importadores Common Voice individuales o batch. Si el preflight falla, lanza error y no ejecuta ninguna importación Common Voice. La ejecución posterior vuelve a auditar Tatoeba antes de combinar los corpus.

Se incorporaron regresiones para:
- preflight exitoso sobre un corpus Tatoeba sintético 30/30, sin volver a llamar a la API, preparar manifiestos ni consumir registros;
- preflight fallido sin crear tatoeba/ ni training-manifests/;
- ejecución del CLI Node real, con comprobación del código de salida y el JSON de éxito;
- restricciones de opciones duplicadas, --overwrite e incompatibilidades;
- PowerShell Windows: verifica que el preflight antecede la importación batch y que un fallo simulado bloquea la importación.

### Evidencia

- Windows [#47078528684](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47078528684): **success**; comprobó forwarding con rutas con espacios, orden preflight/importación y aborto ante un fallo simulado antes de Common Voice.
- Área 1 [#47078622040](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47078622040): **success**, type-check/build, **1.931/1.931 PASS**, 0 fallos y benchmarks aprobados. La prueba incluye el CLI Node real, su código de salida, preflight exitoso y rechazo sin crear directorios.
- Integración cruzada [#47078622035](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47078622035): **success**; builds 1/2/3, Área 1 **1.931/1.931**, Área 2 **1.110/1.110**, Área 3 **2.303/2.303**, integración real de contratos **23/23**.

### Límite de datos

La ejecución Windows usó un npm stub para demostrar la secuencia de comandos; no verificó el corpus privado real del propietario ni descargó datos. La validación real se ejecuta localmente sobre la carpeta Tatoeba que el propietario indique mediante el mismo -OutputRoot.


## Cierre adicional — informes privados de calidad y validación física — 2026-12-03

### Implementación publicada

Se cerró una segunda brecha de privacidad en DATA-147: la ruta de salida del informe se valida físicamente con realpath antes de consumir el manifiesto, tras crear el directorio y nuevamente antes de publicar. Un symlink externo que termine en carpetas versionadas se bloquea sin abrir ni consumir el corpus.

La escritura del informe ahora crea un temporal único con modo POSIX 0600; sin --overwrite, publica mediante link() atómico para que varios procesos concurrentes no puedan reemplazarse entre sí. Con --overwrite, conserva el flujo de reemplazo atómico y respaldo para compatibilidad Windows. La prueba comprueba ocho escritores concurrentes, un único ganador, siete rechazos y ausencia de temporales sobrantes.

También se endurecieron los argumentos: adquisición Tatoeba rechaza flags duplicadas además de valores duplicados; auditor Tatoeba rechaza --input-dir, --summary y --help repetidos, además de valores vacíos.

Commits de código en main: 003148c86150ce605cb66f78c8335bf7c83a626a, 69e3f785b19afb91cc0784ffb3a77e54f3224f30, 89a99a1d6f3bf83b38046237a6b09bb6317e7e46, 2dbae70e863a9ff07740fe044a373fd717194073 y 90fdf1e466359d3662443987494244ea5d7e9caa.

### Validación final observada

- Área 1 [#47081845840](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47081845840): success; type-check/build, 1.936/1.936 pruebas PASS, 0 fallos; benchmarks, auditoría de paquetes propios 30/30, muestras de 30 idiomas y preflight completados.
- Integración cruzada [#47081845882](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47081845882): success; builds de las tres áreas, Área 1 1.936/1.936, Área 2 1.110/1.110, Área 3 2.303/2.303 e integración real 23/23.

### Límite de datos y cierre

Los pasos de adquisición Tatoeba y descarga/importación Common Voice se omitieron en estos workflows. No se incorporaron registros nuevos al corpus real y no se persistió material en el PC del propietario. La auditoría de 30/30 valida los paquetes propios del proyecto, no una revisión gold humana de cada idioma. Continúan pendientes la revisión lingüística humana y la validación de paridad en hosts Windows, Android, macOS y Electron. El perfil de entrenamiento documentado continúa siendo estadístico de n-gramas; estos cambios no lo convierten en LLM ni modelo neuronal.

## Continuidad ejecutada — LNG-003B y RUNTIME-30 — 2026-12-03

### Código añadido

- `src/character-ngram-profile-evidence.ts`: API opcional `scoreCharacterNgramProfileEvidence` para puntuar un bloque contra un perfil privado `unicode-character-ngram-profile/1.0.0`. Comprueba el SHA-256 del artefacto, la consistencia de los órdenes/conteos, los idiomas del catálogo y el contrato de privacidad. Usa SHA-256 JavaScript propio y no añade paquetes externos.
- `src/index.ts`: exporta la operación, sus tipos y límites.
- `tests/character-ngram-profile-evidence.test.mjs`: cubre SHA-256, puntuación estadística, digest incorrecto, perfil con flags privados alterados, códigos desconocidos, muestreo uniforme determinista, offsets UTF-16 y ejemplos de chino, japonés, tailandés, tamil y urdu.
- `docs/CHARACTER_NGRAM_PROFILE_EVIDENCE.md`: guía del contrato privado, entrada, salida, límites, muestreo y restricción multiplataforma.

### Guardas de seguridad y alcance

- La operación es optativa y separada de `processLanguageDocument`; no añade latencia obligatoria al editor.
- El idioma oficial permanece `und`. Los scores son log-verosimilitudes ortográficas, no probabilidades ni confianza; no se asigna ni se cambia el locale.
- La salida no contiene texto fuente, texto normalizado ni n-gramas literales. Los perfiles incompletos (menos de 30 idiomas) y las puntuaciones muestreadas devuelven `partial`.
- Se exponen los metadatos Node/ICU/Unicode con los que se entrenó el perfil. La normalización de mayúsculas/minúsculas depende del host; no se afirma paridad Node/browser/Android WebView/Electron.
- Los perfiles reales siguen siendo datos privados. Los fixtures de estas pruebas son sintéticos y no son gold humano.

### Validación terminal observada

- Área 1 [workflow #47199316479](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47199316479): type-check/build, **2.089/2.089 PASS**, cero fallos; auditoría de paquetes, muestras de idioma y preflight completados.
- Integración de Áreas 1/2/3 [workflow #47199316453](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47199316453): **2.089/2.089** Área 1, **1.160/1.160** Área 2, **2.434/2.434** Área 3 e integración real **23/23**; **5.706/5.706 PASS**, cero fallos, workflow `success`.

### Límites que no se deben convertir en cierres falsos

Los pasos live de Tatoeba/Common Voice quedaron omitidos en esas ejecuciones; esta tanda no descargó/importó corpus ni entrenó perfiles nuevos. Los resultados de n-gramas anteriores proceden de ejecuciones temporales y no acreditan persistencia local. Siguen pendientes la evaluación gold independiente, revisión nativa por idioma/variante y la paridad real de los hosts objetivo. RUNTIME-30 no debe marcarse lingüísticamente aceptado por superar esta CI.


## Adaptador multiplataforma de JSON privado para perfiles — 2026-12-03

Se añadió `scoreCharacterNgramProfileJsonEvidence` y se exportó desde `src/index.ts`. El consumidor entrega el texto JSON exacto del artefacto privado y su `modelSha256`; la función limita el artefacto a 64 MiB, verifica la huella de contenido antes de parsear y rechaza JSON alterado o no canónico. Después delega al mismo validador de esquema y privacidad. La ruta no usa `node:fs`, `node:crypto`, paquetes ni servicios externos. Se añadieron tres regresiones para lectura correcta, bytes modificados y JSON no canónico.

Validación posterior al cambio: Área 1 **2.092/2.092**, Área 2 **1.160/1.160**, Área 3 **2.436/2.436**, integración real **23/23**; total **5.711/5.711 PASS**, cero fallos ([Área 1 #47200058154](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47200058154), [integración cruzada #47200058169](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47200058169)). Los pasos live de adquisición Tatoeba/Common Voice y entrenamiento se omitieron; no hay nuevos corpus ni perfiles entrenados en esta ejecución.


## LNG-004B / RUNTIME-30 0.6.2 — normalización de lemas aprobados por idioma — 2026-12-03

Se extendió el matching del trie de lemas aprobados: ahora compara con reglas de minúsculas propias del locale, unifica sigma griega y detecta duplicados por equivalencia de caja. No modifica ni reescribe el texto fuente. Se añadieron pruebas en inglés, vietnamita, turco y griego; además, una prueba canónica recorre cinco idiomas/variantes sin ICU y otro caso de perfil n-grama verifica cobertura sintética 30/30 sin asignar idioma.

La operación usa toLocaleLowerCase, no un CaseFolding Unicode completo; no debe anunciarse como igualdad ortográfica de todas las equivalencias (por ejemplo, ß/ss). La equivalencia puede depender de ICU/CLDR del host.

Validación final: [Área 1 #47201617927](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47201617927) — **2.097/2.097 PASS**; [integración #47201618145](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47201618145) — Área 1 **2.097**, Área 2 **1.167**, Área 3 **2.453**, integración **23**; **5.740/5.740 PASS**, cero fallos. Los pasos live de adquisición externa se omitieron y no se añadieron corpus ni perfiles entrenados.


## Continuidad RUNTIME-30 — cierre técnico Unicode 18.0.0 — 2026-12-03

### Cambios incorporados a `main`

- `scripts/audit-project-unicode-normalization.mjs` analiza el AST de TypeScript para detectar accesos ejecutables a `normalize` y `toLocaleLowerCase`; ignora comentarios y literales y detecta notación de punto e indexada.
- `tests/unicode-normalization-audit.test.mjs` añade regresiones para falsos positivos y accesos ejecutables.
- `src/unicode-case-fold.ts` valida en runtime los dos modos permitidos (`default` y `turkic`) y rechaza otros valores con `RangeError`.
- `tests/unicode-case-fold.test.mjs` demuestra que Full Case Folding sigue funcionando aunque `String.prototype.normalize` no esté disponible.
- La normalización canónica NFC/NFD mantiene las tablas UCD 18.0.0 congeladas. El generador y el archivo versionado vuelven a reproducirse exactamente; CI dispone de un paso independiente para comprobarlo antes de ejecutar toda la suite.

### Corrección de la nota LNG-004B anterior

La nota anterior de esta directiva indicaba que el matching de lemas utilizaba `toLocaleLowerCase`. Ese dato quedó obsoleto: `language-segmenter.ts` usa ahora `foldUnicodeCase` para las claves del léxico aprobado y aplica el override Turkic cuando la lengua base es `tr`. El plegado afecta únicamente a claves de comparación; no reescribe el texto original ni desplaza los límites de grafemas y offsets UTF-16. No debe describirse como transliteración, normalización de compatibilidad ni validación semántica.

### Validación terminal observada

- Área 1, workflow [#47213221846](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47213221846), commit `656b044302b8062f667bff0559f9bbac54702342`: **success**.
- TypeScript type-check/build: **success**.
- Auditor AST de normalización dependiente del host: **success**.
- Reproducción exacta de tablas Unicode 18.0.0: **success**.
- Suite completa: **2.132/2.132 PASS**, cero fallos.
- Benchmarks de lectura streaming y agregación n-grama: **success**; las pruebas de 16 MiB y 64 MiB confirman offsets contiguos y un máximo de un bloque de entrada pendiente.
- Auditoría estructural de paquetes lingüísticos propios y verificación de muestras originales: **success**. El informe detallado distingue presencia del paquete de completitud lingüística: 30/30 paquetes base encontrados; 97 variantes objetivo; 14 familias exigidas por variante (1.358 pares familia-variante esperados); solo 60 pares declarados y 60 con integridad verificada; 0 pares con aprobación de revisores; 1.298 pares ausentes/no verificados.
- La salida exitosa del auditor **no** significa que los 1.358 pares estén completos o aprobados. La presencia de 30 paquetes tampoco certifica las 97 variantes.

### Límites que permanecen abiertos

En ese workflow, las etapas de adquisición live de Tatoeba y Common Voice, el smoke test de entrada externa y el entrenamiento privado se omitieron explícitamente. El preflight de consultas no equivale a descargar, importar o persistir corpus. Por tanto, esta validación no añade registros reales ni perfiles nuevos al almacenamiento privado del propietario.

La cobertura técnica del catálogo y los fixtures originales no equivale a revisión nativa ni a un corpus gold independiente de 30 idiomas. Siguen pendientes la adquisición autorizada y persistencia privada de los corpus, la revisión lingüística humana por idioma/variante y las pruebas reales de paridad en Windows, Android/WebView, macOS y Electron. En granularidad word, chino/japonés/tailandés recurren a `Intl.Segmenter` cuando no existe léxico aprobado para la variante; si el host no ofrece ICU/CLDR, el runtime preserva las secuencias desconocidas como `other` y responde `partial`, sin inventar límites. Esta conducta está cubierta por pruebas, pero la segmentación CJK/Thai idéntica entre hosts sigue sin estar cerrada. **RUNTIME-30 pasa la validación técnica de esta ejecución, pero no queda declarado lingüísticamente aceptado ni cerrado para producción multiplataforma.**


---

## Trabajo real adicional — adquisición UD, parser CoNLL-U y validación — 2026-12-03 BRT

### Cambios de implementación en `main`

Se corrigió el lector CoNLL-U para distinguir filas de palabra sintáctica (ID entero), tokens multiword superficiales (rangos como `1-2`) y nodos vacíos. El perfil conserva las unidades de palabra para entrenamiento, mientras que la reconstrucción de `# text` usa el token superficial y `SpaceAfter=No`. El campo `FORM = _` se resuelve con una búsqueda acotada de alternativas literal/no especificada contra `# text`; solo se acepta una reconstrucción exacta y única (máximo 256 estados). Una ambigüedad o discrepancia bloquea el lote antes de escribir perfiles. Los diagnósticos no imprimen oraciones ni formas fuente.

Archivos principales:
- `1/scripts/read-conllu-word-segmentation-corpus.mjs`
- `1/scripts/prepare-ud-word-segmentation-profiles.mjs`
- `1/tests/read-conllu-word-segmentation-corpus.test.mjs`
- `1/tests/prepare-ud-word-segmentation-profiles.test.mjs`
- `.github/workflows/area-1-runtime-and-corpus.yml`

### Evidencia real

- Commit de corrección del parser/pruebas: `33eca0d2592a1272bc2a10ba25a51af5c9f4369a`.
- Commit de workflow y activación live, con resumen ampliado: `550df809ec573ae57f63cbc34c5831cb9b0a4367`.
- Ejecución [Área 1 #47251882792](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47251882792): type-check/build; **2.210/2.210 PASS**, cero fallos; auditoría de paquetes propios, verificación de muestras, preflight y adquisición/preparación UD: success.
- UD: cinco archivos train fijados por commit; 19.346 oraciones; 388.068 tokens léxicos; 61.777 hashes únicos; 5/5 hashes de perfiles recalculados y coincidentes; 0 reconstrucciones discrepantes. Los contadores de formas ausentes son cero y se identificaron dos guiones bajos japoneses literales. No se persistieron texto de oración ni tokens literales en los perfiles.
- Retención: `RUNNER_TEMP` exclusivamente; sin datos en Git ni artefactos. Esta ejecución no produce persistencia en el PC del propietario.

### Common Voice y corpus de 30 idiomas

El workflow [Common Voice batch intake #47252185716](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47252185716) pasó **46/46 pruebas** de importación, privacidad y procedencia y **9/9** del lector streaming. No se descargaron paquetes ni TSV de Common Voice; contador real importado **0**. El Tatoeba live documentado en DATA-167 obtuvo 115.414 registros 30/30, pero permaneció en el runner temporal: no es corpus persistido local.

### Documentación de uso local

Se añadió el comando PowerShell para ejecutar la adquisición UD privada desde el PC del propietario (Node.js 22.13.0 o superior), descargar solo las cinco particiones train y escribir perfiles en una carpeta externa al repositorio. Se añadieron al expediente UD el resultado live, recuentos por variante, SHA-256 de fuentes/perfiles y límites de retención. Commits:
- `236584389f018bbd6e8c55d7e3b48e7b527c3cec` — procedimiento de persistencia local.
- `d881de19cf016bffb8d45a3ebbbc1fffef119344` — informe cuantitativo y hashes live.

### Límites que permanecen

La preparación UD produce perfiles estadísticos hash-only; no constituye segmentación gold ni se carga automáticamente en `processLanguageDocument`. La revisión de licencias CC BY-SA 4.0 y derechos subyacentes precede cualquier distribución. Se mantienen pendientes la persistencia en el equipo del propietario, la revisión lingüística nativa/gold para las 30 lenguas y 97 variantes, y la paridad multiplataforma completa. No se declara RUNTIME-30 lingüísticamente aceptado por esta entrega técnica.


## DATA-178 — reentrenamiento UD con normalización Unicode 18.0.0, validado live — 2026-12-03

Commit de código: `dbfd7d5fd8ea590effd14bfb2948d11b14720d24`; ajuste de regresión: `83c0609445d3b76f589a8ac8e992cc721df4dadc`.  
Workflow: [Área 1 #47252750307](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47252750307).  
Resultado job principal success; type-check/build, auditor de normalización host-independent, generación de tablas, suite y benchmark correctos: **2.211/2.211 PASS**, 0 fallos. Windows/Ubuntu Node 26 success; macOS queued al corte.

El entrenador UD ahora usa `foldUnicodeCase` / `UNICODE_CASE_FOLD_DATA_VERSION` propios. Formato 1.1.0 y dominio SHA `ud-word-token-v2-unicode-18.0.0`, incompatibles con perfiles 1.0.0. El live job regeneró 5 perfiles de 5 particiones train, 4 bases; 19.346 oraciones, 388.068 tokens léxicos, 61.777 hashes; los 5 nuevos hashes se recalcularon de forma independiente y todos coincidieron. Cero discrepancias `# text`, cero formas ausentes y 2 `FORM = _` japoneses literales reconstruidos de forma única. Texto bruto y formas literales no quedan en perfiles.

Hashes exactos, bytes de corpus, métricas y estado de retención se registran en `docs/UD_WORD_SEGMENTATION_PRIVATE_ACQUISITION.md`, sección DATA-178. Todo el corpus y los perfiles vivieron en `RUNNER_TEMP`, sin artifact, sin Git; el propietario aún debe ejecutar el comando PowerShell para persistir en una carpeta privada local.

No se habilitó consumo en `processLanguageDocument`, ni distribución, ni estado gold. Permanecen pendientes validación lingüística nativa/gold, persistencia local y cobertura real de todas las 97 variantes.

## DATA-179 — revalidación live Tatoeba 30 idiomas sobre Unicode 18.0.0 — 2026-12-03

Se activa una nueva ejecución del paso live existente `[live-private-external-training-data-4000]` sobre el estado actual de `main`. El objetivo es adquirir hasta 4.000 registros por cada uno de los 30 idiomas, auditar licencia/procedencia/duplicados y hashes, preparar el perfil privado con el normalizador Unicode propio actualizado, reservar el 20 % para evaluación holdout y ejecutar la auditoría del runtime con muestras reales de los 30 idiomas. El paso está limitado a almacenamiento temporal del runner y no publica corpus ni modelos.

**Estado al crear esta directiva:** ejecución solicitada; no declarar adquisición, entrenamiento ni auditoría aprobados hasta comprobar el resultado y los hashes de salida. Cualquier hueco de cobertura y la diferencia entre muestras técnicas y aprobación gold deben conservarse en el informe final.
