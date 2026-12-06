# DATA-30 — Estado real del motor neuronal multitarea
Fecha: 2026-12-06
Rama inspeccionada: `work/data30-neural-engine-main-20261206`

## Respuesta operativa
**El motor neuronal de DATA-30 no está actualmente confirmado en entrenamiento.** En esta revisión no se encontró un workflow de GitHub Actions dedicado a ejecutar `train:multitask-neural` ni una ejecución activa que demuestre que el motor DATA-30 esté aprendiendo. El workflow activo documentado en Área 1 corresponde a RUNTIME-30 y no debe contarse como entrenamiento de DATA-30.

## Lo que sí existe
- `2/scripts/data30-multitask-neural-engine.mjs`: prototipo experimental `0.1.2-experimental`, implementación de referencia en JavaScript/CPU, con embeddings y encoder compartidos para nueve objetivos.
- `2/package.json`: comandos `train:multitask-neural`, `train:owned-multitask-proxies` y `audit:multitask-launch-readiness`.
- `2/scripts/prepare-owned-multitask-proxies.mjs`: prepara ejemplos de preentrenamiento débil desde 1.940 escritos propios, 97 tags. Los separa por documento en desarrollo/validación/prueba antes de derivar ejemplos.
- `2/scripts/audit-data30-nine-task-launch-readiness.mjs`: puerta estricta para un conjunto JSONL que cubra los nueve objetivos y los 97 tags, con procedencia pública/CC0 y supervisión específica verificada.

## Límite real de los datos proxy actuales
El preparador de proxies declara siete objetivos utilizables: reconocimiento de idioma, morfología (reconstrucción débil de forma), sintaxis (reordenamiento), contexto (predicción de oración adyacente), comprensión (cloze), generación (continuación) y variante regional (etiqueta de metadatos). **Semántica y traducción están explícitamente bloqueadas** por falta de anotaciones semánticas válidas y corpus paralelo. Los textos propios son asistidos por IA, no humanos y no gold; estos proxies no prueban competencia lingüística.

El comando `train:owned-multitask-proxies` permite entrenar ese subconjunto, con `--allow-task-subset`; no equivale a entrenar las nueve habilidades. La auditoría de lanzamiento completo exige nueve objetivos, cobertura de origen/destino 97/97 por tarea, evidencia de derechos, hashes y supervisión verificada. La auditoría solo valida preparación; no entrena.

## Próximos pasos obligatorios
1. Crear una ejecución reproducible y separada para DATA-30, sin confundirla con RUNTIME-30.
2. Ejecutar primero la preparación y auditoría de los proxies permitidos; reportar explícitamente los siete objetivos y las dos carencias.
3. Poner en marcha preentrenamiento experimental de los siete objetivos solo si las pruebas y controles de procedencia pasan, preservando los splits por documento y sin presentar el resultado como comprensión validada.
4. Adquirir y revisar fuentes con derechos compatibles y etiquetas/supervisión válidas para semántica y traducción; no inventar etiquetas ni convertir proxies en gold.
5. Incorporar evaluación independiente por idioma/tag y por fuente antes de afirmar que una habilidad está aprendida.
6. Añadir un workflow propio de DATA-30 que publique métricas agregadas y proteja/elimine los datos privados según la política del proyecto.

## Separación de motores
- DATA-30: adquisición, curación, trazabilidad y entrenamiento del motor neuronal de Área 2.
- RUNTIME-30: motor independiente de Área 1 y su entrenamiento autorizado específico.
- Las ejecuciones, métricas y checkpoints de uno no acreditan entrenamiento del otro.

**Conclusión:** DATA-30 tiene un prototipo multitarea y un camino de preentrenamiento parcial preparado; no hay evidencia de que su entrenamiento haya comenzado en esta ejecución. No declarar nueve habilidades entrenadas ni entrenamiento activo hasta que una ejecución DATA-30 real lo confirme.
