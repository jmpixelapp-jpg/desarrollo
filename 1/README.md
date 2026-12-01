# Carpeta 1 — Runtime funcional de los 30 idiomas

**Fase 1 · Prioridad máxima.** El objetivo es procesar realmente los 30 idiomas dentro del runtime principal.

## Punto de entrada

- [Índice operativo](INDICE_OPERATIVO.md)
- [Mandato de trabajo](INSTRUCCIONES_IA.md)
- [Plan y criterios de aceptación](RESPONSABILIDAD_Y_PLAN_FASE_1_RUNTIME_30.md)
- [Arquitectura maestra y lista fija](../ARQUITECTURA_PRIORIDADES_Y_REPARTO_30_IDIOMAS.md)
- [Estado de las tres fases](../ESTADO_INICIAL_FASES_30_IDIOMAS.md)
- [Matriz de cobertura](docs/MATRIZ_COBERTURA_30_IDIOMAS.md)

## Estado conocido

Hay recursos léxicos y ortográficos presentes para 30/30, pendientes de revisión, y 90 muestras originales sintéticas (3 por idioma). Eso no demuestra runtime completo. RUNTIME-30 solo aumenta con procesamiento integrado y pruebas específicas aprobadas por idioma.

## Responsabilidad

Unicode, escrituras complejas, offsets UTF-16, segmentación/tokenización específica, reglas propias y salida estructurada en los 30 idiomas. No adquiere corpus de escritos ni realiza comprensión literaria profunda.


## Último avance técnico — 2026-12-01

La suite integrada contiene dos muestras sintéticas originales por cada uno de los 30 idiomas base, en grafema/palabra/oración: 60 muestras y 180 recorridos, con comprobación de escritura/dirección y offsets UTF-16 sobre el documento canónico. CI #4306: [resultado success](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46773457564), Área 1 1112/1112. Los smoke tests no cierran la aceptación integral RUNTIME-30; ver [detalle y límites](docs/RUNTIME30_INTEGRATION_TESTS.md) y [estado individual](ESTADO_FASE_1_30_IDIOMAS.md).
