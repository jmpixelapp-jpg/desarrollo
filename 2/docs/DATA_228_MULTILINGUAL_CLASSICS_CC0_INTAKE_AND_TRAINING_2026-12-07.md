# DATA-228 — nueva fuente literaria CC0 multilingüe y entrenamiento aislado

**Fecha:** 2026-12-07  
**Área:** DATA-30, carpeta `2/`  
**Rama:** `work/data30-neural-engine-main-20261206`  
**PR:** https://github.com/jmpixelapp-jpg/desarrollo/pull/395

## Fuente externa identificada

Repositorio: https://github.com/tideswellgroup/multilingual-classics-markdown  
Revisión fijada: `9b46e42725b2a7409d057eed93498682a3801099`  
Licencia declarada del contenido: CC0 1.0 Universal.  
Inventario upstream: 144 obras, 66 locales, 53 idiomas declarados.

El inventario declara procedencia y URL por obra, BCP-47 exacto y estado de dominio público de cada libro. Se contrastan cuatro archivos fijados por commit: `LICENSE`, `README.md`, `CORPUS.md` y `manifest.json`. La selección solo considera los tags exactos del registro DATA-30, libros con declaración individual `Public domain in the United States`, y excluye entradas con `text_quality`, `sacred_text` o excepciones explícitas CC-BY. Cada libro descargado vuelve a contrastar su frontmatter contra el manifiesto y conserva URL original, autor, título, licencia, revisión, hash y partición.

La intersección inicial del manifiesto y los 97 tags objetivo produjo 95 candidatos elegibles antes de la verificación del contenido descargado y del mínimo de calidad. No significa que los 95 hayan sido aceptados ni que se cubran los 97 tags. La adquisición real emitirá el conteo final, los tags faltantes y rechazos concretos.

Referencias externas:
- https://github.com/tideswellgroup/multilingual-classics-markdown
- https://github.com/tideswellgroup/multilingual-classics-markdown/blob/9b46e42725b2a7409d057eed93498682a3801099/manifest.json
- https://github.com/tideswellgroup/multilingual-classics-markdown/blob/9b46e42725b2a7409d057eed93498682a3801099/CORPUS.md

## Implementación añadida

- `2/scripts/acquire-multilingual-classics-cc0.mjs`: adquisición con revisión fijada, comprobación de licencia de repositorio y estado de derechos por libro, tags exactos, frontmatter concordante, URLs HTTPS, límite de tamaño y longitud mínima, hash SHA-256 y staging privado.
- `2/tests/acquire-multilingual-classics-cc0.test.mjs`: pruebas de filtros por tag exacto, estado de calidad, excepción de licencia, rutas inseguras y pin de fuente.
- `.github/workflows/data30-acquire-multilingual-classics-cc0.yml`: workflow que ejecuta suite completa, adquiere los textos, deriva ejemplos débiles, entrena el motor sobre el split train y publica solo checkpoint y evidencia de procedencia sin texto original.
- Se reutiliza `createExamplesForDocument` del preparador multitarea existente. Esto crea etiquetas de idioma/variante basadas en metadatos y proxies débiles de morfología, sintaxis, cloze, contexto y continuación. No crea etiquetas expertas.
- Semántica y traducción se mantienen explícitamente bloqueadas: no se inventan anotaciones ni pares paralelos.

## Privacidad y separación

Los textos originales y splits JSONL quedan en `2/.private-training-corpus`, con permisos restrictivos, y el workflow los elimina al terminar incluso si falla. El artefacto publicado incluye checkpoint del modelo, manifiesto de procedencia sin texto y métricas/log de entrenamiento. El checkpoint es experimental y no debe distribuirse como modelo validado.

Los splits se asignan por documento dentro de cada locale antes de derivar ejemplos, para evitar que el mismo libro aparezca en train y evaluación. En locales con un solo libro, no existe evaluación retenida para ese locale; esta limitación queda visible en el manifiesto.

## Estado comprobado al documentar

- Los cambios de script, test y workflow están guardados en la rama del PR.
- La adquisición y el entrenamiento están automatizados en un workflow nuevo, pero **no se declara que ya hayan corrido**: las ejecuciones de Actions no estaban disponibles en la consulta de esta sesión.
- El entrenamiento previo de nueve objetivos sigue siendo un flujo independiente y pendiente de artefactos; esta nueva fuente entrena solo el subconjunto de objetivos débiles que puede derivarse legítimamente.
- El nuevo flujo no acredita cobertura completa de 30 idiomas o 97 variantes, comprensión, razonamiento, ni gold supervision.

## Próximos pasos

