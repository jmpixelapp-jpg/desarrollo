# Avance verificable COMPRENSIÓN-30 — 2026-12-09

## Entrenamiento externo real ejecutado

Ejecución GitHub Actions: `48302227664`  
Workflow: `.github/workflows/comprension30-external-narrative-training.yml`  
Resultado: `success`  
Artefactos agregados consultados: `comprension30-neural-character-language-model-report` y `comprension30-external-narrative-training-report`.

### Datos y procedencia

- Tatoeba CC0-1.0, release `2026-12-08`: 86.954 documentos/sentencias admitidos, 20 idiomas; checksum del snapshot verificado por el workflow.
- Wikisource, release `2026-12-09-multilingual-wikisource-35-pages-30-languages-33-works`: 35 fragmentos de página, 33 obras, 30 idiomas base; 34 transcripciones CC BY-SA 4.0 y una CC BY-SA 3.0.
- Las obras subyacentes se sometieron al gate por obra; los datos crudos, manifiestos y checkpoints se mantuvieron en staging privado y se eliminaron al terminar la ejecución. No se publicó texto fuente.
- El informe del modelo de caracteres registra 88.847 documentos de entrenamiento, 6.521.964 caracteres, 16.000 muestras de entrenamiento y dos fuentes externas. La cifra incluye 457 documentos originales del proyecto y los datos externos admitidos.
- El paquete narrativo externo admitido contiene 2.465 ejemplos train de 33 obras. Sus etiquetas débiles se excluyeron de las cabezas semánticas de la RNN (`externalWeakLabelsSelectedForClassifier=0`) para evitar convertir heurísticas de superficie en verdad semántica. Esto es una salvaguarda, no una afirmación de que el texto externo no se utilizó: el texto externo sí alimentó el modelo autoregresivo de caracteres.

### Resultados experimentales, no comprensión certificada

Modelo autoregresivo propio, versión 0.3.0:
- 5.000 muestras de evaluación retenidas.
- Cross-entropy: 3,9508; perplexity: 51,98; next-character accuracy: 19,8%.
- Macro next-character accuracy: 18,78% por idioma y 20,46% por tag de variante.
- Evaluación registrada en 30 idiomas y 97 tags de variante.
- Generación técnica comprobada en los 30 idiomas base.
- El modelo se declara experimental y no elegible para producción. La predicción del siguiente carácter no demuestra comprensión narrativa.

RNN narrativa propia, ocho cabezas:
- 1.940 documentos DATA-77 originales del proyecto; 1.712 ejemplos consumidos en train, 1.496 en calibration y 10.368 en test.
- Las métricas de test disponibles miden concordancia con etiquetas débiles, no gold humano.
- Recall positivo macro de las ocho tareas: 46,44%; precisión positiva macro: 21,58%; F2 positivo macro: 29,57%.
- El recall positivo por tarea varía de 8,77% a 95,18%; varias cabezas tienen precisión cercana a prevalencia. No se considera resuelto el problema de recuperación positiva ni la discriminación semántica.
- La cobertura DATA-77 30/30 idiomas y 97/97 tags significa que existen ejemplos en las particiones; no certifica competencia nativa en cada variante.
- El paquete human-gold no fue proporcionado; `goldEvaluation=false` y `productionEligible=false`.

## Corrección actual de la puerta gold

La validación anterior podía declarar `goldEvaluation=true` cuando había positivos y negativos globales para las ocho tareas aunque faltaran variantes exactas. Se añadió `assessNarrativeHumanGoldLocaleCoverage` para exigir ambas clases en cada una de las ocho tareas y en cada una de las 97 parejas idioma/variante exactas. El entrenamiento publica el desglose y solo permite `goldEvaluation=true` cuando las 97 parejas cumplen.

Pruebas nuevas:
- cobertura completa de todas las parejas y tareas;
- detección de una clase positiva ausente en una sola variante;
- rechazo de parejas fuera del catálogo objetivo.

Commits de esta corrección: `4685222`, `a48a1da`, `93bcf39`.

## Bloqueos que siguen abiertos

1. Aumentar recuperación positiva sin destruir precisión; el resultado RNN anterior no es aceptable como comprensión.
2. Mejorar señal semántica de personajes, memoria, causalidad y coherencia; las etiquetas débiles actuales no bastan.
3. Ampliar datos narrativos autorizados y exactos por variante, no solo cobertura por idioma base.
4. Conseguir doble anotación humana ciega y adjudicación independiente para cada variante.
5. Evaluar historias completas con particiones por obra y métricas por tarea/variante.
6. Mantener fuera de uso los 29 archivos históricos en cuarentena.

## Regla de publicación

Ningún texto protegido, dato personal, manifiesto privado ni checkpoint privado se añade al repositorio público. Los resultados externos y sintéticos se mantienen diferenciados de los originales del proyecto y del gold humano. No se declara comprensión real ni aceptación de 30 idiomas/97 variantes hasta superar las pruebas y puertas humanas correspondientes.
