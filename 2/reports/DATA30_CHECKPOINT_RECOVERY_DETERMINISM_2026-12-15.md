# DATA-30 — recuperación determinista del entrenamiento neuronal

Fecha: 2026-12-15  
Rama: `data30/resumable-owned-neural-motor-20261215`

## Resultado de integración observado

En el commit `4d06754eed834826e3d3cc77baeccc34dd8d78a7`, GitHub Actions terminó correctamente:

- `Area 2-3 narrative integration`: success.
- `Cross-area contract integration`: success.
- La suite Folder 2 invocada por la integración también terminó con 0 fallos.

Un workflow separado de entrenamiento de ocho cabezas narrativas de COMPRENSIÓN-30 terminó en fallo. Es un flujo distinto y no se atribuye al cambio del motor independiente DATA-30.

## Endurecimiento añadido en esta tanda

- La suite de entrenamiento del motor ahora verifica que una ejecución de dos épocas y una ejecución interrumpida tras la primera época, reanudada desde su checkpoint, producen exactamente los mismos pesos y pérdidas.
- Se comprueba que ambos modelos BPE (MLP y Transformer causal) rechazan checkpoints cuando cambia el corpus.
- Se conserva la verificación del fingerprint de corpus, tokenizador, arquitectura e hiperparámetros.
- Los checkpoints se guardan fuera del repositorio, en almacenamiento privado, al finalizar cada época.

## Alcance y límites

El entrenamiento de este motor sigue siendo experimental y se alimenta del corpus original DATA-30 de proyecto. Esta tanda no incorpora textos externos nuevos ni cambia la autorización de licencias. No se declara mejora de calidad ni comprensión semántica: la equivalencia determinista demuestra recuperación correcta, no superioridad del modelo.

## Validación pendiente para este commit

La prueba de equivalencia y la integración de este nuevo commit deben ejecutarse en GitHub Actions. No se presenta como aprobada antes de que finalice el workflow.
