# DATA-30 — Evidencia de adquisición, entrenamiento y validación (2026-12-09)

## Alcance y método

Registro de evidencia observada en GitHub Actions sobre `main`, revisada el 2026-12-09. Este informe no modifica corpus, modelos ni archivos de otros colaboradores. Se incorpora en una rama aislada para revisión.

## Validaciones DATA-30 e integración

Workflow [Area 2-3 narrative integration, ejecución 48264132979](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48264132979): **success**.

Pasos completados:
- Type-check y build independientes de carpetas 2 y 3.
- Auditoría de unión de corpus externos: 30 idiomas base.
- Preparación del espacio privado de intake para 30 idiomas / 97 tags / 194 slots.
- Auditoría de disponibilidad, integridad y estado pendiente de revisión del intake.
- Auditoría de calidad del corpus escrito original y casi-duplicados intralingüísticos.
- Auditoría de solapamiento entre fuentes, con salida de privacidad.
- Suite de unidad de carpeta 2.
- Auditoría del corpus QA asistido por IA.
- Suite de unidad de carpeta 3 e integración real 2→3.

Workflow [Cross-area contract integration, ejecución 48264132922](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48264132922): **success**. Build independiente de las tres áreas, auditoría de escritos originales de 30 idiomas, ingestión de recursos locales, suites de las áreas e integración transversal completadas.

## Adquisición y entrenamiento externo observado

Workflow [Wikisource rights gate and neural training, ejecución 48264133068](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48264133068): **success**.

El log del job confirma:
- Fuente externa admitida: Wikimedia Wikisource (una fuente).
- Obras con manifiesto individual de derechos: **33**.
- Ejemplos externos incorporados: **2.457**, todos en partición `train`.
- Distribución por tarea: causalidad 400; personaje 345; coherencia 220; diálogo 539; evento 136; memoria 184; referencia 425; temporalidad 208.
- Ejemplos consumidos por el RNN integrado: **6.143** (6.113 originales + 30 ventanas débiles añadidas).
- Calibración: **1.496** ejemplos.
- Evaluación: **10.368** ejemplos.
- Cobertura declarada por el manifiesto de entrenamiento: **30/30 idiomas y 97/97 tags**. Esta cobertura es de distribución de ejemplos y no demuestra competencia lingüística.
- Cobertura externa exacta por tag: **30,93 %**. No debe confundirse con la cobertura 30/30 y 97/97 del conjunto de entrenamiento que incluye el corpus propio.

### Lectura crítica de las métricas

La evaluación es de etiquetas débiles; el propio recibo establece `goldEvaluation=false` y `productionEligible=false`.

En los 1.296 ejemplos evaluados por tarea:
- Personaje: macro-F1 0,536; balanced accuracy 0,538.
- Memoria: macro-F1 0,486; balanced accuracy 0,500; recall de la clase positiva **0**.
- Evento: macro-F1 0,480; balanced accuracy 0,519.
- Diálogo: macro-F1 0,575; balanced accuracy 0,560.
- Referencia: macro-F1 0,527; balanced accuracy 0,533.
- Temporalidad: macro-F1 0,429; balanced accuracy 0,456.
- Causalidad: macro-F1 0,490; balanced accuracy 0,489; recall positivo 0,076.
- Coherencia: macro-F1 0,471; balanced accuracy 0,500; recall de la clase positiva **0**.

La exactitud agregada de etiquetas débiles no debe presentarse como comprensión. El desbalance entre clases es visible: por ejemplo, el modelo no detectó ningún positivo de memoria ni de coherencia en esa evaluación. Estos resultados identifican trabajo concreto: aumentar señales positivas verificadas, mejorar el balance por tarea y evaluar con conjuntos gold independientes antes de declarar comprensión o aptitud de producción.

## Bloqueos y límites registrados

1. El entrenamiento externo documentado en esta ejecución procede de Wikisource; no demuestra que todas las 30 lenguas y 97 variantes tengan corpus externo suficiente.
2. El 30,93 % de cobertura externa exacta por tag deja una brecha considerable; los 97 tags presentes en el manifiesto no equivalen a 97 variantes lingüísticamente validadas.
3. La evaluación es débil y no gold. No hay evidencia en este workflow para afirmar comprensión humana-equivalente o preparación de producción.
4. La cobertura del corpus original y la cobertura externa deben mantenerse separadas en todos los reportes.
5. Los materiales privados se mantuvieron fuera del repositorio; el workflow confirma la eliminación de staging, texto fuente, paquete derivado, manifiesto y checkpoint al terminar.

## Próximos pasos técnicos priorizados

1. Ampliar adquisición externa multi-fuente con licencias y releases fijados por obra/locale; priorizar los idiomas y tags con menor volumen real.
2. Crear un reporte comparativo por idioma y tag que separe corpus propio, externo, sintético, derivado, entrenamiento, calibración y test.
3. Corregir la sensibilidad a clases positivas de memoria y coherencia; ampliar positivos de causalidad y temporalidad sin contaminar test.
4. Ejecutar ablaciones y comparación reproducible del modelo con y sin fuente externa, conservando semillas, manifiestos y métricas.
5. Mantener pruebas de derechos, privacidad, integridad, deduplicación y separación de particiones como gates obligatorios.

## Conclusión

Hay evidencia de compilación, auditorías, pruebas, integración y una ejecución real de adquisición/entrenamiento externo. No hay evidencia suficiente para declarar terminado DATA-30, cobertura externa suficiente en 97 variantes, comprensión validada ni modelo listo para producción. El siguiente trabajo debe concentrarse en ampliar el corpus externo exacto por variante y corregir los fallos de detección de clases positivas observados.
