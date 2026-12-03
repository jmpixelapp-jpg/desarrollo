# Integridad de identificadores de fuentes de adjudicación gold

Versión: 0.1.1  
Área: COMPRENSIÓN-30

## Cambio

La validación de adjudicación ahora rechaza una colección de anotaciones fuente que contenga identificadores repetidos (source-annotation-ids-not-unique). Antes, la construcción de un mapa por identificador podía conservar silenciosamente la última fila y ocultar la ambigüedad de procedencia.

## Garantías

- No se selecciona automáticamente una fila cuando dos filas comparten identificador.
- La adjudicación queda inválida y no produce evaluationGold.
- Las anotaciones fuente deben coincidir exactamente con el span UTF-16 de la adjudicación; no se permite adjudicar sobre un fragmento distinto al que sustentó los juicios.
- Se mantienen las comprobaciones existentes de independencia entre anotadores, alcance y aprobación de guía.
- La comprobación no acredita la independencia real de las personas: verifica referencias distintas en los datos recibidos.

## Validación

Se añaden pruebas sintéticas para dos riesgos de trazabilidad: dos filas que comparten annotationId y fuentes cuyos spans no coinciden con el span adjudicado. La prueba comprueba el error explícito y la ausencia de salida gold. La ejecución de la suite y CI deben verificarse por separado; añadir una prueba no equivale a ejecutarla.
