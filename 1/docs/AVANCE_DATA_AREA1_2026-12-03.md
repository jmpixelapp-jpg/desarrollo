# Avance real de Área 1 — 3 de diciembre de 2026

**Repositorio:** `jmpixelapp-jpg/desarrollo`  
**Rama:** `main`  
**Corte de código:** `db080e1c8ab9055bae430d3135b40778be7d591d`  
**Directiva:** `DIRECTIVA_TRABAJO_REAL_Y_CIERRE_2026-12-03.md`

## Cambios implementados

El commit `db080e1` modifica el importador Common Voice y añade dos regresiones específicas:

1. `scripts/import-common-voice-transcripts.mjs`
   - Elimina el BOM UTF-8 inicial de la primera línea del TSV mediante su code point real (`U+FEFF`) antes de leer los encabezados.
   - Mantiene separado el contador de registros de entrenamiento del contador de líneas físicas del archivo.
   - `sourceRowNumber` conserva la línea física original, incluso cuando el archivo contiene filas vacías o rechazadas.
   - No añade columnas privadas al registro ni conserva identificadores de hablantes, rutas de clips o audio.

2. `tests/common-voice-transcript-import.test.mjs`
   - Nueva regresión con BOM UTF-8, línea vacía y frase en Unicode.
   - Comprueba que la fila de origen reportada es la línea física 3 y que el ID del hablante y la ruta del clip no aparecen en la salida.

3. `tests/tatoeba-corpus-acquisition.test.mjs`
   - Nueva regresión de interrupción después de guardar un checkpoint.
   - Comprueba que `--resume` rechaza cambios al contrato de adquisición.
   - Comprueba que la reanudación evita duplicar la primera página, conserva los registros del checkpoint y elimina los archivos parciales/estado al terminar correctamente.

## Validación observada

