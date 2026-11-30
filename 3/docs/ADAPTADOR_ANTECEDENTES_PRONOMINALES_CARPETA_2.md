# Adaptador de antecedentes pronominales de Carpeta 2

**ID:** INT-ADP-002  
**Versión:** 0.1.0  
**Estado:** implementación y pruebas definidas; validación integral de paquete pendiente.  
**Propietario:** Carpeta 3.  
**Productor:** `discoverPronounAntecedentCandidates` de Carpeta 2 (`narrative-intelligence/pronoun-antecedents`).

## Propósito

Entregar a los analizadores de continuidad de Carpeta 3 una representación validada de los candidatos a antecedente que Carpeta 2 ya evaluó. El adaptador no detecta pronombres, no busca nombres, no vuelve a calcular proximidad y no decide correferencia.

## Entrada

- La misma `DocumentSnapshot` que recibió el productor.
- Resultado serializado con `status`, `findings`, `warnings`, `omissions` y `processedReferences`.
- Hallazgos de tipo `pronoun-antecedent` con procedencia `narrative-intelligence/pronoun-antecedents`.

## Salida

Cada referencia normalizada conserva:
- ID estable del hallazgo upstream.
- Rol `speaker` o `addressee`.
- Pronombre y evidencia literal exacta.
- Lista completa de candidatos de personaje, sus formas nominales y evidencia.
- Distancia UTF-16 calculada por Carpeta 2.
- `candidateStatus`: `single-candidate`, `ambiguous` o `unresolved`.
- `resolutionStatus: not-confirmed` y `reviewStatus: candidate`.

El resumen informa cantidades de candidatos únicos, ambiguos y no resueltos, versión del extractor, estado, advertencias y omisiones.

## Validaciones de frontera

1. Proyecto, documento, revisión y offsets deben corresponder al snapshot exacto.
2. El extracto de cada evidencia debe ser idéntico al fragmento del texto original.
3. El pronombre debe coincidir con su evidencia (normalización NFC/minúsculas solo para comparación).
4. Cada candidato debe ser de tipo character, no duplicar entidad y conservar el tipo de coincidencia nominal.
5. La mención debe preceder al pronombre y su distancia debe coincidir exactamente con `pronoun.start - mention.end`.
6. El estado del hallazgo debe concordar con la cantidad de candidatos.
7. El conjunto de evidencias del hallazgo debe corresponder exactamente al pronombre y a las menciones candidatas.
8. No se mezclan versiones de extractor dentro de una respuesta.
9. Se limita a 5.000 referencias y 5.000 candidatos por hallazgo; advertencias y omisiones tienen límites de tamaño.
10. Se preservan resultados parciales; no se convierten en completos.

## Política editorial y semántica

- Un único candidato no equivale a una resolución confirmada.
- Varios candidatos permanecen ambiguos; no se escoge el más cercano desde Carpeta 3.
- Cero candidatos se conserva como unresolved; no prueba que el texto carezca de antecedente en sentido semántico.
- La compatibilidad gramatical permanece `not-assessed`.
- Los offsets originales UTF-16 no se recalculan ni se normalizan.
- El adaptador no cambia el manuscrito ni persiste decisiones de revisión.

## Pruebas

Se definen 14 escenarios para candidato único, ambigüedad, ausencia de candidatos, propagación parcial, aislamiento de proyecto/documento/revisión, evidencia alterada, distancia y orden temporal, estados incoherentes, candidatos inválidos/duplicados, evidencias incompletas, procedencia, coincidencia de mayúsculas/minúsculas, límites y determinismo/no mutación.

La suite TypeScript/Node completa de Carpeta 3 todavía debe ejecutarse en CI. La existencia de estos tests no se presenta como una ejecución satisfactoria.

## Dependencias y trabajo posterior

- El productor de Carpeta 2 requiere referencias pronominales explícitas aportadas por una capa previa; no detecta pronombres automáticamente.
- Para cobertura completa de idiomas, la capa que identifica pronombres debe entregar referencias verificadas según idioma y rol.
- Los analizadores de Carpeta 3 pueden consumir esta salida para revisar continuidad referencial, claridad de diálogo y ambigüedad, sin convertir candidatos en hechos confirmados.
- La integración cruzada debe probarse con fixtures generados por una ejecución real de Carpeta 2 y con el mismo snapshot.
