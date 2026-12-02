# Evolución de facetas de personajes entre documentos — 0.1.0

Fecha: 2026-12-02  
Ámbito: carpeta `3/`, COMPRENSIÓN-30.

## Propósito
Organizar facetas ya auditadas de conocimiento, decisiones, acciones e impactos en grupos de personajes enlazados mediante decisiones explícitas de continuidad humana revisada. El módulo no vuelve a interpretar los escritos.

## Contrato
`buildNarrativeCrossDocumentCharacterEvolution({ work, continuity, eventState, documentOrders })`

- Exige que los tres informes pertenezcan al mismo proyecto y tengan versión compatible.
- Solo incluye grupos `reviewed-continuity` con más de un personaje documental.
- Para facetas con IDs de personaje locales, resuelve el ámbito mediante `documentId@revision::characterId`; las observaciones epistemológicas pueden referirse directamente al `continuityGroupId`.
- Exige un orden editorial único y explícito para todos los documentos inventariados.
- Conserva evidencia, IDs, clasificación y estado de cada faceta. Los impactos con dos extremos pueden figurar en ambos grupos si ambos tienen continuidad revisada.

## Límites
No fusiona grupos singleton, no incorpora grupos `identity-conflict`, no infiere identidad por nombres ni similitud textual, no establece orden intradocumental, cronología causal, motivaciones, aprendizaje o cambio psicológico. Las etiquetas de estado son las anotadas por módulos upstream. La validez de las decisiones humanas depende de su proceso editorial.

## Pruebas
Ocho grupos de pruebas sintéticas originales con `fixtureOrigin` conceptual `synthetic_test` (los casos están definidos en el archivo de pruebas; no son datos humanos). No se han ejecutado en este entorno.

## Estado multilingüe
Este módulo es independiente del idioma del texto, pero su existencia no acredita funcionamiento lingüístico ni comprensión validada. Idiomas con comprensión validada: **0/30**.
