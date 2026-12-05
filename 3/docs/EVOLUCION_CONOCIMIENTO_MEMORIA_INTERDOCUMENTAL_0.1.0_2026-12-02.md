# Evolución interdocumental del conocimiento y la memoria de personajes

Versión: 0.1.0  
Fecha: 2026-12-02  
Ámbito: carpeta 3 — COMPRENSIÓN-30

## Propósito

Consolidar a través de documentos las anotaciones explícitas ya disponibles en las auditorías de conocimiento y memoria. No sustituye esas auditorías ni analiza texto libre por sí solo.

## API

`buildNarrativeCharacterKnowledgeEvolution(input)`

Entradas:
- `work`: inventario de personajes y documentos.
- `continuity`: grupos de identidad con decisiones humanas declaradas.
- `snapshots`: revisiones exactas que respaldan la evidencia.
- `documentOrders`: orden editorial explícito y único por documento.
- `bindings`: relación explícita entre cada personaje documental y grupo de continuidad.
- `knowledgeEvents` y `memoryEvents`: anotaciones originales tipadas por las auditorías existentes.

Salida:
- Tracks separados por grupo de continuidad, dominio (knowledge/memory), ID de elemento y línea temporal.
- Entradas con documento, revisión, orden, evento, fuente, clasificación y evidencia exacta.
- Empates de orden y observaciones ambiguas preservados.

## Salvaguardas

1. No deduce qué sabe o recuerda alguien desde la exposición del narrador.
2. No equipara conocimientos ni recuerdos por similitud de texto: los IDs deben ser compartidos deliberadamente por la anotación.
3. No infiere orden de capítulos desde nombres, IDs, offsets u orden de entrada.
4. No desempata eventos con la misma clave editorial.
5. No infiere olvido por ausencia de mención ni readquisición implícita.
6. No enlaza personajes por nombres; exige bindings dentro de continuidad revisada.
7. La evidencia debe coincidir exactamente con el snapshot y revisión.
8. Los grupos con conflicto de identidad quedan sin binding obligatorio.
9. Las etiquetas de origen son anotaciones, no verificación psicológica independiente.

## Pruebas sintéticas

El archivo `3/tests/narrative-character-knowledge-evolution.test.mjs` usa únicamente frases sintéticas originales. No contiene corpus externo ni datos humanos.

## Limitaciones y estado

- La secuencia depende de órdenes aportados por el proceso editorial.
- La calidad y autenticidad de la revisión humana no se autentica.
- Los eventos ambiguos se conservan como ambiguos.
- La capa no demuestra comprensión humana validada en 30 idiomas.
- Ejecución de pruebas, build y typecheck: pendientes de ejecutar en un entorno del repositorio.


## Integridad de cadenas de procedencia — 2026-12-05

Las rutas declaradas de transmisión se validan ahora como cadenas no vacías de hasta 64 fuentes, con IDs canónicos, sin fuentes repetidas ni ciclos y con coincidencia entre el primer eslabón y la fuente inmediata declarada en `sourceId`. La cadena solo se acepta para relaciones `transmitted`. Esto comprueba consistencia estructural de la procedencia declarada; no autentica fuentes ni demuestra que la información se haya transmitido realmente. Se añadieron regresiones para raíz discordante, ciclo, duplicado e ID malformado.
