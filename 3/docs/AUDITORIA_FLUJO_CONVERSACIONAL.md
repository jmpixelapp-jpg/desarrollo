# Auditoría del flujo conversacional

**Versión:** 0.1.0  
**Estado:** consumidor de anotaciones conversacionales; integración upstream pendiente.

## Propósito

Complementa las auditorías estructurales de turnos. Revisa patrones que pueden volver una conversación excesivamente expositiva, reiterativa o abrupta, pero exige que la fuente aporte etiquetas explícitas. No intenta resolver esas cuestiones mediante intuiciones léxicas.

## Contrato de entrada

Cada turno incluye ID, hablante, escena, orden, estado supported/ambiguous, función conversacional y evidencia exacta. Opcionalmente incorpora destinatario, tema normalizado, IDs estables de información, estado previo de conocimiento y clasificación del cambio de tema.

Funciones admitidas: answer, disclosure, exposition, reaction, characterization, decision, transition, repetition, other, unknown.

## Señales

- **known-information-repeated:** un turno menciona información identificada que el destinatario ya conoce según la anotación explícita.
- **exposition-concentration:** secuencia de turnos etiquetados como exposición que alcanza tres turnos consecutivos por defecto.
- **unmarked-topic-shift:** cambio de topicId que la fuente clasifica explícitamente como no marcado.
- **consecutive-repetition-functions:** secuencia de turnos etiquetados como repetición que alcanza tres turnos consecutivos por defecto.

Los umbrales de secuencia son configurables entre 2 y 100. Las señales incluyen IDs y evidencias exactas de los turnos implicados.

## Validación

Máximo 10.000 turnos y 2.000.000 unidades UTF-16 de texto. Valida snapshot/revisión, evidencia literal, offsets UTF-16, IDs, enums, conocimiento, participantes y duplicados. Si se aporta conocimiento del destinatario, exige también su identidad explícita. Excluye anotaciones ambiguas. Resultados deterministas e inmutables; manuscrito intacto.

## Límites

No infiere tema, intención, conocimiento, función, exposición ni naturalidad. Repetir información conocida puede ser recordatorio, énfasis, ironía o estrategia; exposición concentrada puede ser necesaria; un cambio de tema puede ser deliberado; una repetición puede cumplir función dramática. La calidad depende de las anotaciones upstream. No mide pertinencia semántica ni decide si una conversación avanza.

## Integración pendiente

Carpeta 2 aún no exporta un contrato tipado completo de turnos con funciones conversacionales, temas, conocimiento de destinatarios y transiciones. Este módulo no activa una capability del adaptador y solo puede ejecutarse tras una solicitud explícita del usuario.


## Cobertura de pruebas

Se añadieron 14 pruebas definidas para conocimiento previo, funciones conversacionales, secuencias, cambios de tema, escenas, validación, límites e inmutabilidad. Recuento acumulado documentado para Carpeta 3: **248 pruebas definidas**. La ejecución integral continúa pendiente.
