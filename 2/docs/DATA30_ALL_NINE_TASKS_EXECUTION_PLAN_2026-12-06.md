# DATA-30 — Plan de activación de las nueve tareas
Fecha: 2026-12-06
Rama: `work/data30-neural-engine-main-20261206`

## Objetivo
Entrenar las nueve tareas declaradas por `TASKS` en el mismo motor de parámetros compartidos. El entrenamiento completo solo se habilita cuando cada tarea tenga ejemplos válidos, supervisión verificable, particiones sin fuga y procedencia/licencia comprobadas.

## Estado operativo observado
- Workflow DATA-30: run `47638027343`.
- Job: `146045642965`.
- Las 1.324 pruebas del proyecto finalizaron correctamente.
- El paso combinado de preparación y entrenamiento está `in_progress`.
- El paso aún no permite separar desde el estado de GitHub si el preparador terminó y los pesos ya se están actualizando; se requiere el log o la finalización del paso.
- El corpus propio actual produce siete objetivos proxy. No constituye gold ni demuestra competencia.
- Semántica y traducción siguen excluidas del conjunto actual.

## Matriz de tareas

| Tarea | Fuente/supervisión requerida | Estado |
|---|---|---|
| Reconocimiento de idioma | Etiqueta de idioma verificada, balance por fuente | Proxy disponible; requiere evaluación independiente |
| Morfología | Análisis morfológico anotado (lemas, rasgos, segmentos) | Solo reconstrucción de palabra en corpus proxy; insuficiente |
| Sintaxis | Árboles/dependencias y etiquetas sintácticas verificadas | Solo reordenamiento de tokens proxy; insuficiente |
| Semántica | Relaciones semánticas, sentidos, roles o pares de paráfrasis revisados | Bloqueada |
| Contexto | Ejemplos de contexto/discurso con objetivo verificable | Predicción de oración adyacente proxy; insuficiente |
| Comprensión | Pregunta-respuesta con evidencia textual y respuesta revisada | Cloze proxy; insuficiente |
| Generación | Continuaciones con procedencia y partición por documento | Continuación proxy disponible |
| Traducción | Pares paralelos alineados, revisión/calidad y licencia compatible | Bloqueada |
| Variante regional | Etiqueta exacta con evidencia de variante, fuente equilibrada | Etiqueta metadata proxy; requiere attestación |

## Fuentes públicas a evaluar (no asumir licencia global)
1. **Tatoeba** — https://tatoeba.org/en/downloads  
   La página oficial indica que el conjunto general se publica bajo CC BY 2.0 FR y que solo una parte está disponible bajo CC0 1.0. Para el pipeline CC0 deben descargarse exclusivamente los ficheros CC0 y sus enlaces de traducción; no mezclar el corpus general sin cumplir atribución/licencia. La cobertura de idiomas y pares es desigual y debe medirse antes de habilitar traducción.
2. **Open Multilingual Wordnet (OMW)** — https://omwn.org/  
   Agrega wordnets de múltiples idiomas y declara que sus componentes pueden usarse, modificarse y compartirse; aun así, registrar la licencia y atribución de cada wordnet original. Evaluar sus synsets/glosas/relaciones como candidatos de supervisión semántica, no convertir automáticamente cada enlace en gold sin validación.
3. **Universal Dependencies (UD)** — https://universaldependencies.org/  
   Proporciona treebanks con anotaciones morfológicas y sintácticas para numerosas lenguas. Revisar el README/licencia de cada treebank y la licencia del texto subyacente antes de incorporar cualquier archivo; la licencia no es uniforme por el mero hecho de pertenecer a UD.

## Puertas de calidad obligatorias
- No atribuir licencia CC0 a todo Tatoeba: filtrar por el fichero CC0 y conservar evidencia.
- Mantener por registro: URL, identificador de fuente/documento, hash SHA-256, licencia exacta, evidencia de derechos, idioma/tag, tarea, tipo de supervisión, procedencia de anotación y split.
- Separar train/validation/test por documento y, cuando proceda, por fuente/autor para evitar fuga.
- No derivar traducciones mediante traducción automática y etiquetarlas como gold.
- No usar etiquetas de wordnet como comprensión o razonamiento general sin revisión.
- No rebajar la puerta de lanzamiento de nueve tareas para forzar una ejecución.
- Medir cobertura real por idioma y variante; no duplicar etiquetas de idioma base para fingir cobertura regional.
- Reportar métricas por tarea e idioma, además de baselines y evaluación humana cuando corresponda.

