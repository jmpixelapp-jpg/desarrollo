# DATA-30 — registro de adquisiciones externas reales y coordinación inicial de entrenamiento

**Fecha de registro:** 2026-12-06 (hora local de proyecto; las marcas UTC de GitHub corresponden al 2026-12-07)  
**Rama:** `fix/data30-source-intake-20261206`  
**PR:** [#418](https://github.com/jmpixelapp-jpg/desarrollo/pull/418)  
**Commit base de evidencia:** `3e124055e3158f4f1a837dc17b40d0e922da4517`  
**Workflow de preentrenamiento:** [run 47723327295](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47723327295)

## 1. Resultados con artefacto publicado

### Tatoeba — CC0-1.0, oraciones originales
- Ejecución: [47723167714](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47723167714).
- Artefacto: `data30-tatoeba-cc0-original-sentences-47723167714`, ID `16018406989`.
- Resultado: **86.963 oraciones originales admitidas** desde el export oficial CC0-only; sin audio, traducciones, IDs de colaboradores ni datos demográficos.
- Idiomas base observados: **20/30**.
- Ausentes: `el, fa, id, ko, ro, ta, th, tr, ur, vi`.
- Advertencia de balance: varios idiomas tienen volúmenes mínimos (por ejemplo, zh=1, ja=2, ar=2, cs=4 y no=5); presencia no significa cobertura útil ni equilibrada.
- Tareas de la fuente: reconocimiento, reconstrucción de orden superficial, cloze/continuación débil y contexto intraoracional. No aporta pares de traducción auténticos ni supervisión de variantes regionales.
- Splits publicados: language-recognition 78.145/4.453/4.365; syntax 66.278/3.807/3.683; comprehension 66.278/3.807/3.683; generation 66.278/3.807/3.683; context 18.350/1.038/995 (train/dev/test).
- Hash del archivo CC0 de origen: `483274b89de5ffde1c82cfbb97ffed41cbd9372effaf2cb12ca57334e41e0537`.

### Wikidata Lexemes — CC0-1.0
- Ejecución: [47723167715](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47723167715).
- Artefacto: `data30-wikidata-lexemes-cc0-47723167715`, ID `16018263153`.
- Resultado: **10.568 train / 345 dev / 666 test**.
- 30 idiomas base completados, cero errores declarados por el importador.
- Auditoría de cada registro aprobada: rightsBasis CC0-1.0, tarea morphology, procedencia source-annotated, splits preservados y sin fuga del mismo documento entre particiones.
- Alcance: morfología léxica; no cubre las otras ocho tareas ni demuestra competencia lingüística.

### Wikidata estructurado — CC0-1.0
- Ejecución: [47723167730](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47723167730).
- Artefacto: `data30-wikidata-cc0-47723167730`, ID `16017439500`.
- Resultado: **870 relaciones estructuradas**; 29 idiomas completados de 30.
- Fallo parcial: noruego (`no`) agotó reintentos después de respuestas HTTP 502 transitorias.
- Importador downstream preparó registros de relaciones semánticas con supervisión source-annotated. Son relaciones estructuradas de fuente, no juicios humanos de razonamiento, inferencia discursiva ni QA.
- No se informa 30/30; el idioma ausente y el carácter parcial quedan registrados.

### United Nations Parallel Corpus v1.0 — dominio público
- Ejecución: [47723167799](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47723167799).
- Artefacto: `data30-un-parallel-corpus-v1-47723167799`, ID `16017943189`.
- Cuatro fragmentos oficiales descargados, archivo principal de 3.858.704.445 bytes, SHA-256 `1f2e68d5fbcb64502eebd43ad790c927a2b6d00ac703670562889c881df4552e`.
- Archivo oficial de conjuntos de prueba/desarrollo descargado aparte (3.620.708 bytes), SHA-256 `0b4040d723eab132fadc7809a329a4787b338a424ef23bfe3e029d41b7e0153d`; marcado evaluation-only y nunca se fusiona con train.
- Observadas 11.365.709 alineaciones; muestreadas 2.000; producidos **60.000 ejemplos source-annotated** en 30 direcciones (seis idiomas oficiales, 6×5).
- Hash del archivo de entrenamiento muestreado: `d4bb0450ef60a4fb12860931ae6b4af5b0b96696740ff87fbd98b64bb757f30a`.
- Alcance: traducción paralela auténtica entre ar, zh, en, fr, ru y es. No cubre los 24 idiomas base restantes, no proporciona 97 variantes, y no se usa como evidencia de semántica/razonamiento fuera de su tarea paralela.

## 2. Adquisiciones que seguían ejecutándose al último control

| Fuente | Ejecución | Estado observado |
|---|---:|---|
| Wikidata etiquetas BCP-47 exactas | [47722927975](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47722927975) | En curso; no hay artefacto publicado en este registro |
| PD Text Corpus — 7 ediciones permitidas | [47722927957](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47722927957) | Checkout fijado aprobado; importación todavía en curso |
| Midvash — 18 ediciones PD sourceVerified | [47722927961](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47722927961) | Checkout fijado aprobado; importación todavía en curso |

Las ediciones están restringidas a sus allowlists fijadas por commit. El cambio de nombre upstream/local en Midvash solo elimina una comparación de etiqueta de presentación; se conservan las condiciones estrictas de slug, idioma, revisión fijada, licencia Public Domain y `sourceVerified=true`. Ninguna edición de derechos inciertos, CC-BY o excluida se incorpora.

## 3. Pruebas, integración y entrenamiento

- Validación estricta posterior a los cambios de adquisición: [47722928197](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47722928197), **1.337 pruebas aprobadas, 0 fallidas**. Incluye las regresiones de consulta Wikidata y metadatos Midvash. Esta ejecución valida software; no acredita aprendizaje.
- Integración narrativa Área 2→3: [47723331253](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47723331253), success.
- Contrato transversal: [47723331246](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47723331246), seguía en curso al último control.
- El workflow experimental de preentrenamiento conjunto [47723327295](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47723327295) ejecutó sintaxis, instalación y suite de tests; después quedó esperando los siete artefactos de la misma rama. **No había llegado a construir el dataset mixto ni a ejecutar actualización de pesos. No existe checkpoint de esta corrida en la evidencia consultada.**

## 4. Lectura de cobertura sin inflar resultados

- El conjunto Tatoeba por sí solo no cubre diez idiomas base y tiene fuertes desequilibrios de volumen.
- Wikidata Lexemes ofrece morfología en 30 idiomas base, pero es un objetivo delimitado.
- Wikidata estructurado aporta relaciones semánticas de fuente en 29 idiomas; la consulta de noruego quedó parcial.
- La ONU aporta 30 direcciones de traducción entre sus seis idiomas oficiales, no cobertura de todos los idiomas del proyecto.
- Las fuentes bíblicas, cuando terminen, son suplementos de dominio escritural y no deben describirse como narrativa general.
- La obtención de tags BCP-47 exactos es independiente de la adquisición de textos: una etiqueta RDF no prueba dialecto nativo ni capacidad de generación regional.
- La cobertura total 97/97 no está demostrada por estos resultados.
- El motor actual v0.1 intercalará nueve etiquetas de tarea con parámetros compartidos, pero reutiliza una pérdida autoregresiva común; no tiene aún nueve cabezas/pérdidas lingüísticas especializadas ni evaluación de competencia por tarea. Aun si el preentrenamiento experimental supera sus puertas, no se debe presentar como razonamiento o comprensión funcional validada.

## 5. Próximos pasos verificables

1. Resolver o registrar los resultados finales de las tres importaciones en curso y añadir sus métricas/artefactos a esta bitácora y al registro source-specific.
2. Permitir al job 47723327295 construir el dataset mixto solo con los artefactos válidos de esta rama; mantener los controles cerrados de derechos, procedencia, deduplicación, fuga y cobertura.
3. Registrar por tarea y por idioma los huecos reales. No relajar la puerta para ocultar idiomas ausentes.
4. Si el preflight 30/30 falla, mantener preentrenamiento detenido y documentar cada brecha; no declarar finalización.
5. Desarrollar arquitectura contextual y objetivos/pérdidas diferenciados para reconocimiento, morfología, sintaxis, semántica, contexto, comprensión, generación, traducción y variantes.
6. Exigir evaluación independiente por tarea, idioma y tag exacto antes de afirmar capacidades. La puerta final de 97 tags sigue siendo obligatoria.

**Estado al cierre de este registro:** adquisición externa real completada para cuatro fuentes (una con cobertura parcial); tres adquisiciones principales en curso; suite de software aprobada; entrenamiento conjunto todavía esperando artefactos; ningún resultado de comprensión, razonamiento o competencia 30/97 afirmado.


## Incidente de publicación PD Text Corpus / corrección (2026-12-07 UTC)

- Run [47722927957](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47722927957): checkout sparse de la revisión fijada y lectura de las siete ediciones permitidas completados. La validación del manifiesto confirmó exactamente `en`, `en-bsb`, `zh-Hant`, `zh-Hans`, `de`, `fr`, `es`, 40 pares de ediciones y los siguientes recuentos train/dev/test: language-recognition, syntax, context, comprehension y generation 700/105/105 cada uno; translation y semantics 2.000/400/400 cada uno; regional-variant 200/30/30.
- La ejecución quedó en **failure únicamente al publicar el artefacto**: la ruta de `actions/upload-artifact` contenía una barra invertida antes de `${{ runner.temp }}`, de modo que no coincidía con la carpeta temporal donde el importador había escrito y la validación acababa de comprobar manifiesto/splits. Los archivos privados fueron eliminados por el paso `always()`; el run no dejó artefacto descargable y no es elegible para el constructor ni para entrenamiento.
- Se corrigieron las expresiones de GitHub Actions y el path de subida en ambos workflows bíblicos (PD Text Corpus y Midvash), se añadió una regresión en la suite estándar y se dejó a los workflows afectados reejecutarse por sus filtros de cambio.
- El run conjunto [47723327295](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47723327295) terminó `failure` en la espera de fuentes porque el proveedor PD Text Corpus quedó marcado fallido; no alcanzó el paso de construcción de dataset, auditoría ni actualización de pesos. No hubo entrenamiento ni checkpoint en esa corrida.
- Wikidata exact language tags [47722927975](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47722927975) y Midvash [47722927961](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47722927961) permanecían en curso al último control; no se afirma que hayan publicado artefactos.



## Estado tras corregir publicación bíblica (2026-12-07 UTC)

- Corrección en commit `c8d15ff732072d9e7f4dc3e7f7fb0d5ec4829c4e`: eliminadas las barras invertidas delante de expresiones GitHub Actions y sustituidos los globs de archivos por los directorios reales de salida en los workflows de PD Text Corpus y Midvash. La suite contiene una prueba para detectar regresiones en estos contratos de subida.
- PD Text Corpus nuevo run [47724838958](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47724838958) y Midvash nuevo run [47724838988](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47724838988) estaban procesando/importando a las 00:50Z; no había artefacto publicado todavía.
- Exact BCP-47 tags run [47722927975](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47722927975) y primer Midvash run [47722927961](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47722927961) aún activos al último control. Se conservan como ejecuciones en curso; no se cuentan como artefactos.
- Entrenamiento conjunto anterior [47724838882](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47724838882) falló porque el proveedor PD Text Corpus no había publicado artefacto. No construyó dataset mixto ni actualizó pesos.
- Nueva validación estricta [47724975791](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47724975791): **1.344/1.344 tests**. El resultado de código es independiente del estado de entrenamiento.

## Nuevas adquisiciones verificadas — actualización 2026-12-07 UTC

### Literatura clásica multilingüe CC0 + obras Public Domain

- Workflow [47725952580](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47725952580) terminó `success`.
- Artefacto `data30-multilingual-classics-cc0-47725952580`, ID `16018479183`, 6.287.452 bytes comprimidos, SHA-256 del ZIP `ac377bcf54e6fe049afa66ee60eca267eeca998b3da570fd65777d18229a0a0f`.
- Resultado real: **92 libros**, **2.436.333 palabras** según el manifiesto upstream, **17.745.289 bytes** de texto original, **35 tags BCP-47 exactos** y **27 idiomas base**.
- Tags exactos: `ar, bn, cs, de-AT, de-DE, el, en-AU, en-CA, en-GB, en-US, es-ES, es-MX, fa, fr-CA, fr-FR, he, hi, it, ja, ko, nl, no, pl, pt-BR, pt-PT, ru, sv, ta, th, tr, uk, ur, vi, zh-Hans, zh-Hant`.
- Idiomas base ausentes en esta fuente: `da, id, ro`.
- Los ficheros japoneses suman solo 710 palabras y los de chino tradicional 669; los registros de menos de 2.000 palabras quedan marcados metadata-only y no aptos para el entrenamiento actual.
- Pinned upstream commit `9b46e42725b2a7409d057eed93498682a3801099`; verificación por libro de frontmatter, tamaño, UTF-8 y SHA-256; deduplicación binaria global del lote sin colisiones.
- El artefacto es **adquisición documental privada, todavía no dataset de entrenamiento**: no se crearon splits, no se inventaron etiquetas de sintaxis/semántica, no hay checkpoint ni actualización de pesos.

### PD Text Corpus (siete ediciones bíblicas permitidas)

- Workflow [47724838958](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47724838958) terminó `success`.
- Artefacto `data30-pd-bible-corpus-task-examples-47724838958`, ID `16019531918`, 1.047.267 bytes, SHA-256 del ZIP `ea06f47c1c7d5e39fa2f48d5fa39017b497f56edc0177359a79d19d1e82bcd87`.
- Ediciones aceptadas: `en, en-bsb, zh-Hant, zh-Hans, de, fr, es`; 40 pares de versiones.
- Recuentos train/dev/test declarados por el manifiesto: language-recognition, syntax, context, comprehension y generation 700/105/105 cada una; translation y semantics 2.000/400/400 cada una; regional-variant 200/30/30.
- El manifiesto de adquisición confirma que no incluye el texto fuente directamente. La existencia de ejemplos no demuestra que las etiquetas sean anotaciones humanas ni que los splits sean independientes por obra. Se conserva fuera del entrenamiento mixto hasta auditar constructor, procedencia de cada etiqueta, fuga entre libros/versículos y correspondencia exacta de tags DATA-30.

### Estado de otras adquisiciones

Midvash sourceVerified (run `47724838988`) y Wikidata exact BCP-47 (run `47722927975`) seguían activos al último sondeo. No se contabilizan como adquiridos hasta disponer de artefacto publicado y controles finales. Los runs anteriores de Midvash no se cuentan dos veces.
