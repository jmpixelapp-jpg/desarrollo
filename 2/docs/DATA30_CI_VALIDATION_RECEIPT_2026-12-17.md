# DATA-30 — recibo de validación CI del commit e909bcb (2026-12-17)

**Ámbito:** exclusivamente `2/`.  
**Rama:** `data30-cli-resumable-epoch-target-20261216`.  
**PR:** [#921](https://github.com/jmpixelapp-jpg/desarrollo/pull/921).  
**Commit validado:** `e909bcbdb6eb23ddcdb71bdbf2e7895c842fd50c`.

## Resultados confirmados

Los dos circuitos de integración ejecutados sobre el mismo commit finalizaron con conclusión `success`:

1. [Run 49939912712 — Verify Folder 2 producers and Folder 3 consumers](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49939912712).
   - Type-check y build independientes de Folder 2 y Folder 3.
   - Auditoría de unión de corpus externos para 30 idiomas base.
   - Preparación del espacio privado de adquisición original: 30 idiomas, 97 etiquetas y 194 espacios.
   - Auditoría de disponibilidad/integridad del intake y de calidad/near-duplicates del corpus original.
   - Suite completa de Folder 2.
   - Auditoría del corpus original AI-assisted para 30 idiomas/97 variantes.
   - Suite de Folder 3 e integración real Folder 2 → Folder 3.

2. [Run 49939912647 — Build areas 1-2-3 and verify shared contracts](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49939912647).
   - Type-check/build independientes de las tres áreas.
   - Auditoría de 30 paquetes lingüísticos originales y verificación de muestras originales en 30 idiomas.
   - Ingesta de recursos lingüísticos originales locales en Área 2.
   - Interpretación de borradores originales sintéticos en los 30 idiomas.
   - Suites completas de Folder 1, Folder 2 y Folder 3.
   - Auditoría del corpus original AI-assisted de 30 idiomas/97 variantes.
   - Integración real entre áreas.

Ambos runs están asociados al commit indicado y tienen estado final `completed`, conclusión `success`.

## Límites de lo que demuestra este CI

- Estos resultados validan compilación, contratos, auditorías y pruebas automatizadas. No demuestran por sí solos que las 97 variantes tengan cobertura textual equilibrada, calidad humana revisada o suficiencia para producción.
- En el run 49939912712, la preparación del espacio privado de intake pasó, pero la exportación/publicación de la cola de adquisición humana se omitió. La auditoría de solapamiento externo también se omitió. Los pasos DATA-101 y DATA-110 se omitieron en ese circuito.
- El run 49939912652 (DATA-77) entrenó ocho cabezas narrativas con supervisión original de DATA-77. Es un circuito distinto y no debe contarse como entrenamiento BPE neuronal DATA-30 con Tatoeba/IndicCorp.
- No existe todavía un recibo de ejecución nativa DATA-30 que demuestre que ambos optimizadores BPE MLP y Transformer consumieron corpus externos autorizados, con sus métricas y evaluación held-out independiente.
- No se afirma comprensión humana demostrada ni elegibilidad de producción.

## Próximo hito técnico

Ejecutar el entrenador nativo DATA-30 con corpus preparado y autorizado; conservar artefactos privados; verificar procedencia, muestras realmente consumidas por cada optimizador, cobertura por idioma/variante y evaluación held-out separada. Comparar contra una línea base con el mismo fingerprint antes de afirmar mejoras.

## Estado

**CI de suites e integración: validado en ambos circuitos.**  
**Entrenamiento neuronal nativo DATA-30 y evidencia de mejora: pendiente.**


## Validación del commit `a4ab79e` en PR #921

El 17-12-2026, el circuito [Area 2-3 narrative integration — run 49946552004](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49946552004) terminó `completed/success` sobre el commit `a4ab79e3f6925545ccc1ae9ef064772c162382c0`. Confirmó type-check/build de Folder 2 y Folder 3, auditoría de corpus externos para 30 idiomas, preparación y auditoría del intake privado, auditoría de calidad/near-duplicates, suite completa de Folder 2, auditoría QA 30/97, suite de Folder 3 e integración real 2→3.

En ese circuito se omitieron DATA-101, DATA-110, la exportación/publicación DATA-149 y la auditoría de solapamiento externo. El circuito transversal 1→2→3 del mismo commit seguía en ejecución al redactar esta actualización; no se registra como aprobado hasta recibir su conclusión final.

Este resultado valida el commit indicado, no commits posteriores. La ejecución de entrenamiento neuronal nativo DATA-30 con fuentes externas reales sigue pendiente; DATA-77 continúa siendo un circuito distinto.
