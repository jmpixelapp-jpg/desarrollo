## DATA-189 — líneas candidatas recalculadas y revisión editorial pendiente (5 de diciembre de 2026)

Se efectuó una lectura puntual de los cinco archivos Markdown del commit upstream fijado, aplicando el mismo criterio de escrituras Unicode de DATA-189 y conservando solo coordenadas/metadatos. Tomóchic: Arabic 7 puntos, 5 líneas; Hebrew 3 puntos, 2 líneas; Thai 1 punto, 1 línea. I Canti: Greek 71 puntos, 2 líneas; Cyrillic 2 puntos, 2 líneas. Los otros tres documentos no presentaron escrituras inesperadas dentro del conjunto de scripts conocido.

Las líneas exactas y los Git blob SHA-1 constan en la cola DATA-186. Son posiciones en Markdown bruto, base 1, no páginas impresas. La adquisición íntegra de cinco fuentes ya había pasado anteriormente en DATA-185; esta comprobación es un escaneo de diagnóstico de los archivos fijados, no una nueva ejecución del workflow de adquisición.

**Pendiente:** comparar los candidatos contra los facsímiles de la quinta edición de 1911 y la edición Hoepli de 1920; registrar página/folio y decisión editorial. El original permanece intacto y los gates no cambian.

## DATA-189 — localización de señales Unicode para revisión de fuentes (5 de diciembre de 2026)

Se añadió localización privada de escrituras inesperadas a la adquisición DATA-185. El proceso inspecciona el Markdown upstream bruto y conserva en el manifiesto privado solo conteos y números de línea de base 1. No retiene las superficies Unicode, fragmentos, offsets ni texto. El máximo guardado es 256 líneas por escritura, con truncamiento explícito. El informe público DATA-187 continúa limitándose a campos agregados sin filas por fuente.

Las pruebas cubren árabe, hebreo, griego, tailandés y cirílico en líneas controladas, truncamiento del listado y exclusión de escrituras válidas para japonés. También verifican el almacenamiento privado y que el resumen público no incluya líneas.

**Validación CI:** DATA-185 #47478866184 **success** (build, regresiones DATA-185 y suite completa de Área 2); Área 2→3 #47478866149 **success** (build y suites completas de Áreas 2/3 e integración real). La transversal #47478866206 falló solo en una prueba de Área 1 (`language-morphology.test.mjs:413`, `lemma` indefinido); los builds de las tres áreas y suites de 2/3 pasaron. La adquisición real se omitió por evento pull_request. **Pendiente:** ejecución privada real de DATA-189 para recalcular las líneas candidatas de Tomóchic e I Canti. No se cambia el texto fuente ni se elevan cobertura/gates.

## DATA-186 — señal tailandesa aislada añadida a revisión de escritura (5 de diciembre de 2026)

La nueva repetición de DATA-185 #47477483147 encontró un punto de código tailandés en el recurso español Tomóchic. La observación agregada distingue árabe (7), hebreo (3) y tailandés (1) puntos de código; los chunks inesperados son árabe 2, hebreo 2 y tailandés 1. La cola privada/de desarrollo incorpora el hallazgo y mantiene revisión pendiente. No se elimina ni translitera el carácter, no se atribuye a OCR sin cotejo con el facsímil y no se cambia el texto original.

Próximo paso: localizar la aparición del punto tailandés en el Markdown fijado y verificar el glifo en la edición impresa de 1911. Ficha: [DATA-186](docs/DATA_186_PRIVACY_SAFE_SOURCE_FIT_DIAGNOSTICS.md).

## DATA-188 — robustez de transferencia HTTP para la adquisición licenciada (5 de diciembre de 2026)

Se cambió el adaptador DATA-185 para no cargar una respuesta HTTP completa con `arrayBuffer()` antes de revisar el tamaño. La nueva lectura incremental valida el presupuesto declarado, cuenta los bytes reales recibidos y cancela el cuerpo cuando excede el límite. Se conservan los umbrales vigentes para manifiestos, licencias y transcripciones.

**Archivos:** `scripts/acquire-authorized-development-corpus.mjs`, `tests/authorized-development-corpus.test.mjs`, `docs/DATA_185_AUTHORIZED_DEVELOPMENT_CORPUS_ACQUISITION.md`.

**Validación:** workflow DATA-185 #47477989496 **success**, incluido build, pruebas específicas y suite completa de Área 2. La ejecución era de tipo pull_request, por lo que no volvió a descargar fuentes. La adquisición real de cinco fuentes PD/PD/CC0 del catálogo DATA-185 ya consta en #47477483147 **success**, con auditoría y limpieza del staging privado completadas. Integración Área 2→3 #47477989452 terminó **success** (build y suites de Áreas 2/3 e integración 2→3). La transversal #47477989469 terminó **failure** solo en el test de Área 1 `language-morphology.test.mjs:413` (`lemma` indefinido); los builds de todas las áreas y las suites de 2/3 pasaron.

**Límites:** cinco idiomas base y cinco tags base para el lote de desarrollo interno; ninguna variante regional inferida. No es corpus original author-owned, no es gold y no modifica G-DATA-30/G-EXTRACT-30 ni permisos de entrenamiento/runtime/producto. DATA-188 no añade nuevas fuentes.

**Próximos pasos:** finalizar integración; aceptar solo con CI completa; luego ampliar el allowlist fuente por fuente, incluyendo edición, transcripción/licencia, jurisdicción, idioma original y calidad OCR.

> **REGLA OPERATIVA VIGENTE — 2026-12-04:** RUNTIME-30, DATA-30 y COMPRENSIÓN-30 avanzan simultáneamente. Ningún gate de una carpeta impide iniciar o continuar el desarrollo independiente de otra. Los gates condicionan únicamente la aceptación de cada área y las integraciones que necesiten entradas concretas. Las instrucciones históricas secuenciales de este documento quedan sustituidas. Autoridad: [arquitectura maestra](../ARQUITECTURA_PRIORIDADES_Y_REPARTO_30_IDIOMAS.md).

## DATA-180 — atestación Ed25519 ligada al escrito exacto (4 de diciembre de 2026)

**Trabajo práctico en `main`:** se añadió `2/scripts/human-authorship-attestation.mjs`, que valida declaraciones humanas, carga el trust store público y verifica firmas Ed25519; `2/scripts/sign-human-authorship-declaration.mjs`, que firma localmente; y el comando `sign:original-intake-author`. La firma liga los campos de la declaración a `resourceId`, familia, `languageTag` y SHA-256 exacto de `documents.jsonl`. Un cambio posterior en el manuscrito invalida la firma.

**Integración real:** `prepare-original-source-intake.mjs` prepara el archivo privado `authority/creator-trust-store.json` inicialmente vacío; `ingest-source-corpus-jsonl.mjs` exige y verifica firma confiable antes de escribir; `audit-original-source-intake.mjs` verifica otra vez después de la persistencia. El auditor rechaza firma alterada, clave no inscrita, clave no Ed25519, creador no coincidente, vigencia inválida o bytes diferentes. La clave privada no se genera ni se guarda en el proyecto; el autor la conserva fuera del repo, y el responsable inscribe solo la clave pública tras comprobarla por canal independiente.

**Tests añadidos:** 10 pruebas en `human-authorship-attestation.test.mjs`, 27 pruebas de workspace/intake y 10 pruebas CLI de ingesta en el corte consultado. Incluyen firma válida, firma cambiada, clave no confiada, reutilización de firma entre recursos, hash modificado, expiración, trust store inseguro y prohibición de sobrescritura. Las claves usadas son efímeras y sintéticas.

**Correcciones encontradas durante revisión:** se arregló la normalización de la declaración para no intentar crear un payload sin binding; se importó `realpath` para la validación de rutas del trust store; se añadió una regresión end-to-end que cambia bytes del JSONL tras firmar.

**CI:** las ejecuciones de integración generadas durante los commits consecutivos fueron canceladas antes de finalizar. La suite DATA-180 todavía no se declara PASS. La validación final debe mostrar build Área 2, workspace 30/97/194, auditoría vacía esperada y la suite completa sin fallos.

**Cobertura real y próximos pasos:** el trust store está vacío hasta que el responsable inscriba una clave pública verificada; por tanto, aún no se ha recibido un escrito humano real mediante este circuito. El inventario sigue en **0/194 slots humanos recibidos**. Próximos pasos: (1) confirmar CI; (2) verificar e inscribir la primera clave pública de creador; (3) recibir el primer original humano firmado; (4) verificar SHA/idioma/tag/familia; (5) obtener dos revisiones independientes y firmas de revisión; (6) repetir por los 97 tags antes de abrir las puertas DATA-30/EXTRACT-30 y COMPRENSIÓN-30.

Documentación: [DATA-178](docs/DATA_178_DATA30_SIX_STEP_ACQUISITION_RUNBOOK.md), [DATA-179](docs/DATA_179_HUMAN_AUTHORSHIP_DECLARATION_INTAKE_V2.md), [DATA-180](docs/DATA_180_ED25519_CREATOR_ATTESTATION_AND_TRUST_STORE.md).

---

## DATA-178 / DATA-179 — adquisición y preparación en seis pasos; intake humano v2 validado por CI (4 de diciembre de 2026)

Se publicó el procedimiento operativo de seis pasos en [DATA-178](docs/DATA_178_DATA30_SIX_STEP_ACQUISITION_RUNBOOK.md): (1) elegibilidad/origen; (2) declaración de autoría y derechos; (3) recepción por idioma/tag/familia; (4) preparación íntegra; (5) auditoría de adquisición/calidad; (6) revisión independiente, firmas y puertas. El documento contiene las salidas esperadas y los comandos de operación, incluida la persistencia privada.

**DATA-179 implementado y validado en Área 2.** El intake v2 usa `2/.private-source-intake-v2` (schema 0.2.0) y mantiene el workspace v1 sin migrarlo. La plantilla y el auditor exigen `authorshipDeclaration` con original humano, `humanAuthored=true`, `aiAssistance=none`, referencia interna del creador coincidente, referencia de declaración y timestamp ISO-8601. DATA-180 añade la firma Ed25519: el estado válido es `signature-verified-by-trusted-key`; declaraciones ausentes, firmas alteradas, claves no confiadas y cambios en los bytes firmados bloquean antes de ingestión. La firma acredita posesión de clave e integridad, no identidad ni humanidad.

Se corrigieron los puentes del flujo: `audit-original-source-intake.mjs`, `ingest-source-corpus-jsonl.mjs`, `report-human-acquisition-queue.mjs` y `.github/workflows/area-2-3-integration.yml` ahora usan el workspace/schema v2. La opción `--store-private-intake` exige la declaración firmada en el manifiesto, la verifica con `authority/creator-trust-store.json` y la conserva en el archivo privado; además, la firma liga el SHA-256 del JSONL, el tag, la familia y el resourceId. El análisis sin persistencia sigue siendo independiente. El workspace está bajo `2/` y queda ignorado por Git. Detalle: [DATA-179](docs/DATA_179_HUMAN_AUTHORSHIP_DECLARATION_INTAKE_V2.md).

**Validación CI — workflow Área 2–3 [run 47448574069](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47448574069), commit probado `26174975427987cbafab680ae04f99708caebd73`:**
- Build/typecheck de Área 2: **success**.
- Preparación 30 idiomas /97 tags /194 slots: **success**.
- Auditoría de disponibilidad/integridad del intake: **success**, estado `empty`.
- Auditoría de calidad de escritos originales: **success**.
- Suite completa Área 2: **1.239 passed / 0 failed**.
- Auditoría corpus QA original asistido por IA 30/97: **success**.
- El preflight informó `receivedSlotCount=0`, `notReceivedSlotCount=194`, `structurallyCompleteSlotCount=0` y `blockedSlotCount=0`: los 194 slots están preparados pero aún no se han recibido originales humanos.

**Alcance del resultado:** el job total fue cancelado por la concurrencia de commits posteriores y el build de Área 3 falló en esa ejecución; los checks concretos de Área 2 arriba indicados aparecen completados como success. No se declara success del workflow interáreas entero. Este resultado tampoco convierte el inventario sintético/asistido por IA en corpus humano.

