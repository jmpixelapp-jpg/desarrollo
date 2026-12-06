# DATA-184 — Registro de implementación y avance paralelo

**Corte:** 6 de diciembre de 2026  
**Rama:** `data30/owner-master-order-2026-12-06`  
**PR:** https://github.com/jmpixelapp-jpg/desarrollo/pull/376

## Cambios de implementación

1. Se añadió DATA-184 con la orden maestra, jerarquía de permisos, separación de clases de corpus, criterios de evidencia y protección del trabajo concurrente.
2. Se corrigió el README de DATA-30 para reconocer la autorización de DATA-159 y DATA-184, sin confundir corpus externos con corpus original propio.
3. Se delimitó en AGENTS.md y PROJECT_PERMISSIONS.md que las restricciones de RUNTIME-30 no son una prohibición general para DATA-30. No se amplió la allowlist de RUNTIME-30 ni la política específica de Área 3.
4. Se conectó `prepare:wikisource-training-corpus` al importador específico. Conserva revisión por obra/jurisdicción, evidencia de derechos, tag exacto, pin de pageId/revisionId/licencia y almacenamiento privado.
5. Se habilitaron las rutas Tatoeba CC0 y Common Voice CC0 a través de su importador de entrenamiento, con una nueva comprobación de autorización por fuente contra `2/data/external-training-sources/registry.json`.
6. El entrenamiento genérico ya no utiliza el hard-stop de RUNTIME-30; antes de entrenar exige que cada registro declare datasetId y que el origen tenga estado/licencia autorizados. También compara la licencia de cada registro con la licencia del registro fuente.
7. Se mantienen bloqueados PleIAs y las operaciones de corpus que no tienen una ruta específica habilitada. PleIAs no se habilita hasta resolver la lectura completa de Parquet y la verificación del shard.
8. Se añadió DATA-185 y un registro de fuente MOT v1.11: 16 idiomas base solapados, 16 assets, 4,724,356,014 bytes comprimidos estimados y atribución CC BY 4.0. El importador y la descarga aún no están implementados; no se cuenta como adquisición.
9. Se actualizaron pruebas para distinguir los comandos CC0 autorizados, el importador Wikisource específico y los hard-stops que siguen vigentes.

## Evidencia de adquisición y entrenamiento

- El registro histórico Tatoeba indica 86,952 documentos aceptados en 20 idiomas y perfiles provisionales entrenados el 2026-12-03. Esta cifra es evidencia registrada previamente, no una nueva descarga ejecutada en este cambio.
- Los comandos Tatoeba y Common Voice ahora están conectados a código ejecutable y autorizaciones por fuente. No se ha ejecutado una nueva descarga o entrenamiento en esta sesión.
- El entrenamiento disponible es un perfil estadístico de n-gramas de caracteres con holdout. No es un LLM ni demuestra comprensión semántica.
- MOT tiene inventario de assets y licencia de colección revisados, pero no hay importación ejecutada.
- PleIAs sigue bloqueado: el Dataset Viewer no puede escanear un row group de 808,219,040 bytes dentro del límite de 300,000,000 bytes. Se requiere un lector Parquet por rangos o lectura local con hash completo.

## Pruebas y CI

- La primera ejecución de integración expuso tests obsoletos que exigían el hard-stop global para Wikisource y una afirmación histórica incorrecta de Área 3.
- Se actualizaron esos tests para reflejar la política actual: cuarentena del lote histórico de Área 3 se conserva, mientras DATA-30 usa autorizaciones específicas por fuente.
- Se añadieron pruebas de la autorización Tatoeba/Common Voice y de rechazo de PleIAs.
- La última ejecución visible del workflow `Area 2 external CC0 corpus intake` fue omitida por condición del workflow. Aún no existe resultado de CI verde para el último commit. No afirmar pruebas aprobadas hasta una ejecución pertinente.
- No se han añadido textos externos a Git, PR ni artefactos públicos.

## Avance paralelo y próximos pasos

