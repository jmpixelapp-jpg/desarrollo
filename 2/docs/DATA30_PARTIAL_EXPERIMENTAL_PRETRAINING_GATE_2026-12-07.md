# DATA-30 — separación entre preentrenamiento parcial experimental y cobertura final

Fecha: 2026-12-07  
Rama: \`fix/data30-source-intake-20261206\`

## Decisión

Las adquisiciones reales disponibles permiten iniciar un primer preentrenamiento experimental de nueve objetivos, pero no cubren 30 idiomas base por tarea ni los 97 tags exactos. La anterior puerta estricta hacía que dos importadores opcionales y lentos bloquearan una ejecución experimental independiente. Se separa el estado experimental parcial de la puerta final.

## Puerta para el experimento parcial

Se puede continuar solo si:
- están presentes los nueve objetivos, con al menos 25 filas train en cada uno;
- cada fila conserva un tag exacto del catálogo de 97, texto no vacío, hash SHA-256, URL, evidencia de derechos y partición train;
- rightsBasis es exactamente Public Domain o CC0-1.0;
- supervisión específica de la tarea está presente; se permiten etiquetas machine-derived solo porque el modo parcial las conserva y las informa;
- auditoría mixta anterior pasa: duplicados exactos cero, documento sin fuga entre train/dev/test, todos los artefactos con procedencia;
- las etiquetas de variante regional proceden de tags exactos no-base; no se infieren dialectos.

La salida se llama \`READY_FOR_EXPERIMENTAL_PARTIAL_TRAINING_NOT_FINAL\`, informa las ausencias de idiomas/tags por tarea, cantidad de ejemplos y mezcla de supervisión. Se elimina únicamente la exigencia 30/30 para esta ejecución experimental. No se cambia el registro de 30 idiomas/97 tags.

## Puerta final que permanece estricta

La modalidad normal de \`audit-data30-nine-task-launch-readiness.mjs\` sigue exigiendo 30/30 idiomas base por tarea. La cobertura exacta 97/97 permanece como requisito de finalización independiente y no se relaja. El modo parcial no puede publicar un estado final, ni sustituir evaluación de test, ni validar comprensión o razonamiento.

## Fuentes lentas

Wikidata exact language tags y Midvash quedan opcionales para el primer experimento. Si su artefacto exitoso ya existe en la misma rama se descarga; si no, la fase de entrenamiento continúa con cinco fuentes núcleo: UN, Wikidata estructurado, Lexemes, Tatoeba y PD Text Corpus. Sus adquisiciones siguen ejecutándose en workflows independientes; no se cancelan ni se consideran fallidas por ser opcionales en esta fase.

## Resultados de aprendizaje

Un checkpoint experimental, en caso de generarse, debe registrar los datos machine-derived, objetivos activos, cobertura exacta real, seed, hiperparámetros y métricas. Training loss/accuracy no se describen como comprensión o razonamiento. Se requiere evaluación retenida por tarea/idioma/variante antes de afirmar capacidad alguna.