**Cambios de código y pipeline:** `6eb6e53bca36` (plantilla v2), `6de282181529` (validación), `e31b90dded77` (tests), `b738b7424b48` (tests de schema), `a910c57b5e27` (ignore), `811e3ef74a8c` (estado de declaration), `e9e85f2b99fc` (auditor v2), `f10d247af2c6` (CLI de persistencia v2), `e189985475d2` (regresiones CLI), `4f8aac2de187` (cola v2), `80cc9af10a44` y `261749754279` (pipeline/ruta v2). Documentación: [DATA-178](docs/DATA_178_DATA30_SIX_STEP_ACQUISITION_RUNBOOK.md) y [DATA-179](docs/DATA_179_HUMAN_AUTHORSHIP_DECLARATION_INTAKE_V2.md).

**Próximos pasos:** (1) recibir originales humanos internos, sin asistencia de IA, por tag y familia; (2) ejecutar el preflight por tanda y corregir procedencia, rights, privacidad, Unicode y duplicados; (3) completar mínimos documentales y particiones; (4) obtener dos revisiones independientes, adjudicación y firmas Ed25519; (5) demostrar cobertura real 30/97 antes de cambiar G-DATA-30 / G-EXTRACT-30; (6) facilitar la integración progresiva de COMPRENSIÓN-30, cuyo desarrollo independiente continúa en paralelo.

---

## DATA-176 / DATA-177 — adquisición privada sueca confirmada y cobertura humana de prueba (4 de diciembre de 2026)

Se incorporó una fuente alternativa sueca mejor resoluble que la candidata inicial *Bannlyst*: *Jerusalem I. I Dalarne* de Selma Lagerlöf, edición de Albert Bonniers, Stockholm, 1901, ofrecida por Litteraturbanken en EPUB CC0. El workflow [DATA-176 run 47446580511](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47446580511) terminó **success**: build de Área 2, 10 pruebas del auditor DATA-163, descarga oficial, extracción estructural del EPUB, creación del manifiesto, auditoría, resumen agregado y limpieza del staging privado, todos success.

- Idioma base `sv`; 537.412 bytes de EPUB; 20 documentos XHTML en el spine; extracción preparada 428.103 bytes / 404.527 puntos de código.
- DATA-163: 1 recurso/1 texto distinto, 1 documento completo, 0 parciales, `auditStatus=passed`, `coverageStatus=incomplete`, SHA-256 de artefacto y texto preparado verificados en staging; 52 advertencias de observación, 0 omisiones.
- La extracción respeta el orden del spine y conserva límites de párrafo/estructura en TXT UTF-8. El texto y los manifiestos vivieron sólo en un workspace temporal privado; la limpieza final terminó success. No hay un corpus sueco persistente en el repositorio.
- Derechos: Litteraturbanken identifica la edición de 1901, declara que la edición subyacente carece de restricciones conocidas y licencia CC0 para el e-book. Svenska Akademien registra que Selma Lagerlöf murió el 16-03-1940; el cómputo del art. 41 de la Lei 9.610/1998 termina el 31-12-2010 y sitúa la entrada en dominio público en Brasil el 01-01-2011. Esta es una revisión documental del proyecto, no un dictamen jurídico.
- Calidad: Litteraturbanken describe sus e-texts como cuidadosamente revisados y basados en primeras ediciones o ediciones académicas; esta muestra todavía no tiene revisión nativa independiente del proyecto. Las 52 advertencias son límites/señales de observación, no fallos de adquisición ni aprobación semántica.
- Estado agregado de pruebas privadas: siete idiomas base con una muestra técnica adquirida y auditada (`ta`, `es`, `en`, `fr`, `pt`, `it`, `sv`), siete documentos completos, cero parciales; totales acumulados entre los dos lotes: **2.074.052 bytes de fuente, 1.761.409 puntos de código observados y 271 advertencias**. No es cobertura de todos los subgéneros, dialectos ni 97 tags.
- La antigua candidata sueca *Bannlyst* (1918) queda en estado bloqueado para adquisición: los endpoints de página probados desde runner devolvieron el shell genérico de Litteraturbanken en vez del e-text. Aunque la ficha pública declara CC0, las notas editoriales visibles requieren aclaración y no se recibió texto para preparar. No se cuenta como fuente adquirida.
- Límites: ningún escrito entra a DATA-30 de producción, entrenamiento, producto, runtime o gold; las muestras son privadas y se eliminan al final de CI. `G-DATA-30`, `G-EXTRACT-30` y COMPRENSIÓN-30 no cambian.

Próximos pasos inmediatos:
1. Revisar y clasificar las 52 advertencias de `sv` y las 271 del inventario agregado de muestras privadas, empezando por las señales de ajuste de perfil, dirección, segmentación y superficie; no corregir el texto fuente sin una capa de cambios trazable.
2. Añadir nuevas fuentes humanas para los 23 idiomas base aún sin una muestra de esta serie privada, con separación explícita de obra, edición y transcripción.
3. Crear una matriz empírica por idioma, género, edición y fuente; mantener el registro de tags regionales independiente de la cobertura base.
4. Repetir auditoría de adquisición por muestra; sólo después de la cobertura 30/30 y los gates vigentes se habilitará el trabajo de interpretación/comprensión.


## DATA-173 — muestra italiana humana PD/CC0, edición Hoepli 1920 (4 de diciembre de 2026)

Se añade al catálogo privado DATA-163 *I Canti* de Giacomo Leopardi, con el texto de la cuarta edición Hoepli de Milán de 1920, editada por Michele Scherillo. La entrada upstream declara expresamente la edición, el editor y una corrección OCR puntual en el verso de *Il tramonto della luna*, además de retirar la lista de contenidos del front matter. La autoría original y la contribución editorial se revisan por separado: Leopardi murió en 1837 y Scherillo en 1930; bajo el art. 41 de la Lei 9.610/1998, ambos plazos de vida + 70 han expirado en Brasil. El repositorio externo dedica bajo CC0 1.0 su propia contribución Markdown; no se usa fuera de las pruebas privadas.

- Registro: `it-i-canti-leopardi-1920-pd-cc0`; idioma base `it`; edición fuente 1920; obra publicada originalmente en 1835.
- Autor de la obra: Giacomo Leopardi, fallecido en 1837; evidencia: https://www.treccani.it/enciclopedia/giacomo-leopardi/.
- Editor y autor de la introducción biográfica de la edición: Michele Scherillo, fallecido en 1930; evidencia: https://www.treccani.it/enciclopedia/michele-scherillo_%28Enciclopedia-Dantesca%29/.
- Edición: cuarta Hoepli, Milán 1920; corroboración bibliográfica: https://www.gadda.ed.ac.uk/Pages/journal/monographs/cecche/Ceccherleop3.php y catálogo de biblioteca https://www.unisob.na.it/universita/biblioteca/materiali/2022_3_bollettino.pdf.
- Calidad: transcripción OCR; el upstream documenta un error corregido y limpieza del índice del front matter. No es gold, no tiene cotejo integral certificado con escaneos ni revisión nativa acreditada.
- Uso: staging privado, pruebas técnicas y observación. No DATA-30, entrenamiento, producto, runtime, gold, publicación ni redistribución.
- CI confirmado: workflow DATA-163 **success** [47444954850](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47444954850), ejecutado sobre el commit `de6a7a07c1842df3f64b54563fbb29034b060c4d`. Build Área 2 y suite de auditoría/guardas: success; seis adquisiciones independientes (ta, es, en, fr, pt, it): success; 6/6 informes `auditStatus=passed`, seis documentos completos y 0 parciales; SHA-256 verificado en las seis muestras y evidencia CC0/derechos coincidente; limpieza de seis workspaces privados: success. La muestra `it` registra 147.852 bytes, 146.677 puntos de código y 27 advertencias.

## Próximos pasos de adquisición

1. Revisar las 52 advertencias de la muestra `pt` y las 192 advertencias del lote previo, conservando el texto fuente inalterado.
2. Revisar las 27 advertencias de la muestra italiana, incluida la señal `language-fit-mixed`, y separar en la evaluación posterior el prefacio/nota editorial y la capa autoral; no relajar la comprobación de manifiesto, edición, derechos ni CC0.
3. Priorizar la siguiente tanda por calidad documental y evidencia de licencia. No admitir automáticamente transcripciones modernas de Wikisource, PGDP o ediciones digitalizadas sin identificar la capa de contribución y sus derechos.
4. Ampliar el registro de fuentes bloqueadas con la causa concreta: variante sin revisión, edición moderna, transcriptor/editor sin fecha de fallecimiento, o licencia que no autoriza la reutilización prevista.
5. Mantener los gates G-DATA-30 y G-EXTRACT-30 sin cambios hasta la cobertura humana y de extracción integral en los 30 idiomas.


## DATA-171 — muestra humana portuguesa PD/CC0 registrada para prueba privada (4 de diciembre de 2026)

Se amplía de cuatro a cinco muestras humanas candidatas para el recorrido privado DATA-163, añadiendo *Memorias Posthumas de Braz Cubas* de Machado de Assis, edición de 1881. La ficha de la Biblioteca Brasiliana Guita e José Mindlin (USP) identifica el ejemplar de Rio de Janeiro, Typographia Nacional, 1881, en portugués y con derechos en dominio público. La Academia Brasileira de Letras registra el fallecimiento del autor el 29 de septiembre de 1908. Conforme al art. 41 de la Lei 9.610/1998, el plazo patrimonial expiró el 31 de diciembre de 1978 y la obra entró en dominio público en Brasil el 1 de enero de 1979. La transcripción Markdown del repositorio externo está cubierta por la dedicación CC0 1.0 únicamente en lo que el repositorio contribuye; la obra y la edición se revisan por separado.

- Registro: `pt-memorias-posthumas-1881-pd-cc0`; commit upstream fijado `9b46e42725b2a7409d057eed93498682a3801099`; archivo `books/pt-BR/Machado de Assis/Memorias Posthumas de Braz Cubas.md`.
- Clasificación: idioma base `pt`; el locale de origen `pt-BR` no acredita cobertura del tag regional `pt-BR` del proyecto.
- Procedencia: obra de autor humano; obra y edición PD en Brasil; transcripción Markdown CC0 1.0; sin traducción.
- Calidad conocida: la nota upstream describe ajustes estructurales de encabezados de capítulo y retirada de dos números de página; no es gold, no tiene revisión nativa acreditada y no debe tratarse como texto corregido independientemente.
- Uso autorizado: prueba técnica privada de adquisición y observación; nada de entrenamiento, producto, runtime, gold, publicación, redistribución o admisión al corpus original del proyecto.
- Archivos actualizados en este lote: catálogo `data/human-test-corpus/verified-github-source-catalog.json`, pruebas `tests/acquire-human-pd-cc0-github-test-corpus.test.mjs`, workflow `.github/workflows/area2-data163-human-pd-cc0.yml`, ficha `docs/DATA_171_PT_MACHADO_ASSIS_PRIVATE_PD_CC0_SAMPLE.md` y este estado.
- Validación confirmada: workflow DATA-163 **success** [47443343299](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47443343299), ejecutado sobre el commit `72b8eb9e3b1b7675ce90ca4a19b33cc39ca0da0f`. Build Área 2 y suite de auditoría/guardas: success; cinco adquisiciones (ta, es, en, fr, pt): success; cinco informes individuales: `auditStatus=passed`, 5/5 documentos completos y 0 parciales; limpieza de los cinco workspaces privados: success. Acumulado de la ejecución aislada: 1.388.788 bytes de fuente, 1.210.205 puntos de código observados y 192 advertencias agregadas de capas de observación. Cada informe mantiene `coverageStatus=incomplete`: es una prueba por muestra, no cobertura integral.
- Límites: esta ejecución demuestra recorrido privado en cinco idiomas base (ta, es, en, fr, pt), en workspaces separados que se borraron al terminar; no deja un corpus humano combinado persistente. Son muestras de prueba, no textos gold ni revisión nativa. El idioma base portugués es `pt`; el locale fuente `pt-BR` no acredita la variante regional. No cambian las cifras 30/30 sintéticas ni 97/97 tags del inventario original; no se elevan `G-DATA-30`, `G-EXTRACT-30` ni se desbloquea COMPRENSIÓN-30.