1. Ejecutar una descarga real de Tatoeba CC0 en workspace privado y registrar conteos, hash, idiomas/tags y rechazos; después reentrenar el perfil n-grama con holdout.
2. Preparar Common Voice v27 por tags con manifiesto CC0 oficial por locale; medir las filas reales y entrenar de forma privada.
3. Implementar el importador MOT v1.11 con tar.gz streaming, allowlist de assets, hash, extracción JSON segura y atribución CC BY 4.0.
4. Resolver PleIAs con un lector Parquet acotado, verificación completa del SHA del shard y filtrado de licencia por fila.
5. Continuar corpus originales humanos/IA separados, adquisición por 30 idiomas y 97 tags, preparación Unicode/grafemas/párrafos/diálogos/segmentación y auditorías.
6. Añadir evaluación interna IA por tag, con holdouts por documento, evidencias y limitaciones; no presentarla como validación humana independiente.
7. Obtener CI verde y revisar conflictos concurrentes antes de integrar a main.


## DATA-186 — corrección de distribución Common Voice (2026-12-06)

- Revisión de documentación oficial: desde Common Voice 23.0 los datasets se descargan exclusivamente mediante Mozilla Data Collective (MDC). Los términos legales vigentes desde 2025-10-31 piden no publicar, redistribuir ni crear mirrors en otras plataformas; también prohíben intentar identificar hablantes.
- El importador anterior de carpetas locales `validated_sentences.tsv` no constituye por sí mismo una ruta actual de adquisición autorizada. El registro `mozilla-common-voice` se cambió a `hold-until-mozilla-data-collective-api-adapter-and-terms-check`; la validación por fuente rechaza ese estado. Se añadió una regresión para impedir que se vuelva a habilitar accidentalmente.
- Próxima implementación: adaptador autenticado a la API oficial MDC (crear sesión de descarga y descargar el paquete de la ficha exacta), sin rehosting ni redistribución; extracción privada en el runner; seleccionar solo `sentence`, eliminar audio/IDs/demografía y generar recibos agregados. No se ejecutó descarga porque no hay credencial MDC configurada ni adaptador probado.
- Fuentes oficiales revisadas: https://common-voice.github.io/common-voice-docs/en/datasets/ ; https://commonvoice.mozilla.org/en/terms ; https://community.mozilladatacollective.com/faq-can-i-get-the-common-voice-or-other-mdc-datasets-from-other-platforms-like-github-or-hugging-face/ .
- Este cambio no modifica la autorización Tatoeba CC0, Wikisource por obra ni el inventario MOT; tampoco cuenta idiomas nuevos.


## DATA-187 — importador privado MOT v1.11 (2026-12-06)

- Añadido `scripts/prepare-mot-training-corpus.mjs` y el comando `prepare:mot-training-corpus`.
- La selección se restringe a 16 nombres exactos de assets del release v1.11 y a sus tamaños registrados; solo se procesa un asset por ejecución. Descarga HTTPS, host final limitado a GitHub Releases, tamaño exacto, SHA-256 local, límite de 1 GiB por asset, extracción tar en streaming con máximo 8 GiB expandidos y 16 MiB por JSON, checksum de cabecera, rechazo de links/PAX/sparse, traversal y rutas absolutas.
- Los documentos con `paragraphs` o `sentences` se preparan como JSONL privado con licencia CC-BY-4.0 y cita de Palen-Michel, Kim y Lignos (LREC 2022); las atribuciones se escriben en flujo JSONL separado para evitar acumularlas en memoria. Solo se emite un tag base exacto presente en el catálogo. No se infieren variantes regionales.
- El SHA-256 registrado se calcula durante la descarga; no existe checksum upstream verificado en el manifiesto revisado, por lo que el valor no acredita por sí solo autenticidad del editor.
- Añadida prueba CLI para ayuda y rechazo de assets fuera de allowlist. No se ha ejecutado el script contra un asset real ni las suites CI; el importador queda registrado como implementado-no-ejecutado. No se contabiliza cobertura ni entrenamiento.
- Próximo paso: ejecutar primero el asset griego de menor tamaño en un runner con espacio privado, revisar formato real/tar entries y resultado de extracción; corregir parser si el release usa extensiones tar no contempladas. Después integrar registros CC-BY al entrenador con atribución preservada y holdout por documento.


## DATA-188 — CI específico de DATA-30 (2026-12-06)

- Añadido `.github/workflows/data30-external-intake-validation.yml`, activado en PRs que cambian `2/**` y pushes a ramas `data30/**`. Instala dependencias de Área 2, ejecuta `npm --prefix 2 test` y verifica ayuda/rechazo de assets inválidos del CLI MOT sin descargar corpus.
- El workflow se acaba de añadir; todavía no hay ejecución asociada al HEAD. No declarar CI verde hasta que GitHub publique el resultado.
- Este workflow no contiene tokens de MDC ni secretos de corpus y no descarga datos externos durante pruebas.


