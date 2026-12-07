# DATA-30 — motor neuronal experimental v0.2: secuencia y cabezales específicos

Fecha: 2026-12-06  
Código: `scripts/data30-multitask-neural-engine-v2.mjs`  
Versión: `0.2.0-experimental`

## Motivo del cambio

La versión v0.1.2 usa un promedio de embeddings de entrada y una sola pérdida autoregresiva de tokens para todos los objetivos. Ese diseño pierde el orden de los tokens en el resumen del encoder y no separa el objetivo de clasificación lingüística del de generación. Se conserva v0.1 como baseline; v0.2 se introduce en un módulo independiente para evitar romper las ejecuciones actuales.

## Cambios implementados

- Encoder recurrente tanh con pesos de entrada y recurrentes compartidos. Procesa los tokens en orden y mantiene un estado oculto por paso.
- Embeddings compartidos y embedding de tarea, actualizados por retropropagación a través del tiempo (BPTT).
- Dos cabezales de clasificación softmax propios: `language-recognition` (97 tags del catálogo) y `regional-variant` (solo tags regionales exactos, nunca tags base).
- Siete decodificadores autoregresivos independientes: morfología, sintaxis, semántica, contexto, comprensión, generación y traducción.
- Pérdida de entropía cruzada de clasificación para reconocimiento y variantes; pérdida de siguiente token autoregresiva para los siete objetivos secuenciales. Las métricas indican qué tipo de medida es cada una.
- Plan round-robin para equilibrar actualizaciones de tareas activas, clipping global del gradiente, semillas deterministas y checkpoint privado.
- Tokenización Unicode NFC y `Intl.Segmenter` con fallback Unicode.
- Interfaz CLI separada `npm run train:multitask-neural:v2 -- <JSONL privado>`; no reemplaza ni activa automáticamente v0.1.

## Pruebas

Las pruebas dedicadas están en `scripts/tests/data30-multitask-neural-engine-v2.test.mjs` y se incorporan a `npm test`. Usan fixtures de unidad sintéticos explícitamente marcados `trainingDataIsSynthetic=true`; prueban dimensiones/heads, clasificación, secuenciación, actualización de pesos compartidos, BPTT, métricas finitas, tags regionales y validación. No descargan corpus y no son evidencia de aprendizaje lingüístico.

## Límites que permanecen

- El encoder recurrente pequeño no es Transformer; contexto y memoria son limitados.
- Los siete decodificadores siguen usando predicción autoregresiva next-token como loss común de esa familia. Sus salidas no garantizan etiquetas/competencias correctas.
- El clasificador aprende de tags de metadatos; puede explotar atajos de fuente/registro.
- No hay todavía cabezales estructurales especializados de dependencias, análisis morfológico, relaciones semánticas, QA con evidencia o evaluación regional nativa.
- No hay validador independiente integrado, búsqueda/planificación de razonamiento ni memoria externa aprendida.
- No usar la pérdida de entrenamiento o la accuracy teacher-forced como prueba de comprensión, razonamiento, fluidez o naturalidad.
- No ejecutar v0.2 con corpus reales hasta validar sus esquemas/supervisión por tarea, procedencia, splits, balance y una evaluación independiente.

## Próximos pasos

1. Pasar CI y revisar regresiones de Área 2→3.
2. Añadir evaluación holdout que calcule accuracy de tag, exact match/ BLEU/chrF de traducción y métricas/criterios apropiados por tarea; documentar limitaciones.
3. Diseñar objetivos diferenciados de morfología, dependencias sintácticas, relaciones semánticas y comprensión fundamentada en evidencia.
4. Mejorar el encoder secuencial (GRU/LSTM/Transformer pequeño con atención) y estudiar memoria/contexto extendido.
5. Integrar con los artefactos PD/CC0 solo después del gate de derechos y calidad; no sustituir el pipeline v0.1 activo ni afirmar nueve habilidades completas.


## Primer pase CI y correcciones de integración de pruebas

El run inicial [47724647770](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47724647770) detectó dos problemas de pruebas: la función pura `validateExamplesV2` no estaba exportada para la suite, y la prueba del contrato de subida resolvía la raíz del repositorio desde `2/` en vez de desde la raíz Git. Se exportó la función y se corrigió la ruta del fixture en `data30-source-artifact-workflow.test.mjs`. La suite anterior registró 1.337 aprobadas y 2 fallidas; ambas eran fallos de carga/ubicación de tests. Se requiere un nuevo run verde para aceptar la v0.2.


## Revalidación CI — motor v0.2

El commit `72d529f78a275702ef48e26165457ddb9ec8db93` pasó [DATA-30 strict validation run 47724975791](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47724975791): sintaxis aprobada y suite estándar **1.344 pruebas aprobadas, 0 fallidas**. Esto valida ejecución de la suite y el ciclo de entrenamiento sobre fixtures unitarios; los fixtures se marcan explícitamente `trainingDataIsSynthetic=true` y no se integran en ningún corpus. No demuestra aprendizaje multilingüe, razonamiento ni comprensión. La integración Área 2→3 del mismo commit seguía en ejecución al último control; el workflow transversal estaba en cola/ejecución.


## Actual coverage metadata correction

A later regression review found v0.2 initially reported the catalog's 30 languages and 97 tags as if they were represented in the examples. Checkpoint metadata now separates `catalogBaseLanguageCount/catalogExactTagCount` from `baseLanguageCount/targetTagCount` actually observed across input/target rows, and records `coverageByTask` with source/target exact tags and base languages. CLI controls now expose max vocabulary, source-token and target-token limits. A passing test verifies that a small fixture reports only the two observed bases and three observed exact tags, never the full catalog.


## Condicionamiento explícito por idioma de salida

Se añaden embeddings compartidos de idioma destino para los siete decodificadores secuenciales. La etiqueta de destino se incorpora a cada paso del decodificador y recibe gradiente de entrenamiento. En inferencia, la generación y traducción exigen un tag objetivo presente en el checkpoint (por defecto se usa el mismo tag de origen cuando no se especifica). Los clasificadores de idioma y variante no reciben el embedding de idioma destino, para impedir que la etiqueta objetivo se convierta en un atajo que sustituya el análisis del texto.
