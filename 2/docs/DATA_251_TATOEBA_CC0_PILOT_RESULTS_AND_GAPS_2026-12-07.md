# DATA-30 — Informe verificable del piloto Tatoeba CC0 y brechas detectadas

Fecha: 2026-12-07  
Ejecución GitHub Actions: `47780590122`  
Job completado: `146498333504`  
Artifact: `data30-tatoeba-cc0-multilingual-five-task-pilot`

## Resultado real de adquisición

- Fuente: exportación oficial de Tatoeba `sentences_CC0.tar.bz2`.
- Base de derechos: CC0-1.0.
- Estado de adquisición: `TATOEBA_CC0_ORIGINAL_SENTENCES_ACQUIRED`.
- Oraciones originales aceptadas: **1.558**.
- Idiomas base observados: **20 de 30**.
- Variantes regionales observadas: **0 de 97**.
- Idiomas cubiertos: ar, bn, cs, da, de, en, es, fr, he, hi, it, ja, nl, no, pl, pt, ru, sv, uk, zh.
- Idiomas faltantes en esta fuente: el, fa, id, ko, ro, ta, th, tr, ur, vi.
- Se excluyeron traducciones, audio e identificadores de colaboradores; no se infirieron variantes.

## Ejemplos y entrenamiento

Se generaron **5.028 ejemplos de entrenamiento** para cinco tareas:
- reconocimiento de idioma: 1.390;
- sintaxis (reordenamiento débil): 1.136;
- comprensión (cloze débil): 1.136;
- generación (continuación): 1.136;
- contexto intraoracional: 230.

Particiones independientes: 298 ejemplos dev y 321 test. El checkpoint se creó correctamente con cinco tareas activas, 2 épocas, embedding de dimensión 8 y vocabulario de 256 tokens. No utilizó pesos preentrenados.

## Métricas held-out observadas

Las métricas siguientes proceden de la evaluación registrada por el job, no de una estimación:

| Tarea | Dev: accuracy token/clase | Test: accuracy token/clase | Exact match free-running |
|---|---:|---:|---:|
| Reconocimiento de idioma | 9,76% | 13,95% | No aplica |
| Sintaxis | 56,10% | 56,21% | 0% |
| Contexto | 49,57% | 49,57% | 0% |
| Comprensión | 38,22% | 40,49% | 0% |
| Generación | 49,48% | 48,33% | 0% |

Para reconocimiento, macro-F1 fue 0,008889 en dev y 0,012245 en test. La matriz de confusión evidencia colapso hacia una clase predicha; la exactitud no demuestra un reconocedor útil. Para las cuatro tareas secuenciales, el accuracy se calcula con teacher forcing y no equivale a generación autónoma. El exact match free-running fue cero en todos los casos evaluados.

## Diagnóstico y decisiones

1. **No promover este checkpoint como motor competente.** Es una referencia experimental compacta; la evaluación libre no produjo ninguna secuencia exacta.
2. **Resolver cobertura.** Tatoeba deja fuera diez idiomas base y todas las variantes regionales. Continuar adquisición con las fuentes PD/CC0 ya autorizadas, manteniendo validación exacta de cada etiqueta.
3. **Aumentar capacidad y datos de forma controlada.** Comparar dimensiones, vocabulario y épocas con el mismo split fijo; conservar baseline y comparar dev/test para detectar sobreajuste.
4. **Evitar contaminación de etiquetas.** Las tareas de sintaxis, comprensión, contexto y generación derivadas de una oración son supervisión débil, no anotación experta. No usar estos ejemplos como evidencia gold.
5. **Reformular los objetivos.** El objetivo autoregresivo compartido no basta para probar semántica, comprensión ni razonamiento. Se requieren objetivos específicos, negativos difíciles y conjuntos humanos/independientes.
6. **Mantener el split por documento/origen.** No permitir que segmentos del mismo documento se filtren entre train, dev y test.

## Estado de validación de la corrección free-running

El job Tatoeba completó generación, evaluación held-out, escritura del resumen y publicación del artefacto en la ejecución base `e1cab919dd35a937062647e35ab1bd3ddb01d1a6`. Esa ejecución antecede al commit que corrige el locale no definido. La validación posterior de la corrección está en la ejecución actual de PR #460 y debe confirmarse por separado.

## Próximas acciones paralelas

- Terminar adquisición/entrenamiento ELTeC-rom + ocho idiomas MOT + Tamil CC0; comprobar licencias, manifiestos y particiones antes de admitir los datos.
- Terminar el piloto literario CC0 de siete tareas y revisar cobertura por etiqueta exacta.
- Mantener integración Área 2 → Área 3 y contrato transversal 1 → 2 → 3.
- Incorporar nuevas fuentes únicamente con derechos verificables por obra/registro y procedencia reproducible.
- No afirmar 30/30, 97/97 ni nueve tareas entrenadas hasta que los artefactos y evaluaciones lo demuestren.

## Evidencia

El checkpoint y el resumen sin texto bruto se publicaron en el artifact GitHub Actions del job indicado. El log contiene el manifiesto de adquisición, el número de oraciones, cobertura por idioma, recuentos por tarea, métricas dev/test y limitaciones. No se adjunta el texto de las oraciones al informe.
