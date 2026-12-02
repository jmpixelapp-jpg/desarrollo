# Compilación narrativa multi-documento — COMPRENSIÓN-30

Fecha: 2026-12-02

## Objetivo

Añadir una capa de compilación de informes de contexto por documento para formar una vista estructural de una obra compuesta por capítulos, anexos u otros documentos.

## API

`buildNarrativeWorkContext({ snapshots, reports })`

- `snapshots`: inventario explícito de documentos, texto, idioma y revisión.
- `reports`: informes `NarrativeStorylineContextReport`, uno por documento con eventos.

## Contenido consolidado

- Inventario documental ordenado por ID, con revisión, idioma, título y eventos vinculados.
- Eventos y sus evidencias.
- Relaciones temporales, causales y correlaciones en colecciones distintas.
- Impactos de personajes.
- Índice de personajes con IDs aislados por documento y revisión.

## Controles de integridad

- Todos los snapshots deben pertenecer al mismo proyecto.
- Un único snapshot por documentId en cada compilación; revisiones alternativas no se mezclan.
- Cada informe debe cubrir exactamente un documento.
- Cada evento, relación e impacto debe conservar evidencia que coincida exactamente con el texto y revisión inventariados.
- IDs de eventos, relaciones, enlaces causales e impactos deben ser únicos en el conjunto compilado.
- No se aceptan enlaces temporales ni causales que crucen documentos en esta versión.
- Los documentos del inventario sin informe de eventos permanecen visibles con lista de eventos vacía.

## Límites deliberados

Esta versión no deduce el orden de capítulos, no fusiona personajes por coincidencia de ID, no crea continuidad temporal o causal entre documentos y no interpreta que un documento sin eventos carezca de contenido narrativo. Las identidades se aíslan como `documentId@revision::characterId` y se etiquetan `not-cross-document-verified`.

La futura resolución de personajes entre capítulos deberá requerir relaciones explícitas con evidencia de ambos documentos, estado de revisión y trazabilidad de las decisiones; no se añadirá por coincidencia textual ni por reutilización de IDs.

## Pruebas

Se añaden ocho grupos de pruebas sintéticas:
1. Compilación de varios capítulos y conservación de documentos sin eventos.
2. Aislamiento de IDs de personaje entre capítulos.
3. Rechazo de revisiones duplicadas y proyectos incompatibles.
4. Rechazo de evidencia que no coincide con el snapshot exacto.
5. Rechazo de colisiones de eventId entre documentos.
6. Orden determinista del inventario independiente del orden de entrada.
7. Rechazo de enlaces causales entre documentos.
8. Rechazo de referencias de personaje a impactos pertenecientes a otro documento.

Los fixtures son datos artificiales de estructura, no corpus ni anotaciones lingüísticas humanas.

## Estado de validación

No se ejecutaron build, typecheck ni pruebas. La integración está publicada, pero no se declara compilación correcta. Validación humana de comprensión: 0/30 idiomas.

## Siguiente trabajo

Definir un contrato de continuidad entre documentos que exija pares de evidencias documentales, identidades explícitas revisadas y una procedencia verificable, sin convertir semejanzas o coincidencias de nombres en correferencia automática.
