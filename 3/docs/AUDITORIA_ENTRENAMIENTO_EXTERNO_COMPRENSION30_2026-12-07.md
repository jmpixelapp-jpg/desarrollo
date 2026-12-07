# COMPRENSIÓN-30 — auditoría del entrenamiento neuronal y brecha de corpus externo

**Fecha:** 2026-12-07  
**Ejecución auditada:** `47772103574`  
**Artefacto:** `comprension30-neural-training-report` (`16038917530`)  
**Código auditado:** `36188d47c6353a7a91a8b0bb600525a4298f106a`

## Resultado verificable

La ejecución terminó correctamente y entrenó ocho cabezas narrativas del modelo `unicode-token-elman-rnn-bptt-multitask-v1`:

- character
- memory
- event
- dialogue
- reference
- temporal
- causal
- coherence

El informe registra 1.940 documentos originales del proyecto, 457 documentos de entrenamiento, 187 de calibración y 1.296 de evaluación. Se generaron 3.656 ejemplos de entrenamiento, 1.496 de calibración y 10.368 de evaluación.

La evaluación declara 30 idiomas base y contiene 97 etiquetas de idioma/variante en su desglose. El alcance de puntuación se limita a pares exactos presentes en el checkpoint; no debe interpretarse como evidencia de generalización a etiquetas no vistas.

## Brecha crítica: entrenamiento externo no ejecutado

Los campos del artefacto son explícitos:

- `externalExamples = 0`
- `externalSourceCount = 0`
- `externalWorkCount = 0`
- `externalEvaluationExamples = 0`
- `externalSourceManifests = []`
- `externalAdmissionReport = null`

Por tanto, esta ejecución es un entrenamiento real del código neuronal sobre el corpus original del proyecto, **no** un entrenamiento sobre corpus externos autorizados. No se atribuye a esta ejecución el uso de Tatoeba, MOT, ELTeC, Multilingual Classics ni PleIAs.

## Calidad de etiquetas y métricas

Las ocho tareas usan etiquetas débiles derivadas automáticamente; el informe marca `evaluationIsGold=false` y `humanAnnotated=false`. La exactitud agregada de evaluación contra esas etiquetas débiles es 0,849633, pero no constituye una medida de comprensión humana validada.

La tarea `reference` alcanza solo 0,445216 en evaluación y se marca `needs-human-supervision`. La distribución de entrenamiento está muy desequilibrada: por ejemplo, `causal:signal-present=4`, `memory:signal-present=12` y `coherence:signal-present=31` frente a 457 ejemplos por tarea. Las cifras altas de otras cabezas deben leerse con esta asimetría en mente.

El informe indica además que ninguna cabeza está validada por humanos. Las métricas por idioma y etiqueta regional son resultados de evaluación del conjunto del proyecto con etiquetas débiles, no certificación de competencia lingüística.

## Ruta de cierre priorizada

1. **Adquisición externa real:** recibir paquetes de Área 2 con texto original, idioma/variante exactos, obra, release, checksum y manifiestos por capa de derechos.
2. **Elegibilidad:** admitir para el ciclo inicial únicamente CC0 1.0 o dominio público verificado por obra y jurisdicción, con permiso de entrenamiento y uso comercial; bloquear NC, ND, licencias inciertas, Common Voice/Mozilla, LitBank y StorySparkQA.
3. **Continuidad narrativa:** convertir libros admitidos en fragmentos ordenados por obra; mantener todas las partes de una obra en una sola partición.
4. **Anotación:** distinguir etiquetas débiles automáticas de anotaciones fuente autorizadas y de anotaciones humanas adjudicadas. No llamar gold a las etiquetas débiles.
5. **Entrenamiento privado:** ejecutar el flujo externo en runner privado, fuera del checkout público; no publicar texto fuente, ejemplos, checkpoints ni pesos en artefactos CI públicos.
6. **Balance y calibración:** corregir el fuerte desequilibrio por clase sin contaminar calibración/test; medir macro-F1, precisión/recobrado por clase y resultados por fuente/idioma/variante.
7. **Validación humana:** crear un conjunto independiente adjudicado por tarea, idioma y variante, y exigirlo antes de declarar comprensión validada.

## Estado y limitación operativa

Existe un flujo separado `.github/workflows/comprension30-private-external-training.yml` que requiere un runner `self-hosted, private-corpus` y los mounts privados `COMPRENSION30_PRIVATE_CORPUS_DIR` y `COMPRENSION30_PRIVATE_OUTPUT_DIR`. La ejecución auditada no invocó ese flujo. La disponibilidad/configuración de dicho runner y de los paquetes externos no queda demostrada por el artefacto auditado.

## Próximos pasos

- Confirmar un runner privado operativo y un paquete narrativo externo autorizado que satisfaga el esquema de derechos y continuidad.
- Ejecutar primero una prueba de admisión y entrenamiento de bajo coste con obras CC0/dominio público verificadas.
- Publicar solo un informe agregado con conteos de procedencia, métricas y brechas; mantener corpus y checkpoints privados.
- Repetir evaluación independiente y actualizar la cobertura real por idioma/variante.
