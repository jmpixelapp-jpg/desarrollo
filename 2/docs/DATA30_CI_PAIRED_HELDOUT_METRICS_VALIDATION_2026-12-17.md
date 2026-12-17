# DATA-30 — recibo de CI y ampliación de informes emparejados (2026-12-17)

**Rama:** `data30-cli-resumable-epoch-target-20261216`  
**PR:** #921  
**Ámbito de los cambios:** exclusivamente `2/`.

## CI confirmado en el commit 0aa8f3f

Los tres circuitos terminaron con conclusión `success`:

- Área 2→3 narrative integration — run `49941074969`.
- Cross-area contract integration — run `49941074967`.
- DATA-77 baseline — run `49941075026`.

En Área 2→3 se completaron correctamente la compilación/tipado independiente de las áreas 2 y 3, la auditoría de unión de corpus de 30 idiomas, los controles del espacio privado de ingesta, la calidad y duplicados del corpus original, la suite completa de Área 2, la auditoría de QA de 30 idiomas/97 variantes, la suite de Área 3 y la integración real 2→3.

En los contratos compartidos se completaron correctamente compilación/tipado de áreas 1, 2 y 3, auditoría de 30 paquetes lingüísticos originales, muestras originales de 30 idiomas, ingesta local de recursos, suite de las tres áreas e integración entre áreas.

## Pasos omitidos en Área 2→3

Quedaron omitidos: minería DATA-101 de secuencias CJK, adquisición DATA-110 de escritos comunitarios, exportación/publicación de la cola DATA-149 y auditoría de solapamiento de corpus externo. Por ello, el éxito de CI no acredita que las 97 variantes tengan revisión humana ni cobertura equilibrada.

## Cambios adicionales posteriores al commit validado

Se amplió el informe nativo para publicar secciones simétricas `models.subwordMlp` y `models.subwordTransformer`, cada una con arquitectura, evaluación agregada y desgloses por idioma y variante. Las pruebas de integración ahora comprueban los cuatro desgloses y la estructura de ambas secciones.

Estos cambios posteriores todavía requieren su propio CI; los éxitos arriba listados pertenecen al commit `0aa8f3f`, no a los commits posteriores.

## Límites de evidencia

El circuito DATA-77 es una tarea distinta y no se contabiliza como entrenamiento nativo DATA-30. La ejecución con fixtures de integración verifica el circuito del entrenador, pero no sustituye una ejecución de producción con corpus externo real y recibos privados. No se declara mejora de calidad, comprensión humana ni elegibilidad de producción. Los flags permanecen conservadores: `humanGold=false`, `comprehensionProven=false`, `productionEligible=false`.
