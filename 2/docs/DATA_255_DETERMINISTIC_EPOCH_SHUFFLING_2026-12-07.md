# DATA-255 — Muestreo reproducible por época y objetivo

Fecha: 2026-12-07

## Cambio implementado

El motor DATA-30 ahora baraja los ejemplos de cada tarea de forma determinista en cada época, usando una semilla derivada de la semilla principal, la época y la tarea. Se conserva el balanceo de actualizaciones entre objetivos: las tareas con menos ejemplos siguen recorriendo sus datos de forma cíclica hasta alcanzar el máximo de actualizaciones por época.

## Motivo

Antes, el entrenamiento recorría los ejemplos de cada tarea siempre en el mismo orden y reiniciaba en el primer ejemplo en cada época. En corpus pequeños o desbalanceados esto puede reforzar el sesgo por orden y reducir la diversidad de secuencias observadas durante el entrenamiento.

## Implementación

- Barajado Fisher–Yates independiente por tarea y época.
- Semilla reproducible: `<seed>:epoch:<n>:task:<task>`.
- No se cambia la cantidad de actualizaciones ni la política de balanceo por tarea.
- Metadato de checkpoint: `samplingStrategy`.
- Prueba de regresión que entrena dos veces con la misma semilla y verifica igualdad exacta de parámetros y métricas.

## Validación

La prueba nueva verifica reproducibilidad para semilla fija. La ejecución completa de CI del nuevo commit debe confirmar la suite general y las integraciones; hasta entonces, el cambio no se declara validado en CI.

## Alcance y límites

Este cambio mejora el orden de exposición de los ejemplos; no añade datos, idiomas ni variantes, no convierte etiquetas débiles en supervisión gold y no demuestra comprensión semántica ni generación competente. La eficacia se debe medir con los mismos splits held-out y free-running antes/después.

## Próximos pasos paralelos

1. Obtener los resultados de los pilotos ELTeC-rom, MOT, Tamil y demás corpus CC0/licenciados.
2. Comparar DATA-254 (ponderación de clases) y DATA-255 (barajado reproducible) en los mismos conjuntos de evaluación.
3. Diseñar objetivos de entrenamiento específicos para semántica, sintaxis, morfología, contexto, comprensión y traducción.
4. Ampliar datos revisados a los 30 idiomas y 97 variantes, registrando procedencia y licencia por fuente.
5. Mantener la evaluación por idioma/variante, con métricas teacher-forced y free-running separadas.
