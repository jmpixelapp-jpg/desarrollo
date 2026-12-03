# Integridad y escalabilidad de auditorías de referencias — COMPRENSIÓN-30

## Cambios

### Evidencia verificable por extremo
Las auditorías de ciclos y comparación de relaciones validan ahora ambos fragmentos de evidencia antes de usar una anotación:

- El proyecto debe coincidir con el informe.
- Cada fragmento debe pertenecer al documento declarado para su extremo.
- Los offsets deben ser enteros seguros, no negativos y formar un intervalo no vacío.
- La longitud del excerpt debe coincidir con el tramo UTF-16 declarado.
- Para el extremo relacionado, la revisión de la evidencia debe coincidir con la revisión declarada por el endpoint.
- La relación same-document/cross-document debe coincidir con los documentos de los extremos.

Una marca upstream `evidencePairVerified` no sustituye estas comprobaciones locales.

### Identidad de anotaciones repetidas
Si un `claimId` se repite entre contextos, se deduplica únicamente cuando su anotación, extremos y evidencia completa son idénticos. Cualquier diferencia incompatible provoca error en lugar de ocultarse.

### Complejidad de la auditoría de ciclos
El cálculo de componentes fuertemente conexas sigue siendo iterativo. La asignación de aristas a sus componentes se realiza en una pasada posterior, evitando filtrar todas las aristas por cada componente. La prueba de regresión usa un ciclo dirigido de 1.400 entidades.

## Límites

Los ciclos y patrones recíprocos siguen siendo señales estructurales para revisión, no contradicciones semánticas confirmadas. No se resuelven identidades ni se infiere correferencia, cronología, causalidad o relaciones implícitas. Las pruebas sintéticas verifican contratos e integridad técnica, no comprensión humana validada en 30 idiomas.

## Índice de claims por entidad

La construcción de contexto de cadenas ya no recorre todas las anotaciones indirectas para cada candidato pronominal. Indexa cada claim una vez por sus `entityId` extremos y consulta solo las anotaciones asociadas al candidato actual, manteniendo la comprobación exacta de documento y el estado `not-confirmed`. Una regresión con 1.200 contextos y 1.200 claims comprueba que cada contexto recibe únicamente su claim correspondiente.