Referencias de revisión:
- Biblioteca Brasiliana USP — catálogo del ejemplar de 1881: https://digital.bbm.usp.br/handle/bbm/4826
- Academia Brasileira de Letras — biografía y fecha de fallecimiento: https://www.academia.org.br/academicos/machado-de-assis/biografia
- Lei 9.610/1998, art. 41: https://www.planalto.gov.br/ccivil_03/leis/l9610.htm
- Project Gutenberg, registro de la obra: https://www.gutenberg.org/ebooks/54829
- Licencia de la transcripción Markdown: https://github.com/tideswellgroup/multilingual-classics-markdown/blob/9b46e42725b2a7409d057eed93498682a3801099/LICENSE-CONTENT.md

## DATA-107 — 30 notas originales base adquiridas en main (3 de diciembre de 2026)

DATA-107 está integrado en main. Añade 30 notas originales asistidas por IA sobre infraestructura hídrica, una por cada idioma base, tres párrafos por escrito. CI de la PR #100 confirmó 30/30 completos por `acquireSourceText`, 0 parciales, 0 discrepancias de escritura/dirección, 30 documentos/IDs fuente/textos únicos y deduplicación exacta frente a 2.959 documentos anteriores. Métricas del lote: 19.834 puntos de código, 18.906 grafemas, 6.661 unidades y 656 grafemas no resueltos (zh 163, ja 172, th 321). Son escritos sintéticos originales asistidos por IA; no son humanos certificados ni gold y no cubren las 67 variantes regionales. DATA-30 principal y gates permanecen intactos.

## DATA-109 — auditoría global y minería CJK v5 (integrado en main, 3 de diciembre de 2026)

La auditoría global procesó **2.989/2.989 escritos completos**, en 30 archivos JSONL, 16 familias de dataset, 30 idiomas base y 97 tags. Resultado: 0 parciales, 0 discrepancias de escritura y 0 de dirección; 973.074 puntos de código, 930.195 grafemas, 329.996 unidades y 46.124 grafemas no resueltos. Residuos principales: ja 6.746/11.028, th 13.210/17.101 y zh 26.168/36.424; los otros 27 códigos base registraron 0 bajo el clasificador/lexicón vigente. Esto demuestra procesamiento técnico completo, no calidad nativa ni corrección semántica.

La minería CJK se reejecutó sobre **415 documentos** (zh 283, ja 66, th 66), separados por documento en 337 train y 78 holdout. Detectó 43 candidatos elegibles por el canal de n-gramas y 179 por el canal independiente de palabras completas ICU (los recuentos de canales pueden solaparse). Residuos: 8.888 tramos y 46.124 grafemas. Ningún candidato se inserta automáticamente en el léxico; requiere revisión lingüística/nativa.

CI sobre el commit integrado `434175ff5f34f6bd43c40068c9cb45251dacbd9e`: Área 2→3 [47128926440](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47128926440) y transversal [47128926472](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47128926472), ambos **success**. El primer workflow pasó build y suite de Área 2/3, minería, auditoría QA e integración 2→3; el transversal pasó builds y suites de las tres áreas, auditoría de paquetes, ingesta e integración cruzada.

Informes agregados: [inventario y adquisición](reports/data109-owned-written-corpus-acquisition-ci.json) y [minería CJK](reports/data109-cjk-whole-word-mining-ci.json). Excluyen texto fuente, IDs y hashes. La cola `reports/cjk-residual-candidate-review-queue-2026-12-03.json` contiene 33 muestras n-grama y 50 muestras ICU whole-word con soporte agregado train/holdout, sin pasajes ni IDs.

**Límite:** los suplementos son textos propios asistidos por IA, no escritos humanos certificados ni gold. `G-DATA-30 = 0/30`, `G-EXTRACT-30 = 0/30`; la Fase 2 de interpretación sigue bloqueada. La comprobación transversal de consumidores de borradores sintéticos fue un smoke test técnico, no una evaluación narrativa ni lingüística del producto.
## OBS-MIX-01 — validación e integración

La observación de superficie 0.7.2 incluye `mixedScriptUnits` con spans UTF-16 y fragmento literal. PR #103 integrada en main mediante commit `b2689a815629680001abfd3a9dd178a548d801da`; ambos workflows terminaron success, incluyendo suite Área 2, build transversal e integración real 2→3 16/16. No añade corpus ni cambia G-DATA-30/G-EXTRACT-30.

---
## OBS-MIX-01 — mezcla de escrituras localizada por unidad (3 de diciembre de 2026)

La observación de superficie 0.7.2 incorpora `mixedScriptUnits`: identifica unidades ortográficas que contienen letras de dos o más escrituras reconocidas, con ordinal, tipo de unidad, span UTF-16 literal, escrituras en orden, recuentos y transiciones. Se calcula a partir de las observaciones y unidades ya adquiridas, sin normalizar ni alterar el texto.

Regresiones nuevas: mezcla Latin+Han con marca combinante y prefijo suplementario para comprobar offsets; no mezcla unidades independientes separadas por espacio aunque el documento completo sea mixto. Esta es una mejora técnica del extractor, no un lote de corpus. No añade escritos al inventario ni modifica las puertas: G-DATA-30 y G-EXTRACT-30 siguen en 0/30 integralmente acreditados; la interpretación permanece bloqueada. Integrada en `main` mediante PR #103 (`b2689a8`); CI success en ambos workflows.

Ficha: `docs/OBS_MIXED_SCRIPT_UNIT_OBSERVATIONS_0.1.0.md`.

---

## DATA-92 — suplemento propio y cobertura DAG de 30 idiomas validados

Se añadieron 97 diarios originales independientes en un suplemento de 30 idiomas/97 tags (30 base + 67 regionales). El lote está separado del inventario de 1.940 documentos DATA-30. Se implementó deduplicación frente al corpus base y adquisición integral por documento. CI success [47004086765](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47004086765) / [47004086873](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47004086873): 97/97 completos, 0 parciales; 30 idiomas, 97 tags; 25.832 puntos de código, 24.649 grafemas, 8.809 unidades, 1.012 desconocidos (41,06/1.000), 193 tramos y 0 discrepancias de escritura/dirección. No se cambia gates. Ficha: `docs/DATA_92_ORIGINAL_DIARY_SUPPLEMENT_30_LANGUAGES.md`. El test del handler DAG procesa los 97 documentos en siete lotes y valida 30/30 idiomas, 97/97 tags, perfiles, grafemas, estructura, unidades, citas, números, puntuación, reconstrucción de superficies/spans y cero mismatch; CI [47005849456](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47005849456) y [47005849381](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47005849381) success (Área 2 1.078/1.078, Área 3 2.243/2.243; integración 16/16). Se mantiene RUNTIME-30/G-EXTRACT-30 sin cambios hasta cumplir sus criterios globales. 

---

# Estado de Fase 2 — Obtención de datos originales en 30 idiomas

**Corte actualizado:** 2026-12-02. **Estado:** adquisición técnica de Área 2 ejecutable de forma autónoma; adquisición empírica humana todavía pendiente.

## DATA-88 — mejora funcional provisional de unidades tailandesas (2026-12-02)

Se añadieron cinco candidatos tailandeses derivados de los 40 escritos propios `th`/`th-TH`: `ตรวจ`, `เวลา`, `บันทึก`, `เอกสาร` y `ข้อมูล`. La selección separó 32 documentos de entrenamiento y 8 de holdout interno mediante FNV-1a sobre `documentId`. El módulo `source-text-units.ts` pasa a 0.6.5; hay pruebas unitarias y una regresión del handler DAG con preservación de spans UTF-16 y tramos no resueltos.

CI confirmada en HEAD `cb19b96b41fe49937a6f382affee68817b8e520f`: Área 2→3 [47001626089](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47001626089) y cross-area [47001626254](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47001626254), ambos success; Área 2 1.064/1.064, Área 3 2.243/2.243, integración 16/16. DATA-30: 1.940/1.940 completos, 0 parciales. `th`: 5.753/7.533 grafemas desconocidos (763,71/1.000) y 664 tramos; antes 6.177 y 622. Global: 24.198 desconocidos, 4.008 tramos. Esto no acredita revisión humana, no cambia G-DATA-30/G-EXTRACT-30 y no desbloquea interpretación. Ficha: `docs/DATA_88_THAI_PROVISIONAL_LEXICON_CANDIDATES.md`.

## Avance técnico DATA-45 / DATA-46 (2026-12-02)

- DATA-45: el staging de 30 idiomas / 97 variantes se prepara localmente en Área 2, con 194 slots vacíos para corpus literario y dialogal; no depende de leer el catálogo de otra carpeta.
- DATA-46: existe una entrada directa por CLI que recibe texto UTF-8 desde archivo local o stdin, valida idioma/variante contra el catálogo local y llama al observador integrado de Área 2.
- El informe agregado conserva huella SHA-256, métricas por capa, advertencias y rangos parciales; por defecto no expone superficies del manuscrito. La inclusión de spans exige la opción explícita `--include-spans`.
- Las pruebas incorporadas cubren las 30 muestras técnicas base, los 97 tags del catálogo, rechazo de variantes cruzadas, privacidad predeterminada, UTF-8 estricto y ejecución del CLI. Son fixtures sintéticos de QA, no corpus humano ni gold.
- Las variantes se verifican administrativamente, pero todavía se procesan con reglas del idioma base; no se declara especialización regional.
- Las puertas empíricas siguen bloqueadas: G-DATA-30 = 0/30 y G-EXTRACT-30 = 0/30. El intake productivo continúa sin documentos humanos autenticados y revisados.

## Evidencia inspeccionada
- `scripts/ingest-own-language-data.mjs` lee los recursos locales staged por Carpeta 1, comprueba integridad/manifiestos y separa corpus de léxico al procesar.
- `package.json` expone `ingest:own-data`, `audit:assistant-corpus` y flujos de recepción original.
- `data/assistant-generated-corpus-pilot/registry.json` declara 291 textos de prueba, 30 idiomas y 97 variantes; indica explícitamente autoría asistida por IA, no autoría humana, revisión nativa pendiente, no gold y exclusión del intake productivo. También declara reutilización del mismo texto base entre variantes.
- El piloto de 291/97 no es el nuevo lote de adquisición de los 30 idiomas base y no debe utilizarse para afirmar que se completó la Fase 2.

## Regla de contabilización
Los textos que cree el proyecto directamente en cada idioma son **datos originales sintéticos de prueba**: contenido real almacenado, útil para QA y desarrollo, pero no corpus humano auténtico. No se incorporan textos de terceros ni se inventan autores, fuentes humanas o revisiones.

## Próximo trabajo prioritario

1. Ampliar la cobertura técnica por idioma y variante utilizando entradas originales suministradas al CLI; registrar métricas y brechas reales sin elevar gates por fixtures.
2. Endurecer y especializar reglas de escritura, segmentación y puntuación donde existan muestras fuente que permitan verificar el comportamiento.
3. Recibir documentos originales escritos por autores internos en cada idioma/variante; no traducir una semilla común para simular cobertura.
4. Persistir JSONL/manifiestos en el staging privado, verificar bytes y SHA-256 y mantener separados corpus humano, QA sintético y gold revisado.
5. Acreditar autoría, titularidad, permisos, privacidad, revisión competente, anotación y evaluación antes de incrementar G-DATA-30 o G-EXTRACT-30.

No se marca la fase como iniciada/cerrada por el mero hecho de que existan scripts o pilotos de QA anteriores.

## DATA-47 — importación local de corpus original JSONL

La versión 0.12.98 añade `ingest:source-corpus-jsonl`. Área 2 dispone ahora de dos vías ejecutables complementarias: (1) observación directa de un archivo de texto individual para diagnóstico de señales (DATA-46), y (2) importación de lotes JSONL con metadatos originales completos, hashes, comprobación de idioma/variante y recibos por documento (DATA-47).

La segunda ruta consume recursos authored por el proyecto y exige referencias de titularidad, derechos y privacidad aprobados por el responsable del proyecto. No crea esas aprobaciones. El recurso puede permanecer `pending`; el informe revela el estado. Esta ruta no autentica identidades ni firmas; la garantía es `caller-attested-not-authenticated`. La familia gold-evaluation queda fuera del CLI y conserva su flujo de revisión/adjudicación.