- Workflow [Area 1 runtime and corpus preparation #47045125135](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47045125135): **success**.
  - Type-check y build de Área 1: success.
  - Suite completa y benchmarks: success.
  - Resultado Node test: **1.880 pruebas**, sin fallo de workflow.
  - Regresión Common Voice: test 346, `ok`.
  - Regresión de reanudación Tatoeba: test 1725, `ok`.
  - Auditoría de paquetes lingüísticos propios: success.
  - Verificación de muestras originales: success.
  - Preflight de consultas Tatoeba: success (sin descarga).
- Workflow [Area 1 Common Voice batch intake #47045125236](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47045125236): **success**. Incluye regresiones de importación, privacidad y procedencia de Common Voice.
- Workflow [Cross-area contract integration #47045125222](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47045125222): todavía en ejecución al momento de este corte; no se declara aprobado en este documento.

## Datos y persistencia: estados que no se deben mezclar

- La adquisición Tatoeba de gran volumen ya documentada por DATA-155 alcanzó 115.414 registros en una ejecución temporal privada de CI y perfiles estadísticos n-grama. El reparto comunicado fue 28 idiomas con 4.000, Urdu (ur) con 2.840 y Tamil (ta) con 574.
- Esos archivos y perfiles residieron en `RUNNER_TEMP`; no quedaron en Git ni en el equipo del propietario.
- El catálogo Common Voice 27.0 tiene 27 coincidencias exactas de locale base, pero los paquetes oficiales aún no han sido descargados/importados por el propietario. El contador Common Voice importado sigue en cero.
- Un perfil estadístico n-grama no equivale a un LLM, no prueba comprensión semántica y no sustituye la revisión lingüística humana.
- Los fixtures y borradores asistidos por IA siguen separados del corpus externo y no se cuentan como registros adquiridos o aprobados.

## Siguiente ejecución de adquisición

Este commit activa el workflow de expansión Tatoeba con límite de hasta 4.000 registros por idioma y entrenamiento del perfil estadístico existente. El informe de la ejecución debe identificar por separado:

- registros adquiridos, auditados y realmente consumidos por el lector;
- conteo real por idioma y licencia;
- resultados de calidad y SHA-256 del manifiesto/modelo;
- disponibilidad efectiva de Tamil y Urdu;
- límites de persistencia y tipo de perfil producido.

La ejecución se aloja únicamente en almacenamiento temporal privado de GitHub Actions. No es persistencia local y no se suben las transcripciones a Git o a artefactos públicos. Para conservar datos en el equipo del propietario debe ejecutarse el orquestador local de preparación privada con `npm run prepare:external-training-data --prefix 1`.

## Límites de cierre

Este avance valida el importador, el reanudado de adquisiciones y las pruebas técnicas ejecutadas en CI. No declara terminada la cobertura empírica de 30 idiomas, no convierte la falta de corpus de Tamil/Urdu en cobertura completa, no acredita Common Voice descargado, no produce validación humana y no declara entrenado un modelo neuronal.


## Validación posterior de candidatos HPLT v3 — 3 de diciembre

El registro de candidatos se amplió para incluir HPLT v3 Tamil (`ta`) y Urdu (`ur`), sin habilitar su ingesta: la CC0 declarada cubre el empaquetado, no garantiza los derechos de los textos fuente. Se añadieron `DATA_162_HPLT_V3_TAMIL_URDU_RIGHTS_AUDIT.md` y dos entradas en `data/external-corpus/source-candidate-review.json`, ambas bloqueadas por derechos, PII, robots y retirada.

El primer CI de ese cambio detectó una expectativa obsoleta en `tests/external-corpus-source-candidates.test.mjs`: el inventario esperaba 8 candidatos y el registro pasó a contener 10. No fue un fallo de importación. El commit `98417e9` actualizó la expectativa y añadió un test dedicado a las dos entradas HPLT v3 y su estado bloqueado.

Validación del commit `98417e92a6fc693dc2282a6b1457d5c2ca41221b`:
- [Area 1 runtime and corpus preparation #47045818534](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47045818534): **success**, type-check/build, **1.881/1.881 pruebas PASS**, cero fallos, auditoría de datos propios, muestras originales y preflight.
- La prueba HPLT v3 Tamil/Urdu es el test 372 y terminó `ok`.
- [Cross-area contract integration #47045818518](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47045818518): **success**, builds de las tres áreas, suites de Área 1/2/3, auditoría QA 30 idiomas/97 variantes e integración real entre áreas.
- [Área 1 Common Voice batch intake #47045125236](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47045125236): **success**, como validación adicional de importación, privacidad y procedencia.

La ejecución live ampliada activada por el commit anterior `cb59341` [#47045336734](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47045336734) continúa en el paso de adquisición privada Tatoeba y entrenamiento del perfil. **No se incorporan nuevas cifras hasta observar su conclusión y su informe.** El resultado conocido previo de DATA-155 permanece el único lote live confirmado en este corte: 115.414 filas, 30/30 en RUNNER_TEMP, no persistidas localmente.


## DATA-163 — robustez de importación y telemetría de adquisición — 2026-12-03

Cambios implementados en el commit de este corte:

- Common Voice ya no mantiene todos los registros aceptados en un array de memoria. Los escribe como JSONL temporal en un directorio privado del sistema y finaliza el archivo de entrenamiento en streaming cuando conoce el SHA-256 del TSV original.
- El importador contabiliza los bytes leídos en el mismo transform que calcula el hash del archivo comprimido/sin comprimir y cancela la importación si el tamaño real leído no coincide con el tamaño inicial de archivo. El manifiesto informa bytes del artefacto fuente, no bytes descomprimidos.
- Se conserva la eliminación de speaker ID, rutas de audio y demografía; la fila física y el hash de entrada se mantienen en cada registro.
- Tatoeba aísla errores de callbacks de progreso: no convierten una respuesta válida del origen en error de adquisición ni dejan un checkpoint innecesario. El resumen guarda advertencias mínimas (evento, idioma y tipo de excepción) sin propagar mensajes potencialmente sensibles.
- Nuevas regresiones: 2.400 filas Common Voice en modo spool, conteo de bytes del paquete comprimido, y callbacks Tatoeba fallidos en los tres eventos de progreso.

La validación de este commit debe volver a ejecutar type-check/build, suites de Área 1 y la integración cruzada. El workflow live de Tatoeba con límite de 4.000 por idioma se reactiva para este corte y su resultado debe observarse antes de actualizar los totales adquiridos.


## DATA-164 — cobertura candidata HPLT v3 para no/sv/zh — 2026-12-03

El catálogo Common Voice 27.0 mantiene las bases `no`, `sv` y `zh` sin coincidencia exacta. Se registraron cinco opciones HPLT v3 metadata-only: `nob_Latn`, `nno_Latn`, `swe_Latn`, `cmn_Hans` y `cmn_Hant`. Noruego Bokmål/Nynorsk y chino simplificado/tradicional permanecen separados y requieren mapeo explícito; no se fusionan automáticamente en sus códigos base.

La tabla de tamaños, documentos y tokens está en [DATA-164](DATA_164_HPLT_V3_NO_SV_ZH_SOURCE_CANDIDATES.md). Todas las entradas permanecen bloqueadas por derechos del texto fuente, PII, robots/takedown y revisión de correspondencia lingüística. La CC0 indicada por HPLT aplica al empaquetado, no concede por sí sola derechos sobre los textos web extraídos. No se descargó ni importó contenido; las cifras no se cuentan como corpus propio o entrenable.


## DATA-163 / DATA-164 — validación observada del corte integrado

El commit de código `2cc7c1aa541637bf5777df404ce5a1334e758dde` pasó:
- Área 1: **1.883/1.883 pruebas**, type-check/build, auditoría de paquetes propios, muestras originales y preflight.
- Common Voice batch intake: `success`, incluida la regresión de importación con 2.400 filas.
- Integración cruzada: `success` en las tres compilaciones y suites; las pruebas de integración real también pasaron.

El commit candidato `0f30e04f81f8f56d5a53b7080ae8229126efc235` tuvo un fallo de suite en una aserción anterior que filtraba todos los registros HPLT v3 y seguía esperando solo Tamil/Urdu. La corrección `2aaa6a03908eb75dcd96f77f580cca613607e561` acotó esa prueba a los dos IDs correspondientes y mantuvo un test separado para los cinco nuevos candidatos. Validación final del commit corregido:
- [Area 1 runtime and corpus preparation #47047372568](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47047372568): **success**, **1.884/1.884 PASS**, 0 fallos. Los tests HPLT v3 Tamil/Urdu y los cinco candidatos noruego/sueco/chino terminaron `ok`.
- [Cross-area contract integration #47047372458](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47047372458): **success**, builds de las tres áreas, suites, auditoría QA 30 idiomas/97 variantes e integración real entre áreas.

## Estado del nuevo lote live DATA-163

El workflow [Area 1 runtime and corpus preparation #47046929049](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47046929049), activado por `2cc7c1a`, completó type-check/build, suite **1.883/1.883**, auditoría propia, muestras y preflight. Al registrar este corte, la etapa live de adquisición ampliada Tatoeba (hasta 4.000 por idioma) continúa `in_progress`; la API de Actions no ha expuesto todavía el informe final de adquisición, auditoría, manifiesto, lector y perfil. Por tanto, no se añaden registros nuevos a los totales de DATA-155 y no se declara que el lote esté entrenado.

Los corpus/perfiles de esa ejecución están configurados para `RUNNER_TEMP`, no para Git ni para persistencia local. Cuando el job termine, solo se actualizarán contadores a partir de su informe completo y verificaciones SHA-256.


## DATA-166 — cierre de la carrera de lectura del TSV — 2026-12-03

El workflow cruzado detectó una diferencia que la suite individual no exponía: el importador podía arrancar el stream de origen antes de que el iterador asíncrono de `readline` quedara conectado. Con un archivo de fixture pequeño y una lectura rápida, la primera línea (la cabecera) podía perderse; el síntoma observado fue `El TSV no contiene la columna obligatoria client_id.`.

Se corrigió en el commit `210cbc2a13542da06d8ff57b676395954d50b039`:
- `streamTsv()` configura los streams sin comenzar a consumir el archivo.
- El importador crea primero el lector de líneas, el directorio spool y los streams de salida.
- Solo entonces llama a `start()`, que conecta fuente → hash → descompresión/PassThrough; así la cabecera no se emite antes de que exista un consumidor.
- En fallo, se destruyen también el transform de hashing y la etapa de descompresión.
- La regresión de 2.400 filas valida el encabezado del TSV, comprueba que el fixture escrito coincide byte por byte y recorre todos los registros hasta el final.

**Validación final observada del commit `210cbc2`:**
- [Área 1 runtime and corpus preparation #47048337622](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47048337622): **success**, type-check/build, **1.884/1.884 pruebas PASS**, auditorías de paquetes propios, muestras originales y preflight.
- [Common Voice import batch #47048337652](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47048337652): **success**. Las regresiones de importación/privacidad/procedencia y los dos CLIs pasaron.
- [Cross-area contract integration #47048337643](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47048337643): **success**. Builds de las tres áreas, suites de Áreas 1/2/3, auditoría de corpus QA 30 idiomas/97 variantes y pruebas reales de integración.
- En la suite cruzada, el test masivo Common Voice quedó en `ok 347`; no volvió a perder la cabecera.

**Estado de adquisición real:** el workflow [#47046929049](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47046929049), activado por `2cc7c1a`, seguía en `in_progress` en el último control. Los logs disponibles no avanzaron más allá del preflight de las 06:03 UTC y no mostraron un informe final de adquisición, auditoría, manifiesto, lector ni perfil. No se publica ningún incremento de registros y no se considera ese lote entrenado. El resultado Tatoeba previo verificable sigue siendo DATA-155: 115.414 registros temporales en `RUNNER_TEMP`, no persistidos localmente.


## DATA-167 — nueva captura live Tatoeba 30/30 y perfil verificado — 2026-12-03

El workflow [#47046929049](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47046929049), activado por `2cc7c1a`, concluyó **success** como `prepared-and-trained`. Resultado: **115.414 registros**, 30/30 idiomas con datos, cero errores de adquisición y cero archivos parciales. La auditoría terminó `pass` con 0 incidencias; el manifiesto quedó `ready` con 30 archivos; el lector consumió exactamente 115.414 registros/128.278.516 bytes; el entrenador usó exactamente los mismos 115.414 registros para un perfil estadístico de n-gramas Unicode.

Distribución: 28 idiomas con 4.000 registros, Urdu 2.840 y Tamil 574. Licencias: 98.457 CC BY 2.0 FR y 16.957 CC0 1.0. SHA-256 del manifiesto `60bd376f7c011883937f8e5c84f7ce44f8bf83a242d41e5dd79d2db9692363f3`; SHA-256 del perfil y recálculo independiente `b422aeff4aa4212f4036cc50e95ad41f9ba2c5de359666fe5145598bb488aeda`. El perfil no conserva frases ni n-gramas literales y no es neuronal/LLM.

**No sumar dos veces:** el snapshot DATA-155 anterior también tenía 115.414 registros y la misma distribución, pero diferentes hashes. DATA-167 es la captura live verificada más reciente, no otros 115.414 registros únicos añadidos al anterior. Detalles y tabla individual: [DATA-167](DATA_167_TATOEBA_30_LANGUAGES_LIVE_PROFILE_2026-12-03.md).

**Retención:** corpus, manifiesto y perfil estuvieron en `RUNNER_TEMP`; no se guardaron en Git ni se subieron como artefactos. No hay persistencia local en el ordenador del propietario. Common Voice real importado sigue en cero hasta que se descarguen e importen los TSV oficiales.


## DATA-168 / DATA-169 — cierre de la frontera de persistencia Common Voice — 2026-12-03

Se protegieron tres niveles para evitar que corpus o transcripciones terminen en rutas versionadas:

1. **Lanzador Windows PowerShell:** valida `OutputRoot` antes de `npm install` y antes de importar TSV. Rechaza la raíz exacta del repositorio y cualquier subcarpeta versionada; solo permite `1/data/external-corpus/acquired/` o destinos externos. El proceso de prueba ejecuta los rechazos esperados en procesos hijos y limpia su `LASTEXITCODE` para que el workflow no herede falsamente un código de error. [Windows launcher #47049934659](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47049934659): **success**.
2. **CLI Common Voice individual:** `parseOptions()` y `importCommonVoice()` bloquean la raíz y subcarpetas versionadas, incluso cuando se entrega manualmente un objeto de opciones para saltarse el parser.
3. **Resolución física:** antes de crear archivos el importador resuelve el destino físico de la ruta, subiendo hasta el ancestro existente más cercano. También rechaza destinos externos cuyo symlink acaba apuntando a una carpeta versionada del repositorio. La prueba de symlink es el test 348 y terminó `ok`.

**Validación del commit `36f8b05e57c674ac0fe40c194a2622e2579a9b53`:**
- [Area 1 runtime and corpus preparation #47050213218](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47050213218): **success**, type-check/build y **1.887/1.887 pruebas PASS**, 0 fallos; auditoría de los 30 paquetes propios, muestras originales y preflight también pasaron.
- [Area 1 Common Voice batch intake #47050213037](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47050213037): **success**. Suite del importador individual **27/27** y suite batch **7/7**; ambos CLIs verificados.
- [Cross-area contract integration #47050213303](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47050213303): **success**. Builds de las tres áreas, auditoría de los 30 idiomas, ingestión de recursos, suites de Área 1/2/3, QA 30 idiomas/97 variantes y pruebas reales de integración.
- [Windows private corpus launcher #47049934659](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47049934659): **success**. El test de PowerShell rechazó la raíz del repositorio y la subcarpeta no privada antes de cualquier llamada a npm o importación Common Voice.

**Contabilidad y persistencia:** DATA-167 sigue siendo la última captura Tatoeba real verificada: 115.414 filas, 30/30, 0 errores, 0 incidencias, 115.414 leídas y usadas por el perfil estadístico; esos archivos siguen en `RUNNER_TEMP`. El contador Common Voice realmente importado sigue en cero hasta la descarga/importación local de los paquetes oficiales Tamil/Urdu. Este guard de rutas reduce el riesgo de escribir dentro de Git, pero no copia automáticamente corpus temporal de CI al PC del propietario.
