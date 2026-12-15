# DATA-30 — evidencia de entrenamiento autoregresivo DATA-77 (2026-12-15)

## Alcance

Este informe registra la ejecución GitHub Actions `49525358675` del workflow **DATA-30 autoregressive neural LM smoke training**, job `152475379304`. Resultado del workflow: `completed / success`.

La ejecución entrena y evalúa un modelo experimental con DATA-77 y el suplemento externo IndicCorpV2 autorizado como fuente auxiliar train-only. No incluye la adquisición Wikisource, que pertenece a otra ejecución independiente todavía activa en el momento de esta auditoría.

## Evidencia reproducible de la ejecución

- Modelo: `0.3.0`.
- Estado reportado: `trained-and-evaluated-experimental-autoregressive-model`.
- Documentos de entrenamiento declarados: **15.129**.
- Documentos de calibración: **191**.
- Candidatos entrenados y comparados mediante calibración:
  - `expanded-external-feed-v0.5`: macro cross-entropy **3,4983361**, macro next-character accuracy **18,7905 %**.
  - `expanded-sample-budget-v0.3`: macro cross-entropy **3,7046242**, macro next-character accuracy **17,1843 %**.
- Candidato seleccionado: `expanded-external-feed-v0.5`.
- Evaluación held-out: **5.000 muestras**, cross-entropy **3,4687211**, perplexity **32,0956686**, next-character accuracy **19,82 %**, bits per byte **3,00848065**, 40 objetivos desconocidos.
- Evaluación por locale: **30 idiomas base y 97 pares idioma-variante**.
- Generación técnica: los 30 idiomas base produjeron una salida no vacía en las comprobaciones automatizadas.

La ejecución también informó métricas agregadas de cobertura de caracteres: por idioma, cross-entropy **3,2987980**, perplexity **93,9205436**, next-character accuracy **20,7292 %**; por variante, cross-entropy **3,4359959**, perplexity **151,7036363**, next-character accuracy **20,6508 %**. Son promedios de la tarea de predicción de siguiente carácter, no puntuaciones de comprensión lingüística.

## Interpretación y límites

1. La ejecución demuestra que el pipeline puede entrenar dos candidatos, seleccionar hiperparámetros con calibración, evaluar un conjunto held-out y ejecutar comprobaciones de generación en 30 idiomas.
2. La presencia de 97 pares en calibración/evaluación **no demuestra** que haya suficiente material de entrenamiento independiente en cada una de las 97 variantes.
3. La salida no vacía en 30 idiomas no demuestra fluidez, traducción correcta, comprensión narrativa, razonamiento ni calidad humana.
4. El informe de la ejecución declara explícitamente `humanGold=false`, `productionEligible=false` y `rawTextPublished=false`.
5. IndicCorpV2 es una fuente auxiliar train-only; no se incorpora al inventario de corpus original DATA-30 ni a calibración/test.
6. No se atribuye una mejora causal frente a ejecuciones anteriores: las mezclas de fuentes, muestras y presupuestos no son necesariamente idénticos.

## Seguimiento de adquisición e integración

En la auditoría posterior:
- La integración narrativa 2→3 `49526178781` finalizó con éxito.
- La integración contractual transversal `49526178955` finalizó con éxito.
- La segunda integración narrativa `49526258080` finalizó con éxito.
- La ejecución de adquisición fresca Tatoeba CC0 + Wikisource `49525358477` seguía en curso, detenida en el paso de adquisición de páginas públicas fijadas de Wikisource; no se cuentan páginas ni muestras adicionales como adquiridas hasta que termine y publique sus recibos.
- Una nueva ejecución de entrenamiento autoregresivo `49526202698` seguía en curso. Sus resultados no se anticipan en este informe.

## Próximo trabajo

- Confirmar la finalización y los recibos de Tatoeba/Wikisource; medir los documentos que llegan realmente al optimizador por fuente, idioma y variante.
- Ejecutar y mantener el gate estricto de los 97 pares en el conjunto real de documentos seleccionados para entrenamiento BPE; no relajar el gate para obtener un resultado verde.
- Priorizar adquisición adicional de variantes con menor soporte y diversidad de obras.
- Mantener separados los corpus originales, las fuentes externas con licencia y los datos sintéticos/derivados.
- No declarar DATA-30 terminado hasta demostrar adquisición, preparación, trazabilidad, calidad y consumo de entrenamiento suficientes para los 30 idiomas y 97 variantes.

## Privacidad

Este informe contiene únicamente métricas agregadas y referencias públicas a ejecuciones de CI. No publica texto fuente, identificadores de documentos, URLs de origen por documento, hashes de documentos privados, audio ni identificadores de hablantes.
