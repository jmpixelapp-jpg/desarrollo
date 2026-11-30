# Auditoría de orden narrativo y cronología

**Versión:** 0.3.0  
**Estado:** comparador descriptivo implementado; no es detector de errores cronológicos.

## Propósito

Comparar dos órdenes que deben llegar separados desde la fuente narrativa:
1. orden de presentación en el manuscrito, derivado aquí de los offsets de evidencia;
2. orden temporal interno, expresado por `chronologyOrder` y agrupado por `timelineId`, ambos proporcionados por la fuente.

El módulo `auditNarrativeTimeline` no deduce fechas ni orden temporal a partir de palabras como «antes», «después» o «luego». Tampoco calcula causalidad.

## Entrada y salida

Cada evento respaldado aporta `assertionId`, `timelineId`, `chronologyOrder` entero seguro no negativo y evidencia exacta del snapshot. Los valores negativos se rechazan porque el orden temporal es una posición ordinal, no un desplazamiento relativo. Las referencias ambiguas se excluyen.

Una inversión indica que el texto presenta primero un evento cuyo orden temporal interno es posterior al de otro evento presentado después. Se informa como `nonlinear-order-or-source-review`, no como error.

Solo se comparan eventos del mismo `timelineId`. Los empates no generan inversión. Se validan IDs, rangos, revisión, extractos, duplicados, posiciones temporales no negativas y presupuesto de 10.000 eventos y 10.000 inversiones. Si el informe excede el límite de inversiones, la auditoría falla explícitamente y solicita dividir el análisis en lotes; nunca devuelve una lista truncada como si estuviera completa. Las líneas cuya cronología ya está ordenada se omiten del recorrido por pares.

## Interpretación

Una inversión puede ser un flashback, anticipación, recuerdo, montaje paralelo, revelación o estructura deliberadamente no lineal. También puede señalar metadatos de origen incorrectos. El informe no decide cuál interpretación es correcta.

No debe transformarse automáticamente en contradicción, salto temporal defectuoso o fallo de continuidad. Para una evaluación editorial se necesita contexto narrativo y confirmación humana.

## Integración pendiente

La API pública actual de Carpeta 2 aún no ofrece eventos con `timelineId` y `chronologyOrder` tipados. Este consumidor establece el contrato necesario, pero no existe integración extremo a extremo ni se anuncia una nueva capability.
