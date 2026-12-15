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

## Validación CI confirmada

La prueba y las integraciones terminaron correctamente en el commit de código `5175622646395bb1007c91540c0564fe3f74a8ba`:

- `Area 2-3 narrative integration`, ejecución `49574720531`: **success**. La compilación y suite completa de Folder 2 finalizaron correctamente; también pasaron las auditorías de corpus original y la integración Folder 2 → Folder 3.
- `Cross-area contract integration`, ejecución `49574720841`: **success**. Pasaron build y suite de Folder 2, auditoría de muestras originales en 30 idiomas y pruebas reales de integración entre áreas.

El informe se actualizó después, en el commit documental `0df33efe150c6087eed10d1247947d338364286a`; las ejecuciones anteriores validan el código del commit `5175622`, no modifican el resultado de validación de código posterior. El PR sigue abierto y no se ha fusionado.
