# Concordancia de participantes de evento y marco proposicional

**Versión:** 0.2.0  
**Módulo:** `src/multilingual-event-frame-concordance.ts`  
**Área:** 3 / COMPRENSIÓN-30.

## Propósito

Compara participantes vinculados a acontecimientos con participantes expresados de marcos predicativos. Solo registra concordancia cuando coinciden propositionId y span literal. Las etiquetas de rol se mantienen independientes; la igualdad textual no constituye validación lingüística.

## Contrato y verificación

La función `compareMultilingualEventFrameParticipants` exige ahora el `DocumentSnapshot` original y consume el puente evento–participante 0.2.0. Se elevó su propio contrato a 0.2.0.

Cada evidencia de acontecimiento, mención, proposición y participante del marco se contrasta con `snapshot.text.slice(start, end)`. Se comprueban proyecto, documento, revisión, límites y fragmento exacto. El snapshot debe coincidir con ambos informes.

## Pruebas

Se añadieron casos sintéticos para excerpts falsificados de igual longitud, evidencia de participante falsificada, ausencia de snapshot y revisión discordante. Se mantienen los casos de coincidencia exacta, span distinto, proposición distinta, participantes no expresados, etiquetas de rol divergentes y procedencia.

**Ejecución:** pruebas añadidas; todavía no se ejecutaron typecheck, build ni suite completa. No se declara CI aprobada.

## Límites

La verificación confirma correspondencia textual de offsets, no que los roles, dependencias o marcos sean lingüísticamente correctos. Las diferencias entre etiquetas se informan sin elegir una interpretación. Los fixtures sintéticos no son corpus humano ni validación de cobertura de los 30 idiomas.


## Corrección adicional de auditoría

La versión 0.2.0 también valida todos los participantes de todos los marcos, incluidos los que no encuentran un evento asociado. Rechaza evidencia falsificada, participantes marcados como expresados sin span y duplicación de un `participantId` en cualquier marco del documento. Además, cualquier evento cuyo estado de asociación sea `ambiguous` queda reflejado en `ambiguousEventIds`, incluso si existe una concordancia de spans; la concordancia no elimina la ambigüedad de origen.

Se añadieron pruebas sintéticas para estas tres condiciones y se corrigió la expectativa del caso ambiguo. La ejecución sigue pendiente.


## Revalidación independiente del informe de marcos

El consumidor de concordancia no confía únicamente en el tipo ni en los contadores del informe integrado. Revalida:

- idioma del snapshot frente al informe y cada marco;
- identidad de proposición, documento y revisión del marco;
- procedencia de la anotación y evidencia exacta de predicado;
- contención del predicado y de cada participante expresado dentro de la proposición;
- roles y estados de expresión permitidos;
- recuento de participantes expresados, recalculado desde los marcos recibidos.

Se añadieron regresiones sintéticas para contadores manipulados, identidad/idioma discordantes y evidencia fuera del tramo proposicional. El contrato de integración de marcos sigue en 0.1.0; esta defensa adicional se aplica al consumidor de concordancia 0.2.0.


## Procedencia completa de la concordancia

La auditoría encontró que `EventFrameParticipantConcordance.annotationOrigins` copiaba únicamente las procedencias del puente evento-participante y omitía `frame.annotationOrigin`. Eso podía hacer que una concordancia pareciera íntegramente humana aunque el marco fuera sintético. Ahora cada resultado reúne las procedencias del puente y del marco; los contadores sintético/humano se calculan sobre ambas fuentes. Se añadieron tres regresiones sintéticas para ambas direcciones de mezcla y para el caso íntegramente humano. Esta corrección mejora la trazabilidad de procedencia, no valida el contenido lingüístico de las anotaciones.


## Procedencia de la mención evento–entidad

Se detectó que el enlace narrativo evento–entidad no transportaba la procedencia de la anotación de mención, y el puente evento–participante solo conservaba la procedencia de dependencias. Ahora `NarrativeEventEntityMention` exige `annotationOrigin` (`human-authored` o `synthetic-test`), el enlace lo conserva y el puente combina esa fuente con las procedencias de dependencia. Se versionaron los contratos afectados: enlace narrativo 0.3.0, puente evento–participante 0.3.0 y concordancia evento–marco 0.3.0. Se añadieron regresiones para propagación, rechazo de procedencia ausente y mezcla humano/sintético. Esto documenta la procedencia declarada; no verifica de forma independiente quién creó las anotaciones.