## DATA-189 — corrección de parseo asíncrono y cierre Common Voice (2026-12-06)

- La comprobación de autorización por fuente necesita lectura asíncrona del registro. Se convirtió `parseArguments` en asíncrona y `main` ahora espera el resultado; se evita un `await` ilegal dentro de una función síncrona.
- Añadida regresión CLI que intenta invocar el antiguo modo de directorio Common Voice y exige rechazo por fuente en hold, sin alcanzar lectura del directorio.
- El workflow creado en DATA-188 se ejecutó para un HEAD previo; su resultado aún debe revisarse. Este nuevo commit debe disparar una ejecución posterior antes de aceptar los cambios.


## DATA-191 — integración MOT con entrenamiento CC-BY (2026-12-06)

- Se añadió autorización específica de `multilingual-open-text-mot` para entrenamiento auxiliar privado con `CC-BY-4.0`; el registro conserva `importerStatus=implemented-not-executed`. La autorización no implica adquisición ni entrenamiento ejecutados.
- El entrenador valida licencia exacta por registro y, para CC-BY, exige `attributionRequired=true` y cita bibliográfica no vacía en cada registro. El modelo y el informe conservan un aviso de atribución por dataset/versión y el número de registros atribuibles.
- Se añadió prueba de que MOT pasa la autorización con CC-BY, mientras Common Voice sigue rechazado por estado hold y PleIAs sigue bloqueado.
- Aún no se ha ejecutado importador MOT contra asset real, por lo que no existe lote apto para entrenar. El próximo paso es validar formato real con el asset griego más pequeño y después ejecutar entrenamiento con holdout.


## DATA-192 — verificación de identidad del release MOT (2026-12-06)

- Antes de descargar un asset, el importador consulta la API oficial de GitHub Releases y exige el ID de release `217453338`, tag `v1.11`, nombre exacto, tamaño exacto y URL canónica del asset fijados en el manifiesto local.
- El host final de descarga se restringe a dominios HTTPS oficiales de GitHub Releases. El SHA-256 local sigue siendo recibo de integridad del archivo recibido, no una comparación con checksum upstream publicado.
- La verificación evita aceptar silenciosamente un asset cambiado bajo el mismo tag. Sigue pendiente ejecutar con el asset griego más pequeño y comprobar si el tar real usa únicamente los tipos de entrada admitidos.


## DATA-190/193 — validación pendiente y conciliación de estados (2026-12-06)

- DATA-190 añadió `node --check` para ambos importadores al workflow. La única ejecución observada, run `47616147529` sobre un HEAD anterior, terminó `cancelled` mientras ejecutaba la suite de Área 2; no es una aprobación ni un fallo funcional concluyente. El HEAD posterior no muestra runs asociados.
- DATA-193 corrigió el estado actual del README: Tatoeba mantiene autorización; Common Voice está en hold MDC; MOT tiene importador y entrenador CC-BY implementados, pero no ejecutados con asset real; PleIAs sigue bloqueado.
- Se mantiene la PR abierta y sin fusionar. GitHub reporta `mergeable=false`; no se forzará integración. La validación de CI y el ensayo de un asset real siguen siendo gates pendientes.

## DATA-194/195 — correcciones de ejecución detectadas en revisión (2026-12-06)

