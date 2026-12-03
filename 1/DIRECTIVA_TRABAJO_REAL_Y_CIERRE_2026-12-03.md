# Directiva de trabajo real y cierre — 3 de diciembre de 2026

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