## Secuencia de ejecución
1. Dejar terminar y auditar el run de siete proxies ya iniciado; no interrumpirlo.
2. Adquirir en un workspace privado los subconjuntos autorizados de Tatoeba CC0, OMW y UD, conservando manifiestos de origen/licencia.
3. Normalizar y alinear los ejemplos; construir tareas semánticas y de traducción solo donde haya supervisión comprobable.
4. Ejecutar auditoría de nueve tareas. El auditor actual exige cobertura de los 97 tags de origen y destino por tarea; si una fuente no alcanza esa cobertura, registrar el hueco y continuar adquisición, no inventar ejemplos.
5. Añadir validación/test independientes y pruebas de fuga antes de abrir la puerta de entrenamiento.
6. Lanzar un único entrenamiento multitarea de nueve objetivos sobre parámetros compartidos y verificar checkpoint, métricas por tarea y cobertura.
7. Mantener los artefactos privados; publicar únicamente métricas agregadas y trazabilidad no sensible.

## Definición de éxito
El motor solo se declarará en entrenamiento conjunto de las nueve habilidades cuando el manifiesto de entrenamiento contenga ejemplos válidos para las nueve, la auditoría de procedencia/supervisión/cobertura pase y el proceso de entrenamiento registre actualizaciones de pesos para cada tarea. Un checkpoint o una pérdida descendente no demuestra por sí solo comprensión, semántica o traducción competentes.


## Ampliación de fuentes verificadas — 2026-12-06

Se revisaron fuentes primarias adicionales para convertir las dos tareas bloqueadas en conjuntos supervisados reales. Esta revisión identifica candidatos; **no significa que los archivos se hayan descargado, auditado o incorporado todavía**.

### Traducción: corpus paralelos candidatos
- **United Nations Parallel Corpus v1.0**: documentos oficiales en árabe, chino, inglés, francés, ruso y español, con traducciones manuales y alineaciones a nivel de oración. La ONU declara que los documentos incluidos son de dominio público y requiere reconocer a Naciones Unidas como fuente. Descargar únicamente desde su página oficial, conservar IDs/alineaciones y validar integridad de los fragmentos: https://www.un.org/dgacm/content/uncorpus y https://www.un.org/dgacm/content/uncorpus/Download
- **JRC-Acquis**: corpus paralelo alineado en 22 idiomas de la UE, con traducciones manuales. Antes de usarlo, comprobar y registrar los términos de distribución y las restricciones aplicables a la versión concreta: https://joint-research-centre.ec.europa.eu/language-technology-resources_en
- **DGT-Acquis / DCEP**: candidatos adicionales de alineación multilingüe; confirmar licencia, derechos del texto original y calidad de alineación antes de admisión. La descripción institucional informa cobertura de 23 idiomas para DGT-Acquis y 24 para DCEP: https://joint-research-centre.ec.europa.eu/language-technology-resources_en

### Semántica: corpus y recursos candidatos
- **Global WordNet Association — WordNet Annotated Corpora**: catálogo de corpus con anotaciones de sentidos y alineación a WordNet. La tabla especifica licencias distintas por recurso; por ejemplo, MultiSemCor+ figura como CC-BY 3.0 con formulario requerido, mientras que otros recursos son solo consultables o tienen restricciones no comerciales. Seleccionar solo los subconjuntos cuya licencia y acceso permitan el uso previsto: https://globalwordnet.github.io/resources/wordnet-annotated-corpora
- **Open Multilingual Wordnet** sigue siendo candidato para synsets, glosas y relaciones; verificar licencia y atribución de cada wordnet constituyente por separado. No tratar relaciones léxicas como anotaciones completas de comprensión.

### Morfología y sintaxis
- **Universal Dependencies 2.19** ofrece más de 200 treebanks en más de 150 lenguas, con anotaciones morfológicas y dependencias sintácticas. Cada treebank tiene sus propios términos; la licencia debe revisarse por treebank, junto con los derechos del texto fuente. La cobertura y calidad son desiguales: https://universaldependencies.org/ y https://universaldependencies.org/contributing/licensing.html

### Restricción de cobertura
Estas fuentes no garantizan las 30 lenguas ni las 97 variantes del proyecto. El UN Corpus solo cubre seis idiomas oficiales; JRC cubre 22 idiomas de la UE; UD y WordNet tienen cobertura desigual y licencias heterogéneas. La ingestión debe medir cobertura real y mantener las celdas faltantes como faltantes, sin traducir automáticamente ni duplicar etiquetas para simular cobertura.

