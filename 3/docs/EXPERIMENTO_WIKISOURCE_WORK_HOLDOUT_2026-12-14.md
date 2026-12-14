# Experimento COMPRENSIÓN-30 — Wikisource externo con holdout por obra

**Fecha:** 2026-12-14  
**PR:** #799 — separar evaluación narrativa externa por obra  
**Estado:** ejecución pendiente; no declarar mejora neuronal hasta revisar el informe privado agregado.

## Problema

El flujo anterior asignaba todas las obras Wikisource a entrenamiento y verificaba cero ejemplos de evaluación externos. Eso no medía generalización a obras no vistas. Además, el corpus DATA-77 está clasificado como AI-assisted/sintético en el proyecto; este experimento lo excluye completamente del entrenamiento, calibración y evaluación.

## Hipótesis

Entrenar el RNN propio con narraciones reales y licenciadas, divididas por obra completa, puede aportar continuidad de secuencia y evidencia narrativa más representativa que los escritos independientes del corpus de proyecto. Una obra externa retenida para calibración y otras obras retenidas para test permiten seleccionar hiperparámetros sin contaminar la prueba.

## Datos y admisibilidad

- Fuente: manifiesto Wikisource fijado por página/revisión.
- Inventario esperado: 35 páginas, 30 idiomas base, 33 obras.
- Derechos declarados: obra subyacente PD; transcripciones CC BY-SA 3.0/4.0 con atribución y share-alike preservados.
- Revisión: evidencia asistida por IA por obra/jurisdicción; no es certificación legal ni revisión humana independiente.
- Privacidad: staging privado, pin/checksum por página, filtro de correo/teléfono y eliminación del texto fuente al terminar.
- No se añaden textos al repositorio. Las anotaciones son weak labels propias, nunca gold humano.

## Particiones

- Agrupar capítulos y fragmentos por identidad de obra.
- Para idiomas con más de una obra, mantener al menos una obra completa en train.
- Retener la obra elegible de mayor longitud para calibration; retener las demás obras elegibles para test.
- No permitir que una obra aparezca en más de un split.
- Se espera 30 obras train, 1 calibration y 2 test si el manifiesto conserva las 33 identidades de obra previstas; los recuentos efectivos deben venir del informe del workflow.
- El experimento externo cubre 30 idiomas base y 30 tags exactos disponibles; no se afirma cobertura de 97 variantes regionales.

## Modelo y condiciones

- Motor: RNN neuronal propio de ocho cabezas (character, memory, event, dialogue, reference, temporal, causal, coherence).
- Modo: `COMPRENSION30_EXTERNAL_ONLY=true`; no leer shards ni etiquetas de DATA-77.
- Semilla: 3012026.
- Token size: 24; hidden size: 16; learning rate: 0,025; gradient clip norm: 1000; class-loss exponent: 0,5.
- Dos épocas por perfil candidato; máximo de tokens calculado por el presupuesto de operaciones.
- Si existen ejemplos de continuidad con historial previo, comparar recent-tail-v1 y global-plus-recent-v2 usando únicamente calibration para seleccionar. Después de fijar la selección, evaluar ambos candidatos en el test predefinido y reportar ambas métricas; el test no cambia la selección.

## Evaluación y límites

Registrar ejemplos/obras por split, ejemplos realmente consumidos, grupos de continuidad, ejemplos con contexto previo, soporte positivo por tarea, recall/F2/balanced accuracy y resultados por idioma/variante en test.

Las etiquetas son débiles y se derivan de reglas propias sobre texto real. El test mide concordancia con esas reglas en obras no vistas; no demuestra comprensión humana. La cobertura externa no equivale a 30 idiomas/97 variantes. No declarar mejora frente al baseline DATA-77 porque la distribución de entrenamiento es distinta; primero establecer el baseline externo-only bajo el mismo split.

## Decisión pendiente

- Conservar solo si derechos, aislamiento por obra, privacidad, entrenamiento y evaluación pasan.
- No integrar como mejora neuronal si faltan positivos de calibración/test para tareas relevantes, si no hay ejemplos de continuidad, o si aparecen regresiones importantes.
- Si el holdout no ofrece soporte para las ocho tareas, ampliar obras licenciadas y revisadas antes de ajustar arquitectura o usar el test para seleccionar datos.