Se han añadido fixtures de QA de los 30 idiomas y pruebas del CLI. Su resultado no cuenta como corpus humano, no cambia G-DATA-30/G-EXTRACT-30 y no desbloquea interpretación.

**Prioridad inmediata:** usar el intake local con documentos originales propios reales, empezar por uno o más idiomas y cerrar todas las advertencias estructurales; luego ampliar a las otras variantes del mismo idioma, sin traducir una única semilla. Repetir por los 30 idiomas; exigir revisión auténtica por variante antes de subir gates.

### Validación técnica DATA-47 (GitHub Actions)

En el snapshot `9eceb498dec9ddc5f1725e9510cc21bd765e412e`, la ejecución [46810475320](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46810475320) confirmó typecheck/build de Área 2, **992/992 pruebas aprobadas** y auditoría del paquete QA 30/97 correcta. La integración completa se detuvo únicamente en el typecheck de Carpeta 3 por `TS1127 Invalid character` en `3/src/narrative-event-entity-linking.ts:38`; no se modificó esa carpeta. Los fixtures DATA-47 siguen siendo QA sintético, no corpus humano aprobado; no se alteran los gates.

### DATA-47.1 — persistencia privada y cobertura completa de tags

DATA-47 ahora ofrece modo explícito `--store-private-intake` para copiar los bytes originales validados al workspace privado 30/97 que prepara DATA-45. Cada recurso persistido corresponde a una sola variante y familia, utiliza un slot aún vacío, crea su `resource.json` a partir de hash y byteLength reales, y lanza el preflight que revisa los 194 slots. La ruta es local/privada; no se suben manuscritos a Git ni se sobrescriben slots poblados. La importación report-only continúa disponible sin persistencia.

La suite extendida procesa todos los **97 tags** con tres documentos sintéticos por tag y prueba la recepción persistente de extremo a extremo en un workspace temporal. En CI [46811599466](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46811599466), snapshot `f98180c56361efc4a8d442093a570cc169d723bd`, Área 2 pasó typecheck/build y **993/993 tests**; auditoría QA 30/97 success. El fallo global es el typecheck externo de Carpeta 3, no Área 2.

**No confundir:** los slots temporales de prueba no son corpus productivo. G-DATA-30 y G-EXTRACT-30 siguen 0/30; la interpretación continúa bloqueada hasta recibir, verificar y revisar originales reales.

## DATA-48 — adquisición consciente de variante (2026-12-02)

Se añadió `source-language-variant-acquisition.ts` e integración en las dos entradas: observación de texto y recepción JSONL. El módulo separa tag validado de perfil regional efectivamente implementado y entrega `ruleCoverage`, tipo de variante, subtags de escritura/región y señales de compatibilidad.

En esta versión solo hay reglas propias limitadas para el contraste simplificado/tradicional de ocho tags chinos (`zh-Hans`, `zh-Hant`, `zh-Hans-CN`, `zh-Hant-TW`, `zh-Hant-HK`, `zh-CN`, `zh-TW`, `zh-HK`). Los otros 89 tags mantienen `base-language-rules-only` / `not-profiled` cuando son regionales; los tags base se marcan `not-applicable`; `nb` y `nn` son aliases del perfil base `no`. El conjunto de caracteres chino es interno, limitado, no transforma el texto y no equivale a un diccionario ni a una validación lingüística completa.

Los CLI de texto y JSONL exponen el diagnóstico por tag/documento sin filtrar texto fuente. Las pruebas cubren los 97 tags, las ocho variantes chinas, consistencia, conflicto, mezcla, falta de evidencia, fallback, alias noruegos y privacidad.

**Pendiente de CI del HEAD que contiene DATA-48:** build y suite completa de Área 2. Los fixtures son sintéticos; no incrementan G-DATA-30 ni G-EXTRACT-30. La cobertura humana sigue 0/30 y la interpretación continúa BLOQUEADA.

### Validación DATA-48 en CI

La ejecución [46812872924](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46812872924), snapshot `21790bc647197312712e937a57f3470ce7d2ac1e`, confirmó typecheck/build de Área 2, suite completa de Área 2 y auditoría QA 30/97 en success. El workflow global falló en la suite de Área 3 y la integración 2–3; no se modificó `3/`. Los resultados de QA siguen siendo sintéticos y no cambian G-DATA-30/G-EXTRACT-30 (0/30).

### Revalidación final DATA-48 — paquete 0.13.0

Ejecución GitHub Actions [46813032989](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46813032989), snapshot `c5ac80f8b9a4bead15b5d44a1ed453ec7c66927c`:
- Carpeta 2 typecheck/build: success.
- Carpeta 2 suite completa: success.
- Auditoría QA 30 idiomas / 97 variantes: success.

La ejecución global terminó failure en la suite de Carpeta 3 y en la integración 2–3. La validación aquí reportada es independiente y corresponde a Carpeta 2; no se modificó Carpeta 3. No hay nuevo corpus humano productivo y las puertas G-DATA-30 / G-EXTRACT-30 permanecen 0/30.

## DATA-49 — señales ortográficas candidatas en los 30 idiomas

Se añadió `source-language-orthographic-evidence.ts`, con 30 perfiles propios: 16 idiomas tienen conjuntos candidatos de grafemas y 14 se mantienen en `script-profile-only`. El resultado conserva modo/fuerza de evidencia, marcadores observados y advertencia; no devuelve spans ni el texto completo.

La evaluación se incorpora a `baseLanguageOrthographicEvidence` dentro de DATA-48, por lo que llega al informe de texto individual y a cada recibo JSONL sin añadir rutas externas. Los conjuntos compartidos (francés/nórdicos/persa) se etiquetan como señales familiares, no exclusivas. El conteo no detecta automáticamente idioma ni dialecto.

**Paquete previsto:** 0.14.0. CI del HEAD final está pendiente. Los tests utilizan fixtures sintéticos, no obras humanas. G-DATA-30 y G-EXTRACT-30 siguen 0/30; no se modifica la puerta de interpretación.

## DATA-50 — comparación Unicode canónica de señales ortográficas

La capa DATA-49 ahora compara sus marcadores mediante una vista temporal NFC, de modo que una letra precompuesta y una secuencia letra+marca combinante puedan activar la misma evidencia. La salida informa `comparisonNormalization: NFC-temporary-comparison-only` y `matchedMarkerCodePoints` numéricos. Se conserva intacto el texto recibido, sus bytes, hash y JSONL local; no se guarda una versión normalizada ni se exponen glifos o spans.

La prueba explícita compara `niño` con `nin\u0303o`, verifica que ambas generen U+00F1 y que la segunda cadena permanezca descompuesta. Se conserva el conteo y los límites de los 30 perfiles (16 con candidatos, 14 script-only). El trabajo no incrementa G-DATA-30 ni G-EXTRACT-30.

CI HEAD `c3953663cafeb7219064854027ed33f4bff88e40`, ejecución [46814142641](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46814142641): build/typecheck de Carpeta 2 success, suite de Carpeta 2 success y auditoría QA 30/97 success. La suite de Carpeta 3/integración se procesa por separado; no hubo cambios en esa carpeta.

## DATA-50 — Unicode canónico y evidencia ortográfica sin reescritura (paquete 0.15.0)

La adquisición ortográfica ahora cuenta candidatos en una vista temporal NFC para hacer equivalentes las representaciones precompuestas y descompuestas. Los bytes, hashes, JSONL, texto y offsets originales quedan intactos; el recibo devuelve puntos de código numéricos, sin glifos ni spans.

La validación del HEAD `3ce8c5321d646dc40b227c055b0eb69057c90fc5` terminó success en [GitHub Actions 46814280229](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46814280229): typecheck/build y suite de Área 2, auditoría QA 30/97, build/typecheck y suite de Área 3, e integración 2–3.

Esto prueba el funcionamiento técnico con fixtures, no la recepción de obras humanas. G-DATA-30 = 0/30 y G-EXTRACT-30 = 0/30; fase de interpretación BLOQUEADA.

Documentos: `docs/DATA_49_ORTHOGRAPHIC_ACQUISITION_EVIDENCE_0.1.0.md` y `docs/DATA_50_CANONICAL_UNICODE_ORTHOGRAPHIC_MATCHING_0.1.0.md`.


## DATA-51 — informe operativo de brechas (2026-12-02)

El CLI `report:original-coverage` convierte la auditoría privada en una cola por idioma, variante y familia: 30 idiomas, 97 tags y 194 espacios separados entre literatura y diálogo. Ofrece formatos Markdown, JSON y TSV; cada slot incluye estado, documentos observados, mínimo estructural, requisitos pendientes y siguiente acción.

El reporte se calcula sobre el workspace indicado y no rellena ni modifica archivos. Excluye texto fuente, IDs internos y hashes; no autentica autoría, permisos, revisión o firmas, y no eleva gates. La suite usa workspaces temporales y fixtures de estado para verificar los 194 espacios y las transiciones de revisión.

El informe no crea datos originales: el estado empírico real solo cambia cuando se reciben documentos escritos por el proyecto para una variante y familia concretas. G-DATA-30 = 0/30 y G-EXTRACT-30 = 0/30; interpretación BLOQUEADA. El próximo paso P0 es utilizar esta cola para priorizar la incorporación de originales propios auténticos y resolver las brechas de cada tag sin traducir una misma semilla entre variantes.

**CI DATA-51:** HEAD `b23e53a6f09327ed1151cd305cca671f197667a3`, [ejecución 46816674139](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46816674139) success. `2/` typecheck/build correctos, 1.013/1.013 tests pass, auditoría QA 30/97 success; integración 2–3 completa success (Área 3 1.556/1.556 e integración 16/16). Los cuatro tests de reporte DATA-51 están incluidos en la suite de Área 2.


## DATA-52 — recorrido DAG de adquisición de superficie (2026-12-02)

Área 2 0.17.0 incorpora `source-surface-acquisition` como módulo nativo del DAG. La entrada `narrative.source-document-snapshot-set.v1.0.0` permite que el caller proporcione snapshots con uno de los 30 códigos base y un tag BCP 47 validado, enlazados a los IDs/revisiones del plan. La salida `narrative.source-surface-observations` 1.0.0 contiene observaciones por documento y resumen de la ejecución.

La prueba de recorrido procesa una muestra independiente de cada uno de los 30 perfiles y comprueba escritura, dirección, estrategia de unidades, spans/reconstrucción UTF-16, grafemas, estructura, citas, números y puntuación. El handler conserva completo/parcial, rangos pendientes, advertencias y omisiones por documento. Existen pruebas de variante zh-Hant-TW y fallback es-MX, y rechazos de tag cruzado, revisión incorrecta y duplicados.

CI del HEAD de código `40ec48c16b009675a95efe5e849bf936deb0fabb`, [workflow Área 2–3 46819483897](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46819483897): success. Typecheck/build de `2/` y `3/`; Área 2 **1.019/1.019**, auditoría QA 30/97 success; Área 3 **1.559/1.559**; integración 2→3 **16/16**.

Esta validación establece RUNTIME-30 **30/30 exclusivamente para la ruta técnica de adquisición de superficie sobre los códigos base**. No se extiende a 97 variantes con reglas regionales específicas ni demuestra extracción lingüística integral. G-DATA-30 = 0/30, G-EXTRACT-30 integral = 0/30, corpus humano/gold acreditado = 0. La interpretación permanece BLOQUEADA. La próxima prioridad es recibir originales propios, separados por variante y familia, y medir con revisión/gold auténticos.


## DATA-53 — escritos originales y preparación ejecutable 30 idiomas (2026-12-02)

Se incorporó el primer lote de **60 escritos originales**: una pieza narrativa y un diálogo por cada uno de los 30 idiomas base. Los 60 cuerpos son únicos, con IDs/fuentes únicos, familias separadas y composición directa en el idioma declarado; no se tradujo una semilla común ni se copió contenido de terceros.