- DATA-194: corregido el cierre del importador MOT. La atribución se emite una sola vez mediante `attributions.jsonl` en streaming; se eliminó una segunda escritura que referenciaba una variable inexistente (`attributions`) y habría abortado el proceso tras preparar los registros.
- DATA-195: restaurado el punto de entrada CLI de `prepare-external-training-corpus.mjs`. La función `main()` existía, pero el bloque de ejecución directa estaba vacío; por tanto, las descargas/preparaciones/entrenamientos invocados por npm no se ejecutaban. Ahora la CLI invoca `main()` y reporta errores con código de salida no cero.
- Ambos cambios están en la rama de esta PR. El workflow DATA-30 run `47616600547` está en cola/en ejecución para el HEAD nuevo; no hay resultado final todavía.
- El workflow histórico de Tatoeba `47616600574` volvió a omitir su job de adquisición. No se ha descargado un corpus ni entrenado un modelo nuevo en este turno.
- Pendientes inmediatos: obtener CI verde en HEAD actual; ensayar MOT con `ell_gr_voanews.tgz` y revisar el formato TAR real; ejecutar Tatoeba CC0 por un proceso de adquisición privado con recibo y entrenamiento; implementar el adaptador MDC solo cuando exista credencial y flujo oficial verificado.
- Trabajo paralelo que sigue activo y no debe confundirse con adquisición externa: corpus originales humanos/IA separados; normalización Unicode/grafemas y segmentación; estructura narrativa (párrafos/diálogo/puntuación); integridad/deduplicación/incompletos; evaluación IA interna y métricas por idioma/tag; documentación y coordinación. Cada línea requiere sus propios recibos y pruebas; el corpus externo no incrementa inventario original ni cobertura regional inferida.

## DATA-197/198 — reactivación controlada de Tatoeba CC0 (2026-12-06)

- La inspección de Actions confirmó que `.github/workflows/area2-external-corpus-intake.yml` tenía `if: false` por una política histórica OWNER-CC0-PD-TRAINING-2026-12-05. Esa condición estaba en conflicto con la autorización posterior DATA-159/DATA-184 específica de DATA-30.
- Se eliminó únicamente ese bloqueo del workflow de Área 2, conservando la descarga del export oficial CC0 de Tatoeba, el uso auxiliar privado y los gates del importador. No se modificó `1/` ni la política de RUNTIME-30.
- El workflow ahora publica solo `preparation-report.json` como artefacto agregado; el TSV fuente y el modelo quedan en el workspace efímero del runner y no se suben como artefactos.
- El registro de Tatoeba apunta al workflow autorizado y deja explícito que su contenido no incrementa el inventario de corpus original propio.
- Ejecución iniciada: Actions run `47616692251`, job de descarga/preparación en progreso al momento de este registro. Hasta completar el job y verificar el artefacto no se informan conteos, hash, idiomas ni entrenamiento como resultados confirmados.

## DATA-199/200 — reconciliación de pruebas de política (2026-12-06)

- La suite de Área 2 reveló dos pruebas heredadas que afirmaban un bloqueo global de todas las funciones de importación/entrenamiento y daban por autorizada la ruta antigua Common Voice.
- Se reemplazó la expectativa de bloqueo global por pruebas de acceso al núcleo DATA-30, autorización específica de Tatoeba, rechazo de Common Voice en estado hold y mantenimiento del bloqueo del auditor Common Voice legacy que depende de la política de referencia de `1/`.
- La prueba de entrypoints ahora verifica que Tatoeba CC0 está autorizado y que Common Voice permanece rechazado hasta completar el adaptador MDC oficial.
- La suite de validación del HEAD actualizado aún debe terminar. Las ejecuciones previas fueron canceladas por `concurrency.cancel-in-progress` al entrar nuevos commits; la ejecución fallida anterior (`47616342581`) registró 1309 pruebas aprobadas y 2 fallidas por expectativas obsoletas, no por fallos de build. Revalidar tras estos cambios; no declarar CI verde todavía.

## DATA-204 — primera adquisición y entrenamiento Tatoeba CC0 ejecutados (2026-12-06)

