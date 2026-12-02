# Cobertura técnica del puente entre pronombres y diálogo — COMPRENSIÓN-30

Fecha: 2026-12-02

## Cambio

Se añadió `tests/narrative-pronoun-dialogue-bridge.multilingual.test.mjs`. Genera fixtures estructurales sintéticos para los 30 códigos de idioma y verifica dos enlaces por caso:

- rol `speaker`: compara el candidato con el `speakerId` declarado por una anotación upstream de diálogo;
- rol `addressee`: compara el candidato con el `recipientId` declarado por esa anotación.

También verifica que el puente conserva `resolutionStatus: not-confirmed`. La coincidencia se limita a que la evidencia del pronombre está contenida en el turno anotado y a que el ID del candidato coincide con el participante declarado.

## Límites

Los fragmentos son marcadores inventados, no pronombres auténticos, frases ni datos lingüísticos. Los IDs de hablante y destinatario son etiquetas de prueba, no inferencias del motor.

La prueba no evalúa identificación real de turnos, comprensión de pronombres, gramática, deixis, correferencia ni si la anotación upstream de hablante/destinatario es correcta. La co-localización de una referencia dentro de un turno no demuestra por sí sola quién pronuncia el pronombre. Un único candidato que coincide con el ID del participante sigue siendo candidato, no resolución confirmada.

Esta cobertura técnica no es validación semántica ni humana. La validación humana permanece en **0/30 idiomas**.

## Ejecución

El archivo se incluye en el patrón `tests/*.test.mjs` del script `npm test`. No se ha ejecutado en esta actualización; resultado pendiente.