El ejecutor `scripts/prepare-written-corpus-30.mjs` valida el JSONL y envía cada documento a `acquireSourceText`, el observador de superficie integrado de Área 2. Genera métricas por documento/idioma (SHA-256, UTF-8, UTF-16, puntos de código, escritura, dirección, grafemas, estructura, unidades, citas, números, puntuación, advertencias y omisiones) sin exponer manuscritos ni spans. Comando: `npm --prefix 2 run prepare:written-corpus-30`.

**Procedencia:** escritos originales del proyecto creados con asistencia de IA; `humanAuthored:false`, `thirdPartyContentUsed:false`, `goldStatus:not-gold`. No se presentan como textos humanos. La ausencia de certificación humana no bloquea la producción ni el procesamiento técnico de estos datos propios. Los gates que representan evidencia humana/gold mantienen sus contadores y no se elevan por este lote.

Archivos: `data/original-written-corpus-30/written-corpus-30.jsonl`, `registry.json`, `scripts/prepare-written-corpus-30.mjs`, `tests/written-corpus-30.test.mjs`, `docs/DATA_53_ORIGINAL_WRITTEN_CORPUS_30.md` y `package.json` v0.18.0.

**Siguiente trabajo inmediato:** ampliar los escritos por idioma (longitud, géneros, registros y estructuras) y ejecutar el flujo para obtener resultados comparables; no volver a priorizar únicamente auditorías de manifiestos/intake ni esperar corpus humano certificado.


### DATA-53 — resultado medido de adquisición 30 idiomas

CI [46822239354](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46822239354): 30/30 idiomas, 60/60 documentos únicos (30 narrativos + 30 dialogales), 60/60 extracciones completas, 0 parciales, 12.252 unidades procesadas, 0 conflictos de escritura y 0 de dirección. Suite Área 2: **1.021/1.021 pass**; typecheck/build de Área 2: success; auditoría QA 30/97: success. El workflow global aparece failure por el typecheck/build independiente de Área 3, no por Área 2; no se modificó esa carpeta. El informe y la ficha DATA-53 conservan estos resultados.


## DATA-54 — ampliación a cuatro géneros por idioma (2026-12-02)

El JSONL de escritos propios aumenta de 60 a **120 documentos únicos**. Cada uno de los 30 idiomas base cuenta con exactamente una pieza de prosa narrativa, un diálogo, una descripción de entorno y una carta. Los 60 nuevos textos se compusieron directamente en su idioma declarado, sin traducción cruzada ni semilla común. El registro se clasifica como contenido original del proyecto creado con asistencia de IA, no autoría humana ni gold.

Se actualizó `prepare-written-corpus-30.mjs` para exigir los cuatro géneros en cada idioma, validar el vínculo familia↔género, procesar los 120 textos por `acquireSourceText` y exponer contadores de género por documento e idioma. La suite prueba unicidad, cobertura 30/30, cuatro géneros y extracción completa sin mismatches de escritura/dirección. Comando: `npm --prefix 2 run prepare:written-corpus-30`.

**CI pendiente** al registrar esta entrada. Próximo paso: confirmar los resultados reales del lote 120 y continuar con escritos independientes para los tags de variante, sin reetiquetar o traducir el texto base.



### DATA-54 — resultado de CI confirmado

CI [46823591743](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46823591743): 30/30 idiomas, 120/120 escritos únicos, distribución 30 por cada uno de cuatro géneros, 120 completas, 0 parciales, **22.530 unidades** procesadas, 0 mismatch de escritura y 0 de dirección. Typecheck/build de Área 2 success; suite de Área 2 **1.021/1.021 pass**; auditoría QA 30/97 success. El workflow general falló en el build independiente de Área 3; esta entrega no modificó esa carpeta. La ficha DATA-54 contiene el resumen detallado.



## DATA-55 — escritos independientes para las 97 variantes (2026-12-02)

Se añadieron 67 escenas originales específicas para los 67 tags regionales que exceden los 30 códigos base. El corpus total contiene **187 escritos únicos**: 120 documentos base (cuatro géneros por idioma) y 67 escenas regionales. El preparador valida cada tag contra el catálogo local, incluida la vinculación de alias noruegos nb/nn, y envía cada texto a acquireSourceText.

CI [46824257164](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46824257164): 97/97 tags con muestra presente; 187/187 extracciones completas; 0 parciales; 32.670 unidades procesadas; 0 mismatches de escritura/dirección; typecheck/build Área 2 success; suite Área 2 **1.021/1.021 pass**; auditoría QA 30/97 success. El workflow general falló en el build independiente de Área 3, fuera de esta carpeta.

El estado regional significa muestra presente y procesada, no dialecto certificado ni cobertura lingüística exhaustiva. Próximo paso: ampliar cada variante a más géneros, longitudes y registros con pruebas específicas.



## DATA-57 — cuatro géneros para cada uno de los 97 tags (2026-12-02)

Se añaden **134 escritos originales** al lote DATA-56: descripción y carta/correspondencia para cada una de las 67 variantes regionales adicionales. El corpus queda en **388 documentos únicos**: 120 de idiomas base (cuatro géneros × 30) y 268 regionales (cuatro géneros × 67). Todos los 97 tags tienen cuatro escritos separados: prosa/escena, diálogo, descripción y carta.

Se actualizó `prepare-written-corpus-30.mjs` para exigir los cuatro géneros para cada tag y procesar las 388 entradas con `acquireSourceText`. El test valida cobertura por tag, familia, género, IDs y textos únicos. Comando: `npm --prefix 2 run prepare:written-corpus-30`.

**CI pendiente** a la hora de esta anotación. No se declaran las 388 extracciones completas hasta confirmar el resultado de la nueva ejecución.



### DATA-57 — CI confirmada para los 97 tags y 388 escritos

CI [46825550617](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46825550617): 30/30 idiomas base, 97/97 tags, 388/388 textos únicos, 120 documentos base y 268 regionales. Cada tag tiene cuatro géneros propios. Resultado del observador: 388 completos, 0 parciales, **63.046 unidades**, 0 mismatch de escritura y 0 mismatch de dirección. Typecheck/build Área 2 success; suite Área 2 **1.021/1.021 pass**; auditoría QA 30/97 success. El workflow general falló en el build independiente de Área 3, sin cambios en esa carpeta.


### DATA-57 — CI confirmada para 97 tags y 388 escritos

CI [46825550617](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46825550617): 30/30 idiomas base, 97/97 tags, 388/388 textos únicos, 120 documentos base y 268 regionales. Cada tag tiene cuatro géneros propios. Resultado: 388 completos, 0 parciales, 63.046 unidades, 0 mismatch de escritura y 0 de dirección. Typecheck/build Área 2 success; suite Área 2 **1.021/1.021 pass**; auditoría QA 30/97 success. El workflow general falló en el build independiente de Área 3, fuera del alcance de esta carpeta.



### DATA-58 — resultado de adquisición extendida

CI [46826376782](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46826376782): 418/418 textos únicos procesados, 150 documentos base y 268 regionales, 97/97 tags; 418 completos, 0 parciales, **87.128 unidades** y 0 mismatches de escritura/dirección. Suite de Área 2 **1.021/1.021 pass**, typecheck/build Área 2 success y auditoría QA success. El workflow global falló únicamente en el build independiente de Área 3, fuera del alcance de esta continuidad.



## DATA-59 — narración extendida en los 97 tags (2026-12-02)

Se añaden 67 narraciones extendidas regionales (una por cada variante adicional). El lote asciende a **485 escritos únicos**: 150 documentos base y 335 regionales, cinco por cada uno de los 97 tags. Cada muestra regional fue compuesta directamente para su variante, sin reetiquetar el texto base ni traducir una semilla común.

El preparador ahora exige `original-variant-long-form` para las 67 variantes y procesa los 485 escritos mediante `acquireSourceText`. Paquete 0.24.0; comando `npm --prefix 2 run prepare:written-corpus-30`. CI de DATA-59 pendiente al registrar esta entrada.


## DATA-61 — doble muestra dialogal por cada uno de los 97 tags (2026-12-02)

Área 2 añadió 97 diálogos nuevos compuestos de forma independiente para cada tag. El corpus queda en 582 documentos únicos: 180 base, 402 regionales, 388 literarios y 194 dialogales. El ejecutor 0.26.0 exige seis registros por tag y reporta mínimo/máximo/promedio dialogal por variante; las pruebas piden dos diálogos en 97/97 tags. CI pendiente al añadir esta entrada. Contenido AI-assisted, no humano/no gold, sin terceros; no altera G-DATA-30/G-EXTRACT-30.


### DATA-61 — adquisición dialogal validada por CI

Run [46830178224](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46830178224): 582/582 documentos completos, 159.899 unidades procesadas, cero parciales y cero mismatches de escritura/dirección; Área 2 1.021/1.021 tests pass, typecheck/build success y auditoría QA success. El workflow global falla en el build independiente de Área 3, fuera de alcance. Se mantiene G-DATA-30/G-EXTRACT-30 0/30 empírico y la interpretación bloqueada.

## DATA-64 — segunda narración corta original en 97 tags (2026-12-02)

Área 2 incorporó 97 narraciones cortas originales independientes, una por cada tag del catálogo. El conjunto total sube a **679 documentos**: 210 base (30 idiomas) y 469 regionales (67 variantes), siete escritos por tag. La distribución incluye dos narraciones cortas, dos diálogos, descripción, carta y narración extendida de tres párrafos.

El shard nuevo se mantiene separado del JSONL anterior. El preparador 0.29.0 lee ambos archivos, exige 97/97 tags con dos narraciones cortas y procesa cada una de las 679 entradas por `acquireSourceText`. La salida agrega `shortProseStructure` y conserva los recibos sin texto ni spans fuente. Las pruebas comprueban unicidad y procedencia.

Los escritos son originales asistidos por IA; no son autoría humana ni gold. No se usó contenido de terceros. No cambian los gates G-DATA-30/G-EXTRACT-30 y no se abre interpretación.

**CI DATA-64:** pendiente de validación sobre el HEAD actualizado.

### DATA-64 — adquisición verificada por CI

Run [46835260976](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46835260976): 679/679 escritos completos, 0 parciales, 173.579 unidades procesadas, cero discrepancias de escritura y dirección, 30 idiomas y 97 tags. Se verifican 194 narraciones cortas, dos por tag. Suite Área 2: **1.024/1.024 pass**; typecheck/build y auditoría QA 30/97 success. El resultado global del workflow es failure por el build independiente de Área 3; sus pruebas e integración se omitieron. No se editó Área 3. RUNTIME-30, G-DATA-30 y G-EXTRACT-30 no cambian; interpretación bloqueada.

## DATA-65 — segunda descripción original para 97 tags (2026-12-02)

Área 2 añadió una descripción original independiente para cada uno de los 97 tags. El corpus suma **776 documentos**, ocho por tag: 240 base (30 idiomas) y 536 regionales (67 variantes). La distribución total es de dos narraciones cortas, dos descripciones, dos diálogos, una carta y una narración larga de tres párrafos.

El shard DATA-65 es el tercero de la colección JSONL. El preparador 0.30.0 los carga de forma conjunta y exige dos descripciones para cada tag. El nuevo recibo descriptionStructure debe mostrar 194 documentos, mínimo y máximo de dos y cobertura 97/97. La prueba integrada y las regresiones anteriores leen los tres shards.

Los escritos son originales asistidos por IA, no humanos/no gold y sin terceros. No certifican dialectos ni calidad nativa. G-DATA-30/G-EXTRACT-30 y RUNTIME-30 permanecen sin cambios; interpretación bloqueada.

**CI DATA-65:** pendiente.

### DATA-65 — resultado de CI

Run [46836175508](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46836175508): 776/776 documentos completos, 0 parciales, 188.640 unidades procesadas, 0 discrepancias de escritura y 0 de dirección. Dos narraciones cortas y dos descripciones en 97/97 tags (194 de cada género); diálogos 194. Suite Área 2 **1.025/1.025 pass**, typecheck/build y auditoría QA 30/97 success. El workflow global falló por el build independiente de Área 3; no se modificó esa carpeta. Los gates empíricos permanecen sin cambios y la interpretación sigue bloqueada.

## DATA-66 — segunda carta original para los 97 tags (2026-12-02)

