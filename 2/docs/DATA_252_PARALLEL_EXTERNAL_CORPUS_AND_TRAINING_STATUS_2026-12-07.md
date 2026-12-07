# DATA-252 — tablero de adquisición y entrenamiento paralelo DATA-30

Fecha: 2026-12-07
Rama: `experiment/data30-char-ngram-language-head-20261207`

## Regla de separación de datos

Los informes separan explícitamente:
1. Corpus externos reales con fuente y licencia verificadas.
2. Corpus originales internos creados por el proyecto, identificados como tales.
3. Ejemplos derivados de supervisión automática, que no se cuentan como frases originales de corpus.
4. Evaluaciones reservadas, que no se mezclan con entrenamiento.

## Adquisición externa real

### Tatoeba — export oficial CC0 de frases originales

Ejecución #47790934363:
- 562.315 filas examinadas.
- 86.963 frases originales elegibles tras el filtro CC0.
- 2.959 frases admitidas en el piloto (máximo 500 por idioma base).
- 20 idiomas base representados.
- 9.608 ejemplos derivados para cinco objetivos; no son 9.608 frases originales.
- Checkpoint creado tras cuatro épocas.
- Evaluación reservada de reconocimiento: dev accuracy 8,97 % / macro-F1 0,8235 %; test accuracy 10,81 % / macro-F1 0,9756 %.
- Resultado insuficiente; DATA-251 ensaya una representación de n-gramas Unicode.

### Literatura multilingüe de dominio público/CC0

El workflow mantiene una tarea separada que obtiene un repositorio CC0 fijado y textos de dominio público verificados por obra. La adquisición y el piloto de siete objetivos seguían ejecutándose al registrar este tablero. No se atribuye cobertura ni checkpoint hasta que el job finalice y publique el manifiesto.

### ELTeC rumano + ocho idiomas MOT + tamil Mozhi CC0

El workflow separado ejecuta:
- adquisición ELTeC-Romanian;
- extracción MOT v1.11 de ocho idiomas, con procedencia y licencias auditadas;
- adquisición Mozhi Tamil CC0;
- piloto de generación en los datos adquiridos.

La primera ejecución de este frente no llegó al entrenamiento por un error de sintaxis en el archivo de pruebas del motor. El error de fixture quedó corregido en DATA-251; la siguiente ejecución debe validar el job completo antes de atribuir resultados.

## Corpus original interno (no externo)

El resumen de adquisición del mismo workflow registra:
- 1.940 documentos originales completos;
- 30/30 idiomas base representados;
- 97/97 tags de variante representados;
- 0 documentos parciales;
- 539.444 puntos de código procesados.

Estos documentos fueron creados por el proyecto y no se cuentan como descargas externas ni como evidencia de uso de una licencia externa. La cobertura de tags documentales no equivale a validación lingüística nativa. En el resumen de calidad, zh/ja/th conservan tasas elevadas de grafemas no resueltos y requieren trabajo específico de segmentación/revisión.

## Ejecuciones y correcciones

- #47790934363: Tatoeba finalizado con éxito; dos tareas de adquisición/entrenamiento adicionales seguían activas.
- #47792432200: suite Folder 2 falló por un separador de prueba mal escapado; 1.362/1.363 pruebas pasaron. El job de generación MOT/rumano/tamil terminó como `NOT_COMPLETED`, no se considera entrenamiento.
- DATA-251 corrige el separador y añade n-gramas de grafemas Unicode para las cabezas de clasificación.
- La siguiente ejecución de DATA-251 queda pendiente de CI y de las métricas reservadas del nuevo clasificador.

## Próximos pasos simultáneos

1. Completar y auditar manifiestos de los tres frentes externos.
2. Repetir Tatoeba con el clasificador Unicode de DATA-251 y comparar macro-F1, matriz de confusión y exactitud por clase en dev/test.
3. Obtener métricas reales de ELTeC/MOT/Tamil y del lote de libros; no inferir resultados desde la existencia de un workflow.
4. Corregir segmentación CJK y medir unresolved graphemes por idioma y variante, conservando spans y offsets.
5. Continuar con objetivos de morfología, sintaxis, contexto, comprensión, generación y variantes solo cuando existan etiquetas/evaluaciones adecuadas para cada objetivo.
6. No declarar 30/30 ni 97/97 de corpus externos a partir de corpus originales internos o de una cobertura de etiquetas de catálogo.

## Estado

Adquisición y entrenamiento están configurados en frentes paralelos. Tatoeba cuenta con una primera ejecución real y checkpoint experimental, pero la calidad de reconocimiento es insuficiente. Los demás frentes permanecen pendientes de sus resultados finales. El motor no acredita todavía comprensión o razonamiento multilingüe.

## Ajuste de equilibrio para el objetivo de reconocimiento

La distribución por idioma de Tatoeba mostró clases extremadamente escasas (ar 2, ja 2, zh 1, cs 4, no 5) junto a clases con 500 frases. DATA-251 ahora mantiene la adquisición completa para los objetivos secuenciales, pero limita el entrenamiento de reconocimiento a clases con un mínimo de 100 frases y máximo de 200 por clase. Con la distribución anterior, las clases elegibles son bn, en, fr, ru, sv y uk. Esta política queda registrada en `languageRecognitionSampling` del manifiesto y no reduce la cobertura del corpus original ni inventa ejemplos.

## Integración verificada tras DATA-251

