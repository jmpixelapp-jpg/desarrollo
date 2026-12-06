# DATA-30 — Registro operativo de entrenamiento y adquisición
Fecha de revisión: 2026-12-06
Rama: `work/data30-neural-engine-main-20261206`

## Objetivo invariable
Entrenar **un único motor neuronal DATA-30 con parámetros compartidos** y nueve objetivos intercalados en el mismo proceso:
1. reconocimiento de idioma;
2. morfología;
3. sintaxis;
4. semántica;
5. contexto/discurso;
6. comprensión fundamentada;
7. generación;
8. traducción;
9. variante regional.

El catálogo objetivo sigue siendo de 30 idiomas y 97 tags. La cobertura debe medirse por tarea y tag; no se presume por el mero hecho de incluir un idioma base.

## Estado de las ejecuciones observado
- Run `47638027343`: `in_progress`; job `146045642965`. Instalación y 1.324 pruebas completadas con éxito. El paso combinado de preparación de proxies y entrenamiento sigue activo. Verificación del checkpoint, publicación del artefacto y limpieza todavía pendientes.
- Los logs del job devolvieron HTTP 404 / `BlobNotFound`; el listado de artefactos estaba vacío en el último sondeo. Por tanto, todavía no hay evidencia verificable de checkpoint ni de actualización efectiva de pesos.
- Run `47638939755`: `pending`, en cola por concurrencia. Es el workflow estricto de nueve tareas.
- El workflow estricto requiere `2/.private-training-corpus/neural-engine/nine-task/train.jsonl`. La comprobación previa de GitHub Contents devolvió 404 para esa ruta: el archivo no está presente en el checkout versionado. El workflow se detendrá en la puerta de datos si no se incorpora al runner por un mecanismo privado válido.
- No iniciar una ejecución duplicada mientras la anterior siga activa. No interpretar un estado `pending` como entrenamiento iniciado.

## Lo que ya existe y sus límites
- Motor experimental JavaScript/CPU `0.1.2-experimental`, con embeddings y encoder compartidos; no contiene pesos preentrenados.
- El corpus propio asistido por IA (1.940 documentos / 97 tags) permite generar siete señales proxy: reconocimiento y variante por metadatos, continuación, reconstrucción de palabra enmascarada, recuperación de orden, cloze y predicción de oración adyacente.
- Esas señales no equivalen a anotación experta ni demuestran morfología, sintaxis, comprensión o razonamiento robustos.
- Semántica y traducción siguen bloqueadas en el corpus proxy. No fabricar etiquetas para activarlas.
- El auditor estricto exige nueve objetivos, supervisión específica marcada como verificada, derechos de dominio público/CC0, procedencia, hash y cobertura exacta 97/97 de tags de origen y destino por tarea. El resultado del auditor solo significa preflight listo; no significa que el motor haya aprendido.

## Fuentes primarias verificadas para adquisición
### Traducción
**UN Parallel Corpus v1.0**
- URL de información: https://www.un.org/dgacm/en/content/uncorpus
- Descarga oficial: https://www.un.org/dgacm/en/content/uncorpus/Download
- Contenido: documentos oficiales ONU de dominio público, traducidos manualmente y alineados por oración; seis idiomas oficiales (árabe, chino, inglés, francés, ruso y español), con archivos de alineación y conjuntos de desarrollo/prueba.
- Condición: reconocer/citar a Naciones Unidas como fuente y conservar el aviso de exención. No cubre los 30 idiomas/97 variantes; se utiliza solo para los pares/idiomas disponibles.
- Referencias verificadas: UN Corpus overview y download page.