- Ejecución GitHub Actions verificada: run `47616719662`, conclusión `success`, commit de ejecución `1e6e639ad099c27fd12a9955c039239dd84670a8`. El job descargó el export oficial `https://downloads.tatoeba.org/exports/sentences_CC0.csv`, preparó registros, ejecutó entrenamiento auxiliar de perfiles n-gramas y evaluación holdout, y publicó el informe agregado `tatoeba-cc0-aggregate-report-2026-12-06` (artifact ID `15972989547`).
- Export: 41,873,598 bytes; SHA-256 local `93b98ffd37a3cf122fc7737831bea294c0f0bcee0339ad202a9fb5f43634596f`. Es un hash calculado del archivo recibido, no un checksum upstream del editor.
- Preparación: 86,954 registros aceptados; 475,361 rechazados; 0 duplicados detectados; 20 idiomas base representados; 0 tags regionales explícitos; 0 registros con tags regionales explícitos. De los aceptados, 86,954 tienen licencia CC0-1.0 y no requieren atribución.
- Motivos de rechazo: 475,350 idiomas fuera del catálogo objetivo de 30 idiomas, 7 posibles correos/teléfonos y 4 textos vacíos o demasiado cortos. El catálogo contiene 97 tags regionales, pero el export de Tatoeba no proporciona evidencia regional: los 86,954 registros se asignaron mediante fallback de idioma base. Por ello no aumenta la cobertura de ninguna variante regional.
- Distribución de idiomas aceptados: `bn` 7,151; `en` 41,515; `fr` 14,202; `ru` 23,127; `uk` 393; `sv` 208; `pl` 57; `hi` 57; `nl` 50; `de` 46; `es` 37; `da` 34; `he` 27; `pt` 17; `it` 19; `no` 5; `cs` 4; `ar` 2; `ja` 2; `zh` 1.
- Perfiles entrenados: `bn`, `en`, `fr`, `ru`, `uk`. Los otros 15 idiomas representados no alcanzaron el mínimo de entrenamiento/evaluación del pipeline. No presentar el resultado como entrenamiento suficiente de 20 idiomas.
- Holdout determinista 10%: 8,715 elegibles; 8,651 puntuados; top-1 global 98.3586%; macro promedio reportado 98.7847%. Por idioma evaluado: `bn` 713/713; `en` 4,104/4,107; `fr` 1,471/1,472; `ru` 2,187/2,325 (94.0645%); `uk` 34/34. Evaluación provisional del clasificador de perfiles de caracteres, no comprensión semántica ni validación de 30 idiomas.
- Hallazgo crítico: la matriz de confusión registra 138 textos rusos clasificados como ucranianos; se debe revisar la discriminación entre idiomas cercanos, calibración y robustez frente a texto corto/código mixto. Accuracy global no oculta este fallo.
- El informe agregado excluye texto fuente, IDs de documento y hashes por documento; no incluye TSV, corpus preparado ni artefacto de modelo. Efecto declarado en DATA-30 inventory/product corpus: none. Los datos quedan solo en workspace efímero del runner, no versionados en Git.

## DATA-205 — corrección de fixture de prueba (2026-12-06)

- La primera suite posterior a DATA-199/200 falló por una fixture vacía usada para probar `parseTatoebaCc0Tsv`; la función correctamente rechaza TSV vacío. Se sustituyó por una fila TSV válida con cuatro columnas y se corrigieron los escapes `\\t` a `\t`.
- La suite completa debe repetirse sobre el HEAD actual; no declarar CI verde hasta obtener `success`.

## DATA-204 — evidencia verificada de adquisición y entrenamiento Tatoeba CC0 (2026-12-06)

- GitHub Actions run `47616719662` terminó `success` en commit `1e6e639ad099c27fd12a9955c039239dd84670a8`; artifact agregado `tatoeba-cc0-aggregate-report-2026-12-06`, ID `15972989547`, digest ZIP `sha256:f4353987011c66d56081b70882ca583d08a277cfecd464b15d03ca241e781762`.
- Descarga oficial: 41,873,598 bytes; SHA-256 local del export `93b98ffd37a3cf122fc7737831bea294c0f0bcee0339ad202a9fb5f43634596f` (no es checksum upstream). Preparación: 86,954 aceptados, 475,361 rechazados, cero duplicados, 20 idiomas base y cero tags regionales explícitos. Rechazos: 475,350 fuera del catálogo, 7 posibles datos de contacto y 4 textos vacíos/cortos.
- Perfiles entrenados: `bn`, `en`, `fr`, `ru`, `uk`; los otros 15 idiomas representados fueron insuficientes para perfil evaluable. Holdout: 8,651 puntuados, accuracy provisional 98.3586%; ruso 94.0645%, con 138 confusiones `ru`→`uk`. No equivale a comprensión ni certifica cobertura 30/97.
- Tatoeba es exclusivamente auxiliar externo CC0 y no modifica inventario original propio, runtime o gates. Informe agregado sin textos fuente ni IDs. El workflow fue reactivado con permiso específico DATA-159/DATA-184 y publica solo informe agregado.

## DATA-206/207/209 — MOT normalizado y parser TAR GNU (2026-12-06)