Ejecución Área 2–3 #47793693410 completada con éxito:
- Folder 3 suite: 2.874 aprobadas, 0 fallidas.
- Contratos reales Área 2→3: 19 aprobados, 0 fallidos.

Esta validación confirma la compatibilidad de los productores/consumidores en esa revisión de rama; no mide la calidad de comprensión ni sustituye las evaluaciones lingüísticas reservadas. La ejecución de adquisición/entrenamiento posterior al muestreo equilibrado seguía pendiente al actualizar este registro.

## Avance de adquisiciones externas en ejecución (comprobación de pasos CI)

En el run #47790934363, las etapas de adquisición finalizaron correctamente antes de que los entrenamientos entraran en curso:
- ELTeC-Romanian: descarga y adquisición de documentos de dominio público completada.
- MOT v1.11: adquisición de los ocho idiomas completada.
- Mozhi / IndicCorpV2: adquisición de filas CC0 de tamil completada.
- La combinación de ejemplos de continuación rumano + MOT + tamil terminó correctamente; el entrenamiento de generación seguía en curso.
- Literatura multilingüe: el repositorio CC0 fijado y los textos de dominio público verificados por obra se adquirieron correctamente; el piloto exact-tag de siete objetivos seguía entrenando.

Los contadores, hashes de manifiestos y métricas finales se publicarán únicamente cuando terminen las etapas de resumen/subida. La existencia de una etapa de adquisición completada no se convierte todavía en una cifra de documentos o idiomas hasta leer esos manifiestos.

## Nuevo frente de traducción supervisada con corpus paralelo

Se añadió DATA-253: [entrenamiento y evaluación UN Parallel Corpus](DATA_253_UN_PARALLEL_TRANSLATION_TRAINING_AND_HELDOUT_EVALUATION_2026-12-07.md). El importador prepara 30 direcciones de traducción de los seis idiomas oficiales, separa por ID de oración alineada antes de generar pares y el workflow entrena solo la tarea `translation` con dev/test internos reservados. El run #47794917015 fue disparado y la adquisición seguía en curso al momento del registro; métricas y checkpoint quedan pendientes hasta terminar CI. No se cuenta este flujo como cobertura 30/97 ni como evidencia de comprensión general.

## Supervisión fuente-anotada para morfología y sintaxis

Se amplió el workflow UD 2.19 para que, tras la auditoría de licencias y splits, entrene los objetivos `morphology` y `syntax` con anotaciones CoNLL-U reales en un checkpoint subset y mida dev/test. El piloto limita el muestreo a 500 train, 100 dev y 100 test por tarea para acelerar CPU. La documentación detallada está en DATA-255. Run [47795585983](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47795585983): tests generales ejecutándose tras completar syntax-check e instalación; la adquisición todavía no se atribuye como completada.

## Resultado completado del UN Parallel Corpus

Run [47794917015](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47794917015) SUCCESS:
- 11.365.709 filas alineadas examinadas del corpus oficial.
- 120 filas muestreadas; 107/5/8 filas train/dev/test, agrupadas por ID alineado.
- 3.210 pares de entrenamiento, 150 dev y 240 test en 30 direcciones entre seis idiomas.
- Una época real de entrenamiento de `translation`; loss 2,620476.
- Dev token accuracy 52,973 %, test 57,322 %, exact match 0 % en ambos splits.
- El checkpoint y el manifiesto se publicaron en artefacto; el texto de origen no se publicó.

El resultado confirma entrenamiento real de un objetivo con pares paralelos; la coincidencia exacta de frases igual a cero impide afirmar traducción fiable. Ver DATA-253.

## Encoder sensible al orden

DATA-256 añade pooling posicional normalizado al encoder compartido y actualiza el motor experimental a 0.6.0. Es una mejora de representación, no un Transformer: el encoder sigue comprimiendo la entrada en un vector y no tiene self-attention. Las nuevas métricas y reentrenamientos con esta versión quedan pendientes de CI.

## Estado UD 2.19

Run [47795585983](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47795585983) completó syntax-check e instalación y terminó la suite general de DATA-30 antes de iniciar descarga e inventario de UD 2.19. La adquisición, auditoría y entrenamiento morfología/sintaxis siguen pendientes; no se atribuyen resultados hasta que se publique el artefacto.

## Resultado de auditoría UD 2.19 — sin entrenamiento por falta de cobertura elegible

Run [47795585983](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47795585983) terminó SUCCESS como inventario/auditoría:
- 402 treebanks inspeccionados: 398 excluidos por derechos/licencia, 3 en revisión, 1 marcado PD/CC0.
- El único PD/CC0, Old Turkish, no coincide con ningún idioma base del catálogo DATA-30 y no contiene splits importables.
- 0 ejemplos de morfología/sintaxis en train/dev/test; `TRAINING-RESULT.json` registra `NOT_COMPLETED`, sin checkpoint ni métricas.

No se relajan derechos ni se asigna Old Turkish a turco moderno. DATA-255 registra el detalle. La búsqueda de anotaciones fuente compatibles para los 30 idiomas sigue abierta.

## Métricas de traducción por dirección

El motor incorpora un informe `perLanguageDirection` con ejemplos, loss, token accuracy y exact match para cada par fuente→destino. Esto permite aislar las 30 direcciones de la muestra UN en lugar de ocultarlas en un promedio. Pruebas y CI de esta ampliación pendientes; ver DATA-257.