## Estado de ejecución actualizado
- Run `47638027343` continúa activo al último sondeo.
- Pruebas: 1.324/1.324 completadas con éxito.
- Preparación + entrenamiento de siete objetivos proxy: paso combinado aún en ejecución; los logs no están disponibles en la consulta actual y no hay artefactos publicados.
- No iniciar una ejecución paralela mientras este job esté activo.
- No se ha lanzado todavía un entrenamiento completo de nueve objetivos. La puerta sigue cerrada hasta descargar, validar y manifestar datos semánticos y paralelos que cumplan cobertura y licencia.

## Acciones concretas siguientes
1. Esperar el cierre del run activo y verificar manifiesto, métricas, actualizaciones de pesos y checkpoint.
2. Implementar ingestores reproducibles para UN Corpus (alineaciones seis idiomas), UD por treebank y los recursos semánticos individuales que superen revisión de licencia.
3. Añadir JRC/DGT/DCEP solo después de verificar condiciones legales de uso y distribución.
4. Medir brechas de idioma/variante frente a los 97 tags, construir una matriz de cobertura y priorizar fuentes adicionales para las brechas.
5. Hacer pasar el auditor estricto de nueve tareas y lanzar entonces un único entrenamiento multitarea de nueve objetivos, compartiendo parámetros y alternando minibatches de las nueve tareas.


## Verificación primaria de fuentes — 2026-12-06

### UN Parallel Corpus v1.0 — confirmado como candidato para traducción
La página oficial confirma que contiene documentos oficiales de dominio público, redactados y traducidos manualmente entre 1990 y 2014, con alineación a nivel de oración y seis idiomas oficiales (árabe, chino, inglés, francés, ruso y español). Exige reconocer a Naciones Unidas como fuente. La página de descarga ofrece bitextos por pares, enlaces de alineación con puntuación de calidad y un subcorpus 6-way; también publica conjuntos de desarrollo y prueba separados. Fuentes:
- Descripción, derechos y cobertura: https://www.un.org/dgacm/en/content/uncorpus
- Archivos y alineaciones: https://www.un.org/dgacm/content/uncorpus/Download

**Admisión propuesta:** comenzar por bitextos oficiales y el 6-way; preservar IDs de documento y frase, dirección lingüística, score/tipo de alineación, versión, hash, atribución y split oficial. No mezclar train con dev/test oficial. Esto solo cubre seis idiomas oficiales, no las 30 lenguas ni las 97 variantes DATA-30.

### Global WordNet — confirmado como catálogo de candidatos semánticos, no corpus uniforme
El catálogo oficial lista recursos con distintos idiomas, tamaños, acceso y licencias. Por ejemplo, MultiSemCor+ aparece como CC-BY 3.0 con formulario requerido; SemCor se indica como OPEN; otros recursos son solo consultables o tienen restricciones NC/ND. Fuente: https://globalwordnet.github.io/resources/wordnet-annotated-corpora

**Admisión propuesta:** evaluar recurso por recurso; registrar licencia y condición de acceso exactas, idioma, versión, etiquetas de sentido, IDs de synset y alineación. Excluir cualquier recurso no autorizado para el uso y distribución previstos. No tratar una licencia de un recurso como licencia del catálogo entero.

### Universal Dependencies — licencia mixta confirmada
La guía oficial indica que las condiciones varían por treebank; debe inspeccionarse el `LICENSE.txt` y el campo `License:` del `README.md` de cada repositorio, además de comprobar los derechos del texto subyacente. Algunos treebanks usan licencias NC o ND que no son admisibles para ciertos usos. Fuente: https://universaldependencies.org/contributing/licensing.html

**Admisión propuesta:** descargar únicamente treebanks que superen revisión de licencia/derechos; conservar versión y metadatos originales; validar esquema UD y separar por documento/fuente antes de generar tareas morfológicas y sintácticas.

### Estado de adquisición
Esta revisión verificó documentación y metadatos de las fuentes primarias; **no descargó archivos, no creó corpus de entrenamiento y no modificó pesos**. La adquisición debe ejecutarse en workspace privado y registrar hashes/manifiestos antes de que el auditor admita los ejemplos.

## Puerta para el entrenamiento completo
El siguiente run de nueve tareas se autorizará solo tras:
1. ingestión y manifiestos verificables para fuentes autorizadas;
2. supervisión semántica y pares paralelos reales, no generados por el propio motor;
3. cobertura medida por idioma/variante y reporte explícito de huecos;
4. split sin fuga y conjuntos de evaluación independientes;
5. auditoría de las nueve tareas superada;
6. configuración de un único proceso de parámetros compartidos que intercale minibatches de las nueve tareas.