### Morfología y sintaxis
**Universal Dependencies 2.19**
- Página oficial de descarga: https://universaldependencies.org/download.html
- Marco y anotaciones: https://universaldependencies.org/
- Política de licencias: https://universaldependencies.org/contributing/licensing.html
- Release indicado por el sitio: 402 treebanks y 226 idiomas (15-11-2026).
- Condición crítica: UD tiene licencia mixta. Inspeccionar el `README` y `LICENSE.txt` de cada treebank y comprobar también los derechos del corpus textual original. No asumir una licencia común para todo UD; excluir recursos NC, ND o de licencia no compatible con el uso previsto.
- Mantener separados train/dev/test oficiales de cada treebank; no mezclar particiones.

### Semántica
- Integrar recursos léxicos/semánticos solo después de verificar licencia por recurso, procedencia y estructura de relaciones/synsets.
- Cada ejemplo debe incluir una relación semántica definida y su evidencia de anotación; no derivar etiquetas gold desde texto no anotado.
- No se declara aún una fuente semántica lista para entrenamiento en los 97 tags.

### Contexto y comprensión
- Priorizar datos con contexto documental/discursivo y preguntas/respuestas con evidencia localizable en el documento.
- Registrar identificador de documento, fragmentos de evidencia y límites de respuesta. Una pregunta sin evidencia o una etiqueta autodeclarada no pasa el auditor.
- No se declara aún cobertura 97/97 lista para entrenamiento.

## Pipeline obligatorio antes de reintentar nueve tareas
1. Descargar únicamente fuentes oficiales y recursos individuales con derechos compatibles.
2. Guardar manifiesto por dataset/treebank: URL HTTPS, versión, fecha de descarga, licencia exacta, texto de evidencia, atribución, idioma/tag, fuente original y SHA-256.
3. Preservar IDs originales, alineaciones, anotaciones y particiones oficiales.
4. Separar por documento/fuente antes de crear ejemplos; impedir fugas entre train, validation y test.
5. Normalizar a un esquema común sin borrar las anotaciones específicas por tarea.
6. Revisar manualmente una muestra representativa por tarea/idioma; registrar quién revisó, cuándo, criterio y decisión. No aceptar `reviewStatus=verified` sin revisión real.
7. Medir cobertura por los 97 tags para cada tarea. Informar las brechas explícitamente; nunca rellenarlas con etiquetas inferidas o proxies.
8. Ejecutar auditoría de derechos, integridad, duplicados, alineación, fuga y calidad.
9. Ejecutar preflight del motor y tests de gradientes/actualización por objetivo.
10. Solo entonces ejecutar un único plan intercalado de las nueve tareas sobre parámetros compartidos; guardar checkpoint privado y métricas agregadas.
11. Evaluar en validation/test no vistos por documento y fuente: métricas específicas de cada tarea, cada idioma/tag, calibración y errores. No usar test para entrenar.
12. No declarar una capacidad aprendida sin superar umbrales previamente definidos y publicados.

## Criterio de entrenamiento completo
Se considera que el entrenamiento conjunto de nueve tareas comenzó solo cuando un run pasa las puertas de datos y registra actualizaciones de parámetros para las nueve tareas en el mismo motor. Se considera exitoso solo si existe checkpoint verificable, informe de pérdidas/métricas por tarea y evaluación independiente. Un checkpoint o pérdida decreciente por sí solos no prueban comprensión ni competencia lingüística.

## Próximas acciones
- Dejar finalizar el run `47638027343` y verificar sus pasos finales/artefactos.
- Resolver la ingestión privada del dataset de nueve tareas; hoy no existe en la ruta que exige el workflow.
- Implementar ingesta trazable del UN Parallel Corpus y treebanks UD individuales con licencias admitidas.
- Incorporar fuentes semánticas y de comprensión con anotación verificable.
- Ampliar el esquema de evaluación para validation/test y métricas especializadas.
- Lanzar el workflow de nueve tareas únicamente cuando todos los controles pasen.

## Enlaces de ejecución
- Siete objetivos proxy (activo al revisar): https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47638027343
- Nueve objetivos con puerta estricta (en cola al revisar): https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47638939755
