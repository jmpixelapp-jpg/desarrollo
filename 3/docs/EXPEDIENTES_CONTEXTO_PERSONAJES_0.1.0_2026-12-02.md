# Expedientes integrados de contexto narrativo por personaje — COMPRENSIÓN-30

Fecha: 2026-12-02

## Implementación

Se añadió `src/narrative-character-context-dossiers.ts`, exportado desde `src/index.ts`. API pública: `buildNarrativeCharacterContextDossiers`.

El módulo integra tres informes ya existentes del mismo proyecto:

1. Historiales explícitos de roles por personaje.
2. Trayectorias explícitas de relaciones dirigidas entre pares de personajes.
3. Enlaces de entidades con acontecimientos basados exclusivamente en coaparición en la misma oración.

El resultado es un expediente por entityId. Presenta roles, relaciones entrantes y salientes, y acontecimientos co-localizados; indica qué familias de evidencia están disponibles y exige revisión humana.

## Controles y límites

- Rechaza informes incompatibles o de proyectos diferentes.
- Comprueba la coherencia básica de identificadores y evidencia, incluidos proyecto, offsets y fragmento.
- Mantiene diferenciadas las relaciones entrantes y salientes.
- Conserva el estado ambiguo de los enlaces de acontecimientos.
- No convierte coaparición en agente, paciente, hablante, destinatario ni participante semántico.
- No confirma identidad, correferencia, reciprocidad ni relaciones.
- La ausencia de una señal no se interpreta como ausencia del personaje, rol, relación o acontecimiento.
- La cantidad de familias disponibles es descriptiva; no es una puntuación de confianza ni prueba de convergencia semántica.


La integración también comprueba que cada ocurrencia pertenece al entityId o par dirigido de su trayectoria, que las tres evidencias de una relación pertenecen al mismo snapshot y que la evidencia del evento y de la mención comparte documento y revisión.

## Pruebas

Se añadió `tests/narrative-character-context-dossiers.test.mjs` con cuatro grupos de comprobación: integración de roles/relaciones/eventos, conservación de ambigüedad, aislamiento de proyecto y rechazo de etiquetas semánticas no admitidas.

Los datos son fixtures sintéticos estructurales. No constituyen ejemplos lingüísticos naturales ni validación gold de los 30 idiomas.

## Validación pendiente

No se ejecutaron `npm test` ni `npm run typecheck` en esta actualización. Los commits no muestran checks de CI. No se afirma que el módulo compile o que las pruebas pasen. La validación semántica humana permanece en **0/30 idiomas**.