- DATA-206: el primer ensayo real confirmó que el asset MOT usa entradas GNU longname tipo `L`. Se añadió soporte acotado de nombres largos UTF-8 hasta 4 KiB, manteniendo verificación de checksum de cabecera, límites expandidos, rechazo de links, PAX, sparse, traversal y rutas absolutas. No se habilitaron tipos de enlace.
- DATA-207: se detectó que el importador MOT escribía filas de metadatos no normalizadas que el entrenador descartaría (faltaban `schemaVersion`, `documentId`, `textSha256`, etc.). Ahora utiliza `prepareExternalTrainingRecords`, deduplica hashes de texto, exige CC-BY con creador/título/URL, y agrega la cita de colección por registro. La URL oficial del release quedó registrada para autorización de entrenamiento.
- Ensayo de adquisición real: workflow `47617190840` terminó `success` en commit `d441628e136d717d6c0ec5afe3a11fb22bd70705`; artifact agregado ID `15973966537`. Asset `ell_gr_voanews.tgz`: 43,205,160 bytes, SHA-256 local `df4347b532756c4671de4a866eeaa704793ef58e508c1d6cf49af0f816c3e50b`; release ID 217453338, asset ID 253029013. 30,898 JSON vistos; 30,692 registros preparados; 16 archivos rechazados; 190 duplicados; 65,561,537 bytes de texto preparado. Tag `el` base, cero cobertura regional.
- Entrenamiento individual griego ejecutado y conservó la atribución CC-BY-4.0/cita en 30,692 registros. El holdout tenía 3,014 documentos, pero `comparisonLanguageCount=1`; el evaluador correctamente no calculó accuracy (`insufficient-trained-language-profiles`). Por eso el entrenamiento es real, pero aún no hay métrica de clasificación griega.

## DATA-208/210/211 — pipeline MOT/Tatoeba y evaluación multilingüe (2026-12-06)

- Se añadió `.github/workflows/data30-mot-ccby-intake.yml` para descargar el asset griego MOT en espacio privado, preparar registros, descargar Tatoeba CC0 como perfiles de comparación, entrenar ambos corpus juntos con la cita CC-BY conservada por registro y publicar únicamente informes agregados. No se suben textos ni modelo.
- DATA-210 corrigió la ruta de entrada del JSONL en el comando `npm --prefix 2 run`, que ejecuta desde el paquete `2/`.
- Ejecución combinada actual: run `47617321244`, iniciada sobre commit `b13ca4241df1e3071037afb7ddc5c28e57f8e8b3`; al momento de esta nota, adquisición MOT completada, descarga Tatoeba en curso y entrenamiento combinado pendiente. No se informan resultados de esa evaluación hasta su artifact.

## DATA-212 — CI de regresión de DATA-30 (2026-12-06)

- La suite completa y build del commit `9803aa1bf900f2aaad381a62a4b38777f8b66bc7` terminaron `success` en Actions run `47617142874`. Incluyó normalización MOT, URL de autorización, fixture TSV válida y pruebas de política. El commit posterior `d441628e136d717d6c0ec5afe3a11fb22bd70705` solo corrigió la ruta del workflow de entrenamiento; el commit `b13ca4241df1e3071037afb7ddc5c28e57f8e8b3` solo amplió ese workflow para comparación Tatoeba.
- La PR #376 permanece abierta y aún no se debe fusionar hasta verificar el HEAD final y resolver `mergeable`.

## Estado paralelo de corpus original y calidad (corte documental disponible)

- El último inventario versionado consultado es `owned-written-corpus-inventory-2026-12-03.json`: reporta 3,076 escritos únicos del proyecto entre núcleo y suplementos, 30 idiomas y 97 tags objetivo. La procedencia es `assistant-generated-original-project-writing`; no son escritos humanos certificados, gold ni revisados nativamente. Este dato es histórico al 2026-12-03, no una nueva adquisición de esta ejecución.
- El último reporte de adquisición de corpus propio consultado (`data109-owned-written-corpus-acquisition-ci.json`, 2026-12-03) reporta 2,989 documentos procesados técnicamente y 46,124 grafemas sin resolver, concentrados en zh/ja/th; también deja GData30 y GExtract30 en 0/30 y la fase de interpretación bloqueada. No se debe confundir el procesamiento técnico con calidad lingüística.
- Continúan como frentes simultáneos: corpus humano original y procedencia; suplementos propios asistidos por IA separados; UTF-8/NFC y grafemas; límites de párrafo, diálogo y puntuación; deduplicación e integridad; métricas por tag/variante; evaluación y diagnóstico de confusiones. Próxima ejecución de auditoría debe refrescar los reportes del 3 de diciembre y separar por clase de autoría.