1. Ejecutar y revisar el workflow nuevo; corregir cualquier incompatibilidad de frontmatter, idioma o licencia que detecte la validación.
2. Examinar el manifiesto de salida y los tags faltantes; verificar por separado qué documentos sobrevivieron al mínimo de calidad.
3. Medir pérdidas por tarea, estabilidad y generación en validación/test por documento, no solo por fila.
4. Incorporar únicamente los ejemplos elegibles al constructor mixto cuando sus contratos de fuente/splits sean compatibles, sin relajar los requisitos de las otras fuentes.
5. Seguir desarrollando objetivos expertos para semántica y traducción con anotaciones o corpus paralelos verificables; mantenerlas bloqueadas hasta entonces.


## Registro de implementación y CI — actualización

- Implementación inicial de adquisición: `8fefe7f49a15797a34edeef05352fd1a6b0a67e6`.
- Tests de filtros de derechos y rutas: `f2e976df411ef6c84e135ef4e73cbce4716099e8`, ajustados en `097ed8c7a262c3321df1d31a2350ccb896d54990`.
- Verificación adicional de README/CORPUS CC0 y hashes de los cuatro artefactos de fuente: `231751ffd7fefc5c5cc44906af6f017cc61f581c`.
- Trazabilidad de objetivos derivados por documento: `d6778039b05812f6c3a12456b17d555c9cb7692c`.
- Comando npm añadido: `npm run acquire:multilingual-classics-cc0 --prefix 2`.
- Workflow: [47757371852](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47757371852), registrado en estado pending al iniciar esta actualización.
- Validación estricta general: [47757322607](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47757322607), syntax-check completado con éxito; la suite completa todavía estaba ejecutándose al consultar.

No se atribuye éxito de adquisición o entrenamiento hasta que el workflow nuevo termine y publique su artefacto. Los conteos de 95 candidatos proceden solo de cruzar el manifiesto público con los tags DATA-30 antes de descargar y validar cada archivo.


## Validación y corrección operativa posterior — 2026-12-07

### Suite del proyecto

La validación estricta [47757546560](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47757546560) terminó SUCCESS en el commit `31085d849fd647a9e3262a4723084c13b58f6b0f`: syntax-check de módulos completado, **1.339 tests PASS, 0 FAIL**. Incluye las nuevas pruebas de selección del corpus CC0.

### Fallo de publicación de corpus bíblico/Midvash y reparación

Se inspeccionó el log de Midvash [47755576279](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47755576279). La importación de 18 ediciones aprobadas, la verificación de derechos PD y el manifiesto terminaron correctamente; el job falló únicamente en `actions/upload-artifact` porque el workflow contenía una barra invertida literal antes de la expresión `${{ runner.temp }}`, convirtiendo la ruta en una cadena inválida.

Se corrigieron ambos workflows:
- `.github/workflows/data30-acquire-midvash-pd-bible.yml`: ahora usa `${{ runner.temp }}/data30/midvash-bible/*`.
- `.github/workflows/data30-acquire-pd-bible-corpus.yml`: ahora usa `${{ runner.temp }}/data30/bible/*`.

También se preservó el shebang como primera línea de los dos importadores. Commits de reparación: `6baff1dcbb11f32d0b52b9fab1059827c9a89e7b`, `dfbf39e7008d4014ce7d9eb70f283ecdeb1b65c9`, `660f730ef419af1623934c737cdee54179eaefc8` y `31085d849fd647a9e3262a4723084c13b58f6b0f`.

La ejecución bíblica anterior [47755634001](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47755634001) seguía activa en la fase de importación al momento de esta consulta; no se anticipa su resultado final. Los nuevos intentos con el workflow corregido quedaron en cola: Midvash [47757546653](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47757546653) y Biblia [47757541336](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47757541336). No se cuentan como éxito hasta publicación de artefactos.

### Estado de ejecución en paralelo

- Nueva adquisición y entrenamiento de obras literarias CC0: [47757371852](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47757371852), pendiente de runner al consultar.
- Wikidata exact BCP-47: [47755703246](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47755703246), continúa en ejecución.
- Biblia anterior: [47755634001](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47755634001), continúa en ejecución.
- Preentrenamiento mixto 9 objetivos: el intento anterior [47756338180](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47756338180) fue cancelado por reemplazo/cola de ejecuciones; el nuevo intento [47757546492](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47757546492) quedó pendiente y no se considera entrenamiento realizado.

**Siguiente acción:** dejar que finalicen las importaciones activas, descargar y auditar sus artefactos, comprobar los nuevos intentos de publicación, y solo entonces dejar que el constructor mixto ejecute sus puertas de derechos/cobertura antes de entrenar.