Área 2 añadió 97 cartas originales independientes, una por cada uno de los 97 tags. El corpus suma **873 documentos**, nueve por tag: 270 base (30 idiomas) y 603 regionales (67 variantes). Cada tag tiene dos relatos cortos, dos descripciones, dos diálogos, dos cartas y una narración larga de tres párrafos.

El cuarto shard DATA-66 se lee junto a los tres anteriores. El preparador 0.31.0 exige nueve documentos por tag y emite `letterStructure`, que debe registrar 194 cartas (dos por cada tag). La suite verifica cobertura, unicidad y procedencia de las 97 nuevas entradas, así como la adquisición integrada de todo el conjunto.

Los textos son originales asistidos por IA, no humanos/no gold y sin terceros. No certifican naturalidad dialectal. Los gates empíricos permanecen sin cambios; interpretación bloqueada.

### DATA-66 — resultado de CI

Run [46837540784](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46837540784): 873/873 documentos completos, 0 parciales, 201.338 unidades procesadas, 0 discrepancias de escritura y 0 de dirección. Narraciones cortas: 194, dos por tag; descripciones: 194, dos por tag; cartas: 194, dos por tag; diálogos: 194. Suite Área 2 **1.026/1.026 pass**, typecheck/build y auditoría QA 30/97 success. El workflow global falló por el build independiente de Área 3; la interpretación sigue bloqueada.

## DATA-67 — tercer diálogo original para los 97 tags (2026-12-02)

Se añadió una tercera muestra dialogal para cada uno de los 97 tags (30 códigos base +67 variantes regionales), con cuatro intervenciones por diálogo. El corpus asciende a 970 registros, diez por tag: 300 base y 670 regionales. Distribución: dos relatos cortos, dos descripciones, tres diálogos, dos cartas y una narración larga.

El quinto shard DATA-67 se incorpora al lector de corpus; el preparador 0.32.0 exige diez documentos/tag y calcula `dialogueStructure` con 291 diálogos, tres por tag. Las pruebas comprueban cobertura, unicidad, procedencia y adquisición integrada.

Textos asistidos por IA, no humanos/no gold y sin terceros. No elevan gates empíricos ni abren interpretación.

**CI DATA-67:** Run [46839462706](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46839462706), commit `7874f639cbb26a6f4b18bee65bdce54ac9badef4`: typecheck/build, suite de pruebas y auditoría QA 30/97 de Carpeta 2 en success. La suite integrada confirmó 970 documentos completos, cobertura 30/30 idiomas y 97/97 tags, 291 diálogos (tres por tag) y cero discrepancias de escritura o dirección. El workflow general quedó en failure por el build independiente de Carpeta 3; sus pruebas y la integración 2→3 se omitieron.

## DATA-68 — tercera narración corta en los 97 tags (2026-12-02)

Se añadieron 97 narraciones cortas originales de un párrafo, una para cada tag: 30 base y 67 variantes regionales. El sexto shard es `written-corpus-30-data68.jsonl`, con IDs de documento/fuente nuevos y procedencia AI-assisted, no humana/no gold, sin terceros.

El corpus objetivo queda en **1.067 escritos únicos**: 330 base, 737 regionales, once por tag; 776 literarios y 291 dialogales. La composición por tag es de tres narraciones cortas, dos descripciones, tres diálogos, dos cartas y una narración larga de tres párrafos.

El preparador ahora debe leer seis shards, exigir 1.067 documentos y once por tag, y medir `shortProseStructure` con 291 muestras, tres por tag. Se amplió la suite para comprobar los 97 registros DATA-68 y el paso integral por `acquireSourceText`.

**CI DATA-68:** Run [46841690175](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46841690175), commit `e1f8b45707c40589e5571505892e3b9ab0a2eee0`: typecheck/build independiente de Carpeta 2, suite y auditoría QA 30/97 aprobados. La suite registró 1.028/1.028 pruebas correctas (0 fallos). El observador confirmó 30 idiomas, 97 tags, 330 documentos base, 737 regionales, 1.067/1.067 documentos completos, 0 parciales, 231.299 unidades procesadas, 1.067 textos únicos, 291 narraciones cortas (3/tag), 194 descripciones (2/tag), 194 cartas (2/tag), 291 diálogos (3/tag), 0 discrepancias de escritura y 0 de dirección. El workflow general terminó en failure por el build independiente de Carpeta 3; su suite y la integración real 2→3 se omitieron. Ese resultado no corresponde al build, suite ni auditoría de Carpeta 2. No elevar G-DATA-30/G-EXTRACT-30 ni iniciar interpretación.

## CI DATA-68 — resultado confirmado

Run [46841690175](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46841690175), commit `e1f8b45707c40589e5571505892e3b9ab0a2eee0`: typecheck/build independiente de Carpeta 2, suite y auditoría QA 30/97 aprobados. La suite registró 1.028/1.028 pruebas correctas (0 fallos). El observador confirmó 30 idiomas, 97 tags, 330 documentos base, 737 regionales, 1.067/1.067 documentos completos, 0 parciales, 231.299 unidades procesadas, 1.067 textos únicos, 291 narraciones cortas (3/tag), 194 descripciones (2/tag), 194 cartas (2/tag), 291 diálogos (3/tag), 0 discrepancias de escritura y 0 de dirección. El workflow general terminó en failure por el build independiente de Carpeta 3; su suite y la integración real 2→3 se omitieron. Ese resultado no corresponde al build, suite ni auditoría de Carpeta 2.

Resultado específico de Carpeta 2: el sexto shard, los 1.067 documentos, once escritos por tag, tres narraciones cortas y tres diálogos quedaron cubiertos por build/typecheck, suite y auditoría QA aprobados. El fallo global corresponde al build de Carpeta 3; no se atribuye a DATA-68. Los registros siguen siendo QA sintético asistido por IA, no corpus humano ni gold. G-DATA-30/G-EXTRACT-30 permanecen sin cambios; interpretación bloqueada.

## DATA-69 — tercera descripción original en los 97 tags (2026-12-02)

Se añadieron 97 descripciones originales de un párrafo: 30 idiomas base y 67 variantes regionales. Los registros tienen texto, document ID y source ID únicos, con metadatos del catálogo y procedencia AI-assisted, no humana/no gold, sin contenido de terceros.

El corpus objetivo actual es de **1.164 escritos únicos** (360 base +804 regionales), doce por tag; 873 literarios y 291 dialogales. La composición por tag es de tres narraciones cortas, tres descripciones, tres diálogos, dos cartas y una narración extendida de tres párrafos.

El preparador consume siete shards, reconoce `original-description-3` y `original-variant-description-3`, exige doce documentos por tag y calcula 291 descripciones (tres por tag). Las pruebas incluyen unicidad, cobertura 97/97, procedencia y adquisición integrada.

**CI DATA-69:** CI DATA-69 #46842821685 (commit `b499aa1bfab68cac4936ff9717db1fc7bf113789`) confirmó typecheck/build independiente de Carpeta 2, suite de Carpeta 2 y auditoría QA 30/97 en success. La suite registró 1.029/1.029 pruebas aprobadas, 0 fallos. El observador procesó 1.164/1.164 documentos completos, 0 parciales, 246.838 unidades de texto, 1.164 textos únicos y 0 discrepancias de escritura/dirección. La auditoría independiente del piloto QA informó 291/291 observaciones completas y 0 parciales. El workflow general terminó en failure por el build independiente de Carpeta 3; su suite y la integración real 2→3 se omitieron. El fallo no corresponde a la validación independiente de Carpeta 2. G-DATA-30/G-EXTRACT-30 permanecen sin cambios y la interpretación continúa bloqueada.

## DATA-70 — notas de campo originales para los 97 tags

DATA-70 añadió 97 notas de campo originales: 30 base y 67 regionales, una por tag. La composición correcta es de tres narraciones cortas, tres descripciones, tres diálogos, dos cartas, una narración larga y una nota de campo por tag. La clasificación histórica como tercera carta quedó reemplazada por `DATA_70_ORIGINAL_FIELD_NOTES_97_TAGS.md`.

## DATA-71 — segunda narración extensa original para los 97 tags

DATA-71 incorporó 97 narraciones extensas originales: 30 códigos base y 67 variantes regionales, una segunda narración por cada tag y tres párrafos por texto. Los registros usan `original-long-form-2` y `original-variant-long-form-2`, IDs nuevos y procedencia asistida por IA, no humana/no gold, sin contenido de terceros ni traducción de una semilla común.

El corpus actual contiene **1.358 escritos únicos**: 420 base y 938 regionales, catorce por tag; 1.067 literarios y 291 dialogales. Cada tag tiene dos narraciones extensas y 194 en total. El preparador consume nueve shards, exige catorce registros por tag y calcula `longFormStructure` con mínimo/máximo/promedio de dos narraciones por tag y tres párrafos por documento.

**CI DATA-71 confirmado:** run [46849705222](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46849705222), HEAD probado `eef8847560d7e80a9da408b152c2b06443de9255`: build/typecheck de Carpeta 2 success; suite 1.031/1.031 pass, 0 fail; auditoría QA 30/97 success. Adquisición: 1.358/1.358 documentos completos, 0 parciales, 334.550 unidades de texto, 1.358 textos únicos, 97 segundas narraciones largas y 0 discrepancias de escritura/dirección. Integración real 2→3: 16/16 pass. Suite propia de Carpeta 3: 40/2.210 fallos (2170 pass), ajenos a esta área. G-DATA-30/G-EXTRACT-30 no cambian; la interpretación sigue bloqueada.


## DATA-72 — una entrada de diario original para los 97 tags (2026-12-02)

DATA-72 añade 97 entradas de diario originales de dos párrafos: 30 códigos base y 67 variantes regionales. Los géneros nuevos son `original-diary-entry` y `original-variant-diary-entry`. Cada registro tiene ID de documento y source ID propios, conserva escritura/dirección/tag del catálogo y no utiliza traducciones ni semillas compartidas.

El corpus alcanza 1.455 escritos únicos: 450 base y 1.005 regionales, quince por tag; 1.164 literarios y 291 dialogales. El preparador consume diez shards, valida quince escritos por tag y calcula `diaryEntryStructure` con una entrada de dos párrafos por cada uno de los 97 tags. Los textos son asistidos por IA, no humanos/no gold y no usan contenido de terceros.

**CI DATA-72 confirmado:** run [46851597292](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46851597292), HEAD probado `92be5d8c7abc8a1792295064c3d1cc3f670c6a1b`: build/typecheck de Carpeta 2 success, suite **1.032/1.032 pass** y auditoría QA 30/97 success. El observador confirmó 1.455/1.455 completos, 0 parciales, 373.020 unidades, 1.455 textos únicos, 97 diarios y 0 discrepancias de escritura/dirección. Integración real 2→3: 16/16 pass. La suite independiente de Carpeta 3 tuvo 14/2.210 fallos, ajenos a esta carpeta. G-DATA-30/G-EXTRACT-30 siguen sin cambios e interpretación bloqueada.


## DATA-73 — segunda entrada de diario original para los 97 tags (2026-12-02)

DATA-73 añade 97 segundas entradas de diario originales de dos párrafos: 30 códigos base y 67 variantes regionales. Los géneros nuevos son `original-diary-entry-2` y `original-variant-diary-entry-2`. Cada registro tiene document ID y source ID propios, conserva escritura/dirección/tag del catálogo y no utiliza traducciones ni semillas compartidas.

El corpus alcanza 1.552 escritos únicos: 480 base y 1.072 regionales, dieciséis por tag; 1.261 literarios y 291 dialogales. El preparador consume once shards, valida dieciséis escritos por tag y calcula `diaryEntryStructure` con 194 entradas, dos por cada uno de los 97 tags. Los textos son asistidos por IA, no humanos/no gold y no usan contenido de terceros.

