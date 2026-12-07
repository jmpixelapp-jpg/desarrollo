# DATA-30 — endurecimiento de adquisición de fuentes externas
Fecha: 2026-12-06
Rama de corrección: `fix/data30-source-intake-20261206`
Base: PR #395, `work/data30-neural-engine-main-20261206`

## Alcance
Correcciones acotadas a dos importadores y sus puertas CI. No se cambia la política de derechos: el contenido sigue requiriendo dominio público o CC0 verificable, identificación de versión, hash/procedencia y particiones train/dev/test. El entrenamiento mixto no se despacha desde esta corrección; permanece condicionado a que todas las adquisiciones, el constructor del dataset y las auditorías pasen.

## Correcciones implementadas

1. **Wikidata — tag BCP-47 literal.** El flujo pasaba el objeto `target` a `queryTag`; se corrigió para pasar `target.languageTag`. La construcción de consulta queda separada en una función pura que rechaza objetos, tags malformados y entradas arbitrarias antes de hacer HTTP. Se corrige también el límite de reintentos (la condición anterior comparaba `attempt===3` en un bucle que solo alcanzaba 0, 1 y 2), se serializan las solicitudes para reducir presión sobre SPARQL y se impide publicar artefactos vacíos. El importador puede probarse por importación sin arrancar la descarga.

2. **Midvash — separar identidad/derechos de etiqueta visible.** El validador comparaba `metadata.name` del upstream con una etiqueta de presentación local; 10 de 18 ediciones tenían nombres legítimos diferentes pese a coincidir en slug, idioma, licencia `public-domain` y `sourceVerified=true`. Se elimina solo esa igualdad no jurídica. Se mantienen la versión fijada por commit, slug, idioma, licencia exacta, atestación de fuente y pertenencia del tag al catálogo. El manifiesto conserva el nombre upstream y guarda la etiqueta local separadamente como `displayName`.

3. **Corpus PD — comparación estable del allowlist.** La adquisición de `pd-text-corpus` generó los siete conjuntos de datos/splits; el workflow falló solo porque el orden devuelto por el manifiesto no coincidía con el orden del array esperado. La validación ahora compara conjuntos ordenados, exige el tamaño exacto y rechaza duplicados.

4. **CI.** La rama de corrección queda incluida explícitamente en los filtros de los tres workflows de adquisición afectados y en el workflow de validación estricta. Se añaden pruebas de regresión para Wikidata y la validación de metadatos Midvash.

## Evidencia anterior a la corrección
- Run `47652069521`: Wikidata descargó/manifiestó cero filas de reconocimiento porque consultó `[object Object]`; falló la comprobación de train no vacío.
- Run `47652059547`: PD text corpus produjo las ediciones aprobadas y filas por tarea, pero falló la comparación de arrays en distinto orden.
- Run `47652130594`: el importador Midvash rechazó `ar/svd` exclusivamente porque su nombre oficial upstream no coincide literalmente con el alias local.
- Run `47652186557`: validación anterior de DATA-30, 1.330 pruebas aprobadas; confirma estado del código previo, no el de esta corrección.

## Pruebas nuevas
- La consulta SPARQL recibe un BCP-47 string exacto y rechaza objetos/malformados.
- El metadato Midvash acepta diferencias de nombre visible solo si slug, idioma y derechos por versión siguen verificados; rechaza cambios de licencia, fuente, identidad o tag fuera del catálogo.
- El workflow de Biblia compara exactamente siete ediciones permitidas sin depender del orden.

## Coordinación de fuentes para el entrenamiento
El entrenamiento mixto se ha habilitado en esta rama solo como una puerta automática: espera hasta cinco horas por los siete artefactos obligatorios de la **misma rama**, evitando mezclar ejecuciones antiguas o de otras ramas. PleIAs permanece opcional y solo se incorpora si hay filas individualmente aptas PD/CC0. El constructor, auditoría de derechos/splits y puerta 30/30 por tarea deben aprobar antes de iniciar los nueve objetivos. Esta preformación inicial no exige 97/97 tags; sus tags observados y variantes reales deben informarse como cobertura parcial hasta superar una puerta específica 97/97.

