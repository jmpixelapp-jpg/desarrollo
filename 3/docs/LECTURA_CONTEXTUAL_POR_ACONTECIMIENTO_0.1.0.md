# Lectura contextual por acontecimiento — COMPRENSIÓN-30

**Versión:** 0.1.0  
**Fecha:** 2026-12-04  
**Estado:** implementación integrada; CI pendiente de ejecutar en el commit de entrega  
**Paquete:** `3/`

## Objetivo

Convertir los resultados separados del análisis de un escrito completo en expedientes de lectura contextual por acontecimiento, sin atribuir al motor conocimiento que los analizadores aún no demuestran.

La función `understandMultilingualDocument(snapshot)` ahora publica `readingContext`, construido por `buildMultilingualDocumentReadingContext`.

## Qué reúne cada expediente

- El span del acontecimiento y su posición en el orden de lectura.
- La oración narrativa anterior y posterior como contexto local, sin fusionarlas ni adjudicarles dependencia sintáctica.
- Señales de predicado/acción/habla, temporalidad, negación, modalidad, referencias de participantes y diálogo.
- Formas pronominales y su contexto de oración, manteniendo el antecedente sin resolver.
- Citas delimitadas y hablantes candidatos, sin confirmar atribución.
- Menciones de entidades que coaparecen con el acontecimiento, sin convertir coaparición en agente/paciente ni identidad.
- Relaciones temporales candidatas y fragmentos causales candidatos, conservando estados y evidencias originales.
- Indicadores explícitos de revisión necesaria.

## Contrato de evidencia

Cada span se valida contra el mismo `projectId`, `documentId`, `revision`, texto literal y offsets UTF-16 del snapshot. Se rechazan informes de otra revisión, spans alterados, vínculos a acontecimientos no presentes y relaciones temporales cuyos extremos no coinciden con los candidatos del documento.

El resultado es inmutable y determinista. No altera el manuscrito ni el canon.

## Distinciones obligatorias

1. **Orden de lectura ≠ cronología narrativa.** Los IDs anterior/siguiente indican orden del texto, no cuándo ocurrió algo en la historia.
2. **Coaparición ≠ identidad o papel semántico.** Una mención en la misma oración no confirma quién actuó ni a quién le ocurrió.
3. **Pronombre ≠ antecedente.** Los candidatos permanecen visibles y sujetos a resolución contextual.
4. **Cita ≠ hablante confirmado.** El reporte atribuye solo candidatos explícitos.
5. **Conector causal ≠ causalidad probada.** Los fragmentos preservan orientación no resuelta y requieren análisis/anotación semánticos.
6. **Contexto vecino ≠ dependencia.** La oración anterior/posterior ayuda a leer, pero no crea por sí misma una relación narrativa.

## Límites y aceptación

La nueva capa compone señales previas; no reemplaza el análisis morfológico/sintáctico profundo, la anotación semántica, la revisión nativa ni la evaluación gold. Los tests usan textos originales sintéticos. El estado de aceptación lingüística del proyecto no cambia: permanece en 0/30 idiomas y 0/97 variantes hasta obtener evidencia humana, doble revisión y adjudicación.

## Pruebas

`3/tests/multilingual-document-reading-context.test.mjs` cubre composición de expedientes con diálogo/referencias/entidades, separación entre orden de lectura y tiempo narrativo y exposición de la ruta en los 30 códigos base. La ejecución de CI del commit correspondiente debe registrarse en esta ficha y en la bitácora antes de declarar validación técnica completada.


## Incidencia y corrección de la primera CI

La primera ejecución del workflow Área 3 (#47438607539) falló por una incompatibilidad tipada: el informe de relaciones temporales no declara metadatos de snapshot en su cabecera. La corrección valida cada relación mediante sus evidencias de cue, evento de referencia y evento actual, todas cotejadas con el snapshot. No se relaja el contrato ni se infiere identidad documental desde el informe. La nueva ejecución del commit correctivo queda pendiente.


## Incidencia de fixture de prueba

La primera suite posterior a la corrección tipada pasó Type-check, pero falló una prueba porque el segundo verbo del fixture (“arrived”) no estaba declarado en el lexicón propio de acciones inglesas. El fixture ahora usa “went”, que sí está configurado. La prueba continúa exigiendo dos eventos candidatos observables y mantiene separadas la secuencia de lectura y las relaciones temporales. La nueva ejecución queda pendiente.


## Indexación de escala — 4 de diciembre de 2026

Los candidatos de pronombre, cita y fragmento causal se indexan una sola vez por las oraciones fuente que intersectan; los hablantes se agrupan por índice de oración; entidades y relaciones temporales se indexan por ID de acontecimiento. La localización de spans usa búsqueda binaria en la lista ordenada de oraciones. Se rechazan spans narrativos solapados y candidatos de hablante cuya oración no coincide exactamente. La regresión añade un documento sintético con 300 eventos en orden fuente. La CI para este incremento está pendiente.


## Bloques estructurales del escrito — 2026-12-04

El resultado documental ahora incluye bloques conservadores delimitados por líneas en blanco o separadores Unicode U+2029. Cada expediente por acontecimiento conserva blockId y evidencia completa de su bloque. Los saltos de línea simples no dividen bloques: pueden representar formato, poesía o ajuste de línea. El estado de cada bloque es candidato estructural y no equivale a párrafo, escena o capítulo confirmado. Dos nuevas pruebas verifican ambas reglas. CI del incremento pendiente.


## Corrección del fixture de prueba de bloques

La primera suite del incremento estructural falló porque los textos de prueba contenían los caracteres literales barra invertida+n, no saltos de línea. La implementación de bloques no debe dividir esas secuencias, así que el resultado de un bloque era correcto para la entrada suministrada. Se corrigen los fixtures y sus expectativas para utilizar saltos reales, manteniendo el requisito de que solo una línea en blanco divide bloques. CI del commit correctivo pendiente.


## Validación CI de la versión integrada — 4 de diciembre de 2026

- Commit `11d52474fc9fca7277a5decbfaefaeca18b1f570`.
- Área 3 workflow #47439817460: Type-check/build y 2.661/2.661 pruebas exitosas.
- Área 2→3 workflow #47439817511: suites de Área 2 1.235/1.235, Área 3 2.661/2.661 y 16/16 pruebas reales productor/consumidor, todas sin fallos ni omisiones.
- La integración transversal #47439817538 seguía en ejecución al registrar este documento; no se le atribuye éxito terminal.
- Estos resultados validan contratos, evidencia, ejecución técnica y fixtures del proyecto; no prueban comprensión humana ni aceptación lingüística de 30 idiomas/97 variantes.