**Primer CI DATA-73:** run [46854605128](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46854605128), HEAD `5d6ff0790e78fdcaebd4311ff3f4933021a4c6a1`: build/typecheck Carpeta 2 success; suite **1.033/1.033 pass**; observador DATA-30 **1.552/1.552 completos, 0 parciales, 402.187 unidades, 1.552 textos únicos y 0 mismatches**. La aserción estructural confirmó 194 diarios, dos por tag. El campo compacto `diaryEntries` del log contó solo la primera tanda (97); commit `cd0cf6f0549f1ae1f32dab20b808192c64fc131e` corrigió el filtro a 194 y queda pendiente el CI repetido. Carpeta 3 suite 2.220/2.220 pass e integración 2→3 16/16 pass. El auditor `audit:assistant-corpus` es un piloto separado de 291 textos, no auditoría de los 1.552 escritos DATA-30. G-DATA-30/G-EXTRACT-30 no cambian ni se inicia interpretación.


## DATA-74 — tercera carta original para los 97 tags (2026-12-02)

DATA-74 añade 97 terceras cartas originales de dos párrafos: 30 códigos base y 67 variantes regionales. Los géneros nuevos son `original-letter-3` y `original-variant-letter-3`. Cada registro tiene document ID y source ID propios, conserva escritura/dirección/tag del catálogo y no utiliza traducciones ni semillas compartidas.

El corpus alcanza 1.649 escritos únicos: 510 base y 1.139 regionales, diecisiete por tag; 1.358 literarios y 291 dialogales. El preparador consume doce shards, valida diecisiete escritos por tag y calcula `letterStructure` con 291 cartas, tres por cada uno de los 97 tags. Los textos son asistidos por IA, no humanos/no gold y no usan contenido de terceros.

**CI DATA-74 confirmado:** run [46856163626](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46856163626), HEAD probado `19c1f6af82fe26438e5e5f0a11bec5e68c5ab901`: build/typecheck de Carpetas 2 y 3 success; suite Carpeta 2 1.034/1.034 pass; suite Carpeta 3 2.224/2.224 pass; integración real 2→3 16/16 pass. El observador procesó 1.649/1.649 completos, 0 parciales, 433.935 unidades, 1.649 textos únicos y 0 mismatches de escritura/dirección. `letterStructure` confirmó 291 cartas, tres por cada tag. El piloto `audit:assistant-corpus` de 291 muestras pasó, pero es independiente del corpus DATA-30. G-DATA-30/G-EXTRACT-30 no cambian ni se inicia interpretación.


## DATA-75 — partes de incidencia originales para los 97 tags (2026-12-02)

DATA-75 añade 97 partes de incidencia originales de dos párrafos: 30 códigos base y 67 variantes regionales. Los géneros son `original-incident-report` y `original-variant-incident-report`; la familia queda clasificada como `structured-report-corpus`. Cada registro tiene document ID y source ID propios, conserva idioma/tag/script/dirección y declara procedencia asistida por IA, no humana/no gold y sin contenido de terceros.

El corpus previsto alcanza 1.746 escritos únicos: 540 base y 1.206 regionales, dieciocho por cada uno de los 97 tags. El preparador consume trece shards, exige dieciocho documentos por tag y añade `structuredReportStructure` con 97 partes, una por tag.

**CI DATA-75 confirmado:** run [46863466377](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46863466377), commit probado `df28d86bcfc18dc44157260ec7a59746e7463677`. La prueba integrada de Área 2 comprobó 1.746/1.746 documentos completos, 0 parciales y 0 discrepancias de escritura/dirección; typecheck/build, suite Área 2, auditoría QA 30/97, suite Área 3 e integración 2→3: success. Las puertas humanas, dialectales y gold no cambian.


## DATA-76 — actas de reunión originales para los 97 tags (2026-12-02)

DATA-76 añade 97 actas originales de dos párrafos: 30 códigos base y 67 variantes regionales. Los géneros son `original-meeting-minutes` y `original-variant-meeting-minutes`; la familia es `meeting-minutes-corpus`. Cada registro tiene document ID y source ID propios, conserva idioma/tag/script/dirección y declara procedencia asistida por IA, no humana/no gold y sin contenido de terceros.

El corpus alcanza 1.843 escritos: 570 base y 1.273 regionales, diecinueve por tag. El preparador consume catorce shards, exige diecinueve documentos por tag y añade `meetingMinutesStructure` para 97 actas, una por tag.

**CI DATA-76 confirmado:** Area 2-3 run [46864626341](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46864626341) y cross-area run [46864626417](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46864626417), ambos success sobre commit probado `a44018bb70423f8eaaba7318dedbc494f0d46ffb`. Typecheck/build, suite Área 2, auditoría QA 30/97, suite Área 3 e integración real 2→3: success. Las puertas humanas, dialectales y gold no cambian.

---

## Corte operativo — hard-stops de corpus externo y cola de revisión humana (2026-12-04)

### Bloqueo a nivel de función

- `2/scripts/prepare-external-training-corpus.mjs` aplica `assertExternalCorpusOperationDisabled` antes de normalizar, parsear, validar, preparar, entrenar, puntuar o evaluar datos procedentes de Common Corpus, Common Voice o Tatoeba. La función exportada `main` también queda bloqueada aunque se invoque con `--help`.
- `2/scripts/audit-common-voice-locale-intake.mjs` bloquea tanto `auditCommonVoiceLocaleIntake` como `runCommonVoiceLocaleIntakeCli` antes de leer archivos.
- `2/tests/own-development-policy.test.mjs` invoca directamente los puntos de entrada síncronos y asíncronos y comprueba el código `EXTERNAL_CORPUS_OPERATION_DISABLED` y el identificador de la política vigente.
- Los comandos de paquete y workflows históricos siguen bloqueados; la adquisición/importación/entrenamiento externo permanece `skipped`. No se habilitó ningún bypass.

### Validación de la corrección