## Estado pendiente de confirmar
Tras incorporar esta rama, CI debe volver a ejecutar las pruebas completas y cada adquisición. Solo una ejecución verde que publique un artefacto descargable confirmará la adquisición de esa fuente. Incluso con las tres fuentes resueltas, eso no acredita por sí solo 30/30 idiomas, 97/97 variantes, nueve tareas entrenadas, comprensión ni razonamiento.

## Próximos pasos
1. Verificar CI y artefactos de Wikidata, PD corpus y Midvash.
2. Reejecutar el constructor mixto y la auditoría de procedencia/splits/derechos.
3. Comprobar cobertura por tarea e idioma base; informar faltantes, sin interpolar ni inferir variantes.
4. Despachar entrenamiento solo si las puertas aceptan datos reales adecuados; conservar checkpoint privado y métricas reproducibles.
5. Añadir evaluación independiente train/dev/test y métricas específicas por objetivo antes de considerar cualquier capacidad validada.


---

## Evidencia de ejecuciones reales posteriores (2026-12-06, hora local)

La bitácora consolidada con runs, artefactos, hashes, contadores, ausencias y estado de entrenamiento se encuentra en `DATA30_EXTERNAL_ACQUISITIONS_PROGRESS_2026-12-06.md`. Esta ficha de correcciones no sustituye las métricas por fuente. El resumen confirmado es: 86.963 oraciones Tatoeba CC0 (20/30 idiomas base); 10.568 ejemplos Wikidata Lexemes CC0 de entrenamiento (30 idiomas); 870 relaciones estructuradas Wikidata CC0 (29/30 idiomas, consulta noruega con HTTP 502); y 60.000 ejemplos de traducción derivados de 2.000 alineaciones ONU muestreadas en 30 direcciones de seis idiomas. Las importaciones PD Text Corpus, Midvash y tags exactos seguían en curso al último control. El workflow conjunto seguía esperando los siete artefactos y todavía no había actualizado pesos ni producido checkpoint.


## Actualización de publicación y validación de motor — 2026-12-07 UTC

Se identificó que los workflows PD Text Corpus y Midvash habían escapado las expresiones `${{ ... }}` en `concurrency.group`, nombre de artefacto y `path`, por lo que `upload-artifact` buscaba una ruta con barra invertida literal. El importador PD Text Corpus había generado y verificado su manifiesto y splits, pero el job terminó sin artefacto y limpió los archivos del runner. Se corrigieron ambos YAML y se añadieron pruebas. La repetición PD run `47724838958` y Midvash `47724838988` estaban activas al último control. El preentrenamiento que usaba el run fallido `47724838882` no llegó a entrenar.

La arquitectura experimental v0.2 se añadió en `DATA30_ENGINE_V2_SEQUENCE_AWARE_TASK_HEADS_2026-12-06.md`; el run estricto `47724975791` pasó con 1.344 tests y cero fallos. v0.2 no está conectada aún al pretraining real ni al checkpoint v0.1. No afirmar 9 habilidades, comprensión, razonamiento, 30/30 idiomas o 97/97 tags por esta validación.

## Nuevas adquisiciones verificadas posteriores

La literatura clásica CC0/PD se descargó y publicó correctamente: run 47725952580, artefacto 16018479183, 92 obras y 35 tags exactos/27 idiomas base. El dataset continúa fuera del entrenamiento hasta crear splits por libro y evaluación; resumen completo en DATA30_EXTERNAL_ACQUISITIONS_PROGRESS_2026-12-06.md.

PD Text Corpus publicó correctamente run 47724838958, artefacto 16019531918, siete ediciones y recuentos de task examples. No se integra hasta auditar etiquetas y fuga de splits. Las otras importaciones pendientes quedan separadas.