## DATA-213 — entrenamiento combinado MOT + Tatoeba ejecutado y evaluado (2026-12-06)

- Workflow: `data30-mot-ccby-intake.yml`; Actions run `47617321244`, conclusión `success`, commit de ejecución `b13ca4241df1e3071037afb7ddc5c28e57f8e8b3`. Todos los pasos terminaron correctamente: adquisición/preparación MOT, adquisición Tatoeba, entrenamiento combinado y publicación del artefacto agregado. Artifact `data30-mot-el-pilot-reports-47617321244`, ID `15973244843`, digest ZIP `sha256:47705de4cc4ba3a94c6837b6de359e4c3331af9116dec070648949d0ed1dba54`.
- El pipeline combinó `multilingual-open-text-mot@v1.11` (CC-BY-4.0) y `tatoeba-cc0@2026-12-06` (CC0-1.0). MOT: 30,692 registros preparados; la atribución/cita se conserva para los 30,692. Tatoeba: 86,954 registros aceptados; 20 idiomas base; 0 tags regionales explícitos.
- Dataset combinado: 105,906 documentos de entrenamiento y 11,729 de holdout determinista del 10%. Perfiles entrenados: `bn`, `el`, `en`, `fr`, `ru`, `uk` (6 idiomas). 15 idiomas con bajo volumen: `ar`, `cs`, `da`, `de`, `es`, `he`, `hi`, `it`, `ja`, `nl`, `no`, `pl`, `pt`, `sv`, `zh`.
- Holdout: 11,729 elegibles; 11,665 puntuados; 11,517 top-1 correctos; accuracy provisional 98.7312%; macro-average top-1 98.9541%. Por idioma entrenado: `bn` 713/713 (100%); `el` 3,008/3,014 (99.8009%); `en` 4,104/4,107 (99.9270%); `fr` 1,471/1,472 (99.9321%); `ru` 2,187/2,325 (94.0645%); `uk` 34/34 (100%). Las cifras son provisionales y solo describen este clasificador n-grama de superficie lingüística.
- El resultado combinado no elimina el problema ruso/ucraniano detectado en Tatoeba: ruso continúa con 138 confusiones hacia ucraniano según la matriz de confusión del holdout. Prioridad de mejora: discriminación entre idiomas cercanos, calibración de márgenes, textos breves y mixtos; ampliar muestras independientes y evitar que un 98% agregado oculte fallos por idioma.
- El informe y modelo identifican explícitamente `character-ngram-frequency-profile` / `language-surface-scoring-prototype`: no es un LLM, no mide comprensión semántica, no es evaluación humana y no valida narrativas. El artefacto publica únicamente tres informes agregados (MOT, Tatoeba y entrenamiento combinado); no contiene textos fuente ni modelo. Los corpus y el modelo permanecen en el workspace privado efímero.
- El resultado no añade documentos al inventario de corpus original propio, no prueba autoría humana, no aporta variantes regionales y no cambia gates de runtime/producto.
- CI de HEAD documental más reciente: run `47617533334` sobre commit `24083a27982943659b094039104593799ebad5e7`, conclusión `success`. La ejecución anterior de README `47617530132` fue cancelada por concurrencia; no es fallo de pruebas. PR #376 sigue abierta con `mergeable=false` / `dirty`; no fusionar hasta resolver conflictos y volver a validar.
- Próximos pasos simultáneos: (1) reforzar evaluación y calibración ru/uk y ensayar textos cortos/mixtos; (2) ampliar fuentes autorizadas para idiomas insuficientes, incluyendo adaptador MDC solo con credencial y términos oficiales; (3) implementar/ejecutar lector Parquet seguro para PleIAs antes de habilitarlo; (4) refrescar auditoría del corpus original, separar humano/IA y reparar cobertura Unicode/grafemas CJK; (5) avanzar estructura documental, segmentación, deduplicación, integridad y detección de incompletos; (6) métricas por cada uno de los 97 tags sin inferir región a partir del idioma base; (7) mantener CI y coordinación de la PR sin pisar trabajo concurrente.
