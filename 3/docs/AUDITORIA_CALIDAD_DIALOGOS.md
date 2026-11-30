# Auditoría de calidad estructural de diálogos

**Versión:** 0.1.0  
**Estado:** heurísticas estructurales/ léxicas sobre turnos ya segmentados; integración upstream pendiente.

## Alcance

`auditDialogueQuality` recibe intervenciones con ID, personaje hablante, escena, orden de turno, clasificación supported/ambiguous, tipo question/answer/statement/other y evidencia literal. La fuente puede enlazar explícitamente una respuesta a una pregunta.

## Señales producidas

- Repetición exacta tras normalizar mayúsculas, puntuación y espacios: puede ser énfasis, cita o recurso deliberado, no prueba de redundancia.
- Monólogo que supera un umbral configurable (80 palabras por defecto): métrica de revisión, no defecto automático.
- Pregunta sin respuesta explícitamente enlazada posterior en la misma escena: puede ser deliberadamente abierta o responderse fuera del lote.
- Posible similitud léxica entre voces: comparación Jaccard de vocabulario de contenido por personaje, solo con al menos 40 tokens por voz y ocho términos distintos. Umbral configurable, 0.8 por defecto.

## Validación y seguridad

Máximo 10.000 intervenciones y 2.000.000 unidades UTF-16 de texto; valida IDs, escenas, turnos, enums, offsets UTF-16, snapshot y extractos exactos. Excluye intervenciones ambiguas. Resultado ordenado, congelado y no muta el manuscrito.

## Límites

No determina si un diálogo es natural, convincente, emocional o pertinente. La repetición no equivale a redundancia; longitud no equivale a exposición excesiva; pregunta sin respuesta en una escena no prueba cabo suelto. La similitud léxica no es una huella estilística completa: no mide sintaxis, pragmática, registro, ritmo ni intención. Los resultados son señales heurísticas que requieren revisión humana.

## Integración pendiente

Carpeta 2 todavía no ofrece un productor tipado de turnos conversacionales con escena, hablante, orden y enlaces de respuesta. Este módulo consume anotaciones existentes y no activa por sí mismo una capability del adaptador. Se añadieron 15 pruebas definidas; el recuento acumulado de Carpeta 3 es 234, con ejecución integral pendiente.