- [Área 2→3 #47279963026](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47279963026), commit `e6d2f6c98665eaa1a1910a2299461e68ec2e84a4`: `success`; build de Áreas 2/3, DATA-101 CJK con holdout por documento, workspace de intake, auditoría de disponibilidad/estado pendiente, exportación/publicación de cola, control de duplicados, suite Área 2 **1.205/1.205**, auditoría QA 30/97, suite Área 3 **2.583/2.583** e integración real 2→3 **16/16**. La auditoría de solapamiento con corpus externos quedó `skipped`.
- [Área 1 #47280335034](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47280335034), commit `3bda5a07de43d73f31c85a5ec7437a009bd3f435`: `success`; type-check/build, suite completa, benchmark y matriz Node.js 26 Ubuntu/Windows/macOS.
- [Integración transversal #47280335187](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47280335187), mismo commit: `success`; builds 1/2/3, suites de las tres áreas, auditorías de paquetes/muestras originales y pruebas reales de integración entre áreas.
- [Regresión sintética y hard-stop #47280335240](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47280335240): adquisición/entrenamiento externo `skipped`, conforme a la política vigente.

### Cola de revisión humana

El workflow [Área 2→3 #47279963026](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47279963026) publicó el artefacto `area2-human-acquisition-queue` (1.175 bytes, metadatos/cola sin textos fuente). El workspace distingue 30 idiomas base, 97 tags y 194 espacios de revisión. **Un espacio de revisión no es una respuesta humana ni una aprobación**: las revisiones competentes, los derechos/consentimientos y la adjudicación siguen pendientes.

### Gates que no cambian

- `G-DATA-30 = 0/30` y `G-EXTRACT-30 = 0/30`; aceptación humana/gold permanece en cero.
- Los escritos asistidos por IA siguen clasificados como borradores originales, no como corpus humano certificado ni gold.
- Los candidatos de segmentación CJK no se insertan automáticamente en producción; requieren revisión por variante y evidencia aprobada.
- No se incorpora, descarga para reutilización, importa, prueba, evalúa ni entrena con material externo bajo la autorización general de referencia-only.

**Conclusión:** los bypass de función heredados están bloqueados y las regresiones directas pasan. Esto mejora seguridad y validación de Área 2; no cierra DATA-30, G-EXTRACT-30 ni la aceptación lingüística humana.


## DATA-166 — adquisición humana PD/CC0 privada ejecutada y auditada (4 de diciembre de 2026)

Se completó el primer recorrido real DATA-163 de extremo a extremo en [workflow 47303806665](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47303806665): build de Área 2, pruebas del auditor y guardas, adquisición de una obra humana CC0 en tamil, extracción, informe agregado y eliminación del staging privado temporal.

- Una obra / un texto distinto, tag `ta`, familia literaria; representatividad real del informe: **1/30 idiomas** y **1/97 tags**. No hay muestra de diálogo.
- Bytes e integridad: SHA-256 verificado, evidencia CC0 coincidente; manifiesto con obra, edición y transcripción separados. Revisiones exactas fijadas a `oldid=1960136` (ficha de derechos) y `oldid=1960143` (página textual).
- Observación técnica: 90.253 puntos de código, 90.253 unidades procesadas, 1 documento completo técnicamente, 0 parciales, 33 advertencias y 0 omisiones. Staging efímero total: 246.117 bytes.
- QA lingüístico: `languageFit=mixed`, no `consistent`. El recorrido técnico pasó, pero la homogeneidad lingüística del documento requiere revisión competente; no se afirma calidad nativa/semántica.
- El contenido fuente no se incorporó a Git ni a DATA-30; el workflow borró el workspace temporal. El informe agregado no publica texto ni identificadores privados.

La ampliación documental DATA-165 (`docs/DATA_165_MULTILINGUAL_CLASSICS_CANDIDATE_COVERAGE_AND_GAPS.md`) inventaría 97 registros candidatos agrupados en 27/30 idiomas de una colección pública, pero son candidatos de catálogo, **no adquisiciones aprobadas**. Faltan obras revisadas de indonesio (`id`), rumano (`ro`) y danés (`da`) dentro de ese inventario; incluso para los otros 27 idiomas hacen falta revisiones por obra/edición/transcripción y jurisdicción. No se usa ni se descarga automáticamente esa colección.

**Gates sin cambio:** `G-DATA-30=0/30`, `G-EXTRACT-30=0/30`; `COMPRENSIÓN-30` sigue bloqueada. DATA-163 es exclusivamente prueba privada, sin entrenamiento, gold, producto, runtime, redistribución o admisión al intake propio.


## DATA-167 — advertencias clasificadas por capa (4 de diciembre de 2026)

El observador de superficie ahora expone contadores agregados de advertencias por capa; el auditor privado los conserva en el informe sin almacenar mensajes, texto fuente ni spans. CI [47304809493](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47304809493) **success**: build, regresiones, adquisición CC0 privada, auditoría y limpieza aprobados.

Desglose de las 33 advertencias del documento tamil de prueba: superficie 7; segmentación de grafemas 3; estructura 4; unidades de texto 5; citas 4; números 4; puntuación 3; marcas índicas 3; marcas RTL 0. Los contadores suman 33 exactamente. La señal `languageFit=mixed` persiste; esto no acredita dominio lingüístico nativo y requiere análisis/revisión posterior.

La mejora es de observabilidad de QA, no de corpus: no añade documentos, no modifica derechos, no eleva gates ni altera DATA-30.


## DATA-168 — segundo idioma incorporado al recorrido privado de prueba (4 de diciembre de 2026)

El workflow [47307014465](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47307014465) terminó **success** y ejecutó en staging temporal separado la muestra tamil CC0 existente y una segunda muestra española PD/CC0: *Tomóchic*, obra de Heriberto Frías (1893), edición Bouret de 1911, transcripción CC0 del repositorio fijado al commit `9b46e42725b2a7409d057eed93498682a3801099`.

**Resultado español:** 398.336 bytes recibidos, 387.660 puntos de código del texto preparado, SHA-256 y evidencia CC0 verificados. El observador se elevó al máximo permitido de 250.000 puntos de código por documento; procesó 249.999 unidades / 250.000 puntos y registró 1 omisión. La extracción queda correctamente marcada **1 documento parcial, 0 completos**. `languageFit=mixed` persiste; el tramo observado contiene 197.342 puntos latinos, 6 árabes, 1 hebreo y 52.651 comunes. El informe no incluye texto ni spans. La fuente se identifica como OCR ruidoso con 244 líneas divergentes en la nota de procedencia; no es gold ni texto revisado por hablante nativo.

La muestra se cuenta únicamente como código base `es`; el locale de origen `es-MX` no se interpreta como certificación de la variante. En el mismo workflow, la obra tamil produjo 1 documento técnico completo de 90.253 puntos, con `languageFit=mixed` y 33 advertencias. Los dos workspaces se borraron al finalizar la ejecución.

**Contabilidad:** hay dos muestras humanas de prueba externa ejecutadas (ta y es) en dos workspaces separados. No hay todavía un inventario integrado de corpus humano propio 2/30, no se modifican los gates y no se habilita la Fase 3.

**Limitación pendiente concreta:** la muestra española supera el máximo de observación de 250.000 puntos; hace falta diseñar procesamiento por segmentos con continuidad de spans, reconciliación de estructura y contabilidad por unidad para cubrir textos largos sin declararlos completos por un prefijo.


## DATA-169 — procesamiento completo por chunks en la muestra española (4 de diciembre de 2026)

El auditor privado ahora divide textos extensos con `Intl.Segmenter` en límites de grafema y procesa cada tramo bajo el límite de 250.000 puntos; después reconcilia los resultados en un único documento. La prueba sintética verifica una entrada mayor que 250.000 puntos y la conservación exacta del total.

CI de extremo a extremo [47307579219](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47307579219) **success**. La muestra española de *Tomóchic* se observó íntegramente: 387.660 puntos / 387.660 unidades, 2 tramos, 1 frontera, 1 documento completo técnicamente, 0 parciales y 0 omisiones. Conteos por escritura: 305.652 latinos, 7 árabes, 3 hebreos, 1 tailandés y 81.997 comunes. Warning count 54; por capa: grafemas 6, índices 0, números 8, puntuación 6, citas 8, RTL 0, estructura 8, superficie 10, unidades 8. `languageFit=mixed` persiste y exige revisión humana competente; OCR está marcado como ruidoso, sin calidad gold/native.

El informe concilia todos los puntos del texto y mantiene una sola fila documental; no publica texto ni spans. Se eliminaron los workspaces privados temporales. El tag contabilizado sigue siendo español base `es`, no se acredita `es-MX`. No se alteran gates: G-DATA-30=0/30, G-EXTRACT-30=0/30; COMPRENSIÓN-30 continúa bloqueada.


## DATA-170 — adquisición privada ampliada a cuatro idiomas base (4 de diciembre de 2026)

El workflow [47308674943](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47308674943) terminó **success**: instalación, build de Área 2, las pruebas unitarias de los tres adaptadores, cuatro adquisiciones reales, cuatro auditorías agregadas, publicación de resultados y limpieza de los workspaces privados.

Se verificaron por separado cuatro obras humanas y sus derechos:
- ta: obra CC0 de Tamil Wikisource, 90.253 puntos, 90.253 unidades; SHA-256 y evidencia CC0 verificados; 1 documento completo, 33 advertencias, 0 omisiones; languageFit=mixed.
- es: Tomóchic (1893), edición 1911, con el prólogo de José Ferrel revisado como contribución separada; 387.660 puntos/unidades; SHA-256 y CC0 verificados; 1 documento completo tras segmentación grapheme-safe en 2 tramos; 54 advertencias, 0 omisiones; languageFit=mixed.
- en: Leaves of Grass, primera edición de 1855; 169.137 puntos/unidades; SHA-256 y CC0 verificados; 1 documento completo; 26 advertencias, 0 omisiones; languageFit=consistent.
- fr: Candide, edición Beuchot 1829, con sus notas/editorial revisadas separadamente; 198.439 puntos/unidades; SHA-256 y CC0 verificados; 1 documento completo; 27 advertencias, 0 omisiones; languageFit=consistent.

Los resultados de script-count y advertencias por capa están detallados en DATA-170 de docs/DATA_163_OWNER_AUTHORIZED_PD_CC0_HUMAN_TEST_CORPUS.md. En español se mantienen 7 caracteres árabes, 3 hebreos y 1 tailandés; requiere revisión de contexto/OCR. Tamil y español no alcanzaron estado consistent. Ningún resultado es gold o aprobación de hablante nativo.

La clasificación de idioma de origen se limita a los tags base ta, es, en y fr. Los locales de origen es-MX, en-US y fr-FR no acreditan los tags regionales correspondientes del catálogo de Área 2.

**Importante:** las cuatro obras se auditaron en cuatro workspaces privados independientes. El workflow demuestra cuatro recorridos exitosos de adquisición, no una integración persistente en un único corpus 4/30. Los contenidos fueron eliminados de los runners y no se incorporaron al repo, a DATA-30, entrenamiento, gold, runtime o producto.

G-DATA-30 = 0/30; G-EXTRACT-30 = 0/30; COMPRENSIÓN-30 continúa bloqueada.

## DATA-185 — desarrollo con corpus externo licenciado (4 de diciembre de 2026)

DATA-159 autoriza materiales externos para desarrollo práctico, sujetos a derechos/licencias por recurso. La política raíz se ha alineado en la rama `data30/area2-data185-authorized-development-acquisition`; el hard-stop de consulta-only permanece como guarda heredada únicamente para los adaptadores genéricos no migrados.

DATA-185 implementa un nuevo catálogo allowlist PD/CC0 de cinco registros con revisión por obra/edición/transcripción en Brasil y commit upstream fijado: español, inglés, francés, portugués e italiano. No cuenta todavía como 30/30 ni 97/97 y no acredita variantes regionales.

El nuevo adaptador guarda textos y manifiestos en `2/.private-development-corpus/` y verifica bytes, SHA-256, escritura, segmentación grapheme-safe y observador de superficie de origen. El ámbito actual es desarrollo de componentes; training, runtime, producto, gold y redistribución están desactivados. DATA-163 permanece exclusivamente test-only. No se mezclan materiales externos con el intake author-owned ni con el corpus sintético asistido por IA.

**Estado:** código, catálogo, pruebas y workflow añadidos a la rama; CI pendiente. El push a main activará un lote de adquisición real efímero; la ejecución local permitirá conservar los textos en el workspace privado. Las métricas de `languageFit`, advertencias y omisiones se revisarán por separado; una observación técnica completa no implica naturalidad nativa ni calidad gold.

**Próximos pasos:** validar CI y lote real; revisar cinco fuentes por escritura/calidad; ampliar catálogo con expedientes legales y licencias individuales, priorizando id/ro/da; implementar adaptador separado para tamil y para licencias CC BY/CC BY-SA; mantener G-DATA-30/G-EXTRACT-30 y COMPRENSIÓN-30 sin cambios hasta satisfacer sus puertas propias.

## DATA-185 — estado de adquisición real

La ejecución real [#47476795846](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47476795846) adquirió y procesó temporalmente cinco obras PD/CC0 revisadas (es/en/fr/pt/it): 1.266.629 puntos de código y 1.294.491 bytes, en siete segmentos, 186 advertencias y cero omisiones. La auditoría verificó SHA-256 y completitud en los cinco documentos. El staging fue eliminado del runner y ningún texto externo se guardó en Git. El ajuste de idioma fue consistent para en/fr/pt y mixed para es/it; esos dos documentos requieren diagnóstico antes de reuso técnico. Es una adquisición válida para desarrollo interno, pero solo 5/30 bases y 5/97 tags base; no abre G-DATA-30, G-EXTRACT-30 ni COMPRENSIÓN-30. No existe aún copia local persistente.

## DATA-186 — resultado de la revisión de mezcla de escrituras

DATA-186 separó en el informe DATA-185 la compatibilidad de escritura y la dirección. La segunda adquisición real [#47477182958](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47477182958) confirmó que Tomóchic (es) contiene siete puntos árabes y tres hebreos distribuidos en dos chunks por escritura, y presenta LTR/RTL; no hay unidades de letras mixtas. I Canti (it) contiene 71 puntos griegos y dos cirílicos, con dirección LTR y sin unidades mixtas. En ambos se mantiene `scriptFit=mixed`; en Tomóchic también `directionFit=mixed`. En/fr/pt siguen consistent. Los resultados no demuestran error: el griego puede ser cita legítima y los caracteres aislados pueden ser OCR; se requiere cotejo con los escaneos de las ediciones exactas antes de corregir. El texto no fue persistido por el runner y no se abren gates.

## DATA-186 — cola manual y límites

La cola `data/development-corpus/source-fit-review-queue.json` mantiene dos fuentes (`es`, `it`) pendientes de cotejo con su edición original. Es una cola de calidad, no una aprobación lingüística: no contiene texto ni excerpts, no modifica manuscritos y no abre gates. Las decisiones deben basarse en el scan/edición y conservar hash y diff privados.

## DATA-190 — automatización de la cola de cotejo

Se ha añadido una exportación local repetible de las candidaturas de escritura inesperada de DATA-185/189. El comando npm --prefix 2 run audit:authorized-development-corpus:review -- --workspace ./.private-development-corpus reaudita los textos ya adquiridos y crea .source-fit-review-queue.json dentro del workspace privado. El contenido es metadato de fuente/coordenadas, sin texto ni glifos; el archivo queda ignorado por Git, se escribe atómicamente y con permisos 0600. DATA-190 no resuelve las incidencias ni modifica los gates. La cobertura demostrada sigue en 5/30 idiomas base y 5/97 tags base; no se ha demostrado adquisición para los otros 25 idiomas ni las 92 variantes restantes. La validación CI de este cambio está pendiente. Ficha: [DATA-190](docs/DATA_190_PRIVATE_SOURCE_FIT_REVIEW_EXPORT.md).

## DATA-191 — descubrimiento de metadatos de fuentes candidatas

El manifiesto upstream fijado de 144 obras y 66 locales contiene 103 registros candidatos asociados con 27/30 idiomas base del proyecto. No se encontraron registros para indonesio (`id`), rumano (`ro`) ni danés (`da`). Los candidatos se almacenaron como metadatos en `data/development-corpus/upstream-source-candidate-inventory.json`; no se descargó ni almacenó el texto de las obras. Todos permanecen sin revisión de derechos, edición y transcripción, y no se autoriza adquisición ni uso técnico alguno con DATA-191. La cobertura aprobada/adquirida del proyecto no cambia: 5/30 idiomas base y 5/97 tags. La etiqueta upstream de dominio público en EE. UU. no acredita derechos en Brasil ni en otras jurisdicciones. Se debe revisar cada obra y buscar fuentes alternativas para los tres idiomas ausentes. Ficha: [DATA-191](docs/DATA_191_UPSTREAM_SOURCE_CANDIDATE_INVENTORY.md).

## DATA-192 — investigación de las tres bases ausentes en el manifiesto inicial

Para `da`, `ro` e `id` se localizaron cuatro pistas de fuente. ADL de la Biblioteca Real danesa declara 156 obras/78 autores y PDM 1.0; ELTeC-rom declara 95 novelas con textos PD y marcado TEI CC BY 4.0; para indonesio se encontró un dataset bibliográfico de 58 obras cuyo CC BY 4.0 se limita a los metadatos y reconoce restricciones para distribuir textos completos, además del candidato `Azab dan Sengsara` aún bloqueado por discrepancias de fecha y edición. Se recuperó un único XML rumano ROM045 para inspección de cabecera, sin guardar ni ingresar su cuerpo al corpus. Ninguna pista está aprobada ni adquirida. El ZIP danés se intentó recuperar, pero no se obtuvo; el XML rumano ROM045 sí se recuperó para inspección y no se integró. DATA-192 no modifica los contadores: siguen 5/30 bases y 5/97 tags. Ficha: [DATA-192](docs/DATA_192_UNCOVERED_LANGUAGE_SOURCE_EVIDENCE.md).

La investigación danesa avanzó hasta una edición original concreta: `Stille Eksistenser` (1886), 403 páginas, con cuatro relatos de Herman Bang y declaración de derechos libres del propio registro de la Biblioteca Real; incluye `Ved Vejen`, cuyas páginas 167–403 constan en una ficha bibliográfica. No se descargó ni se incorporó ese PDF; falta inspección visual de páginas, hash de bytes y preparación del texto. Por tanto, sigue siendo candidato no aprobado y la cobertura permanece 5/30 y 5/97.

La recuperación del facsímil de 1886 se intentó desde el entorno de ejecución, pero falló porque el DNS del contenedor no pudo resolver `www.kb.dk`; no se recibieron bytes ni se generó archivo. El dato queda documentado como bloqueo técnico, no como adquisición. El contador de corpus aprobado no cambia.

