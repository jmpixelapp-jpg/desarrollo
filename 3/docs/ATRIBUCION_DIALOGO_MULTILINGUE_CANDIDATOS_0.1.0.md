# Candidatos de atribución de diálogo multilingüe

**Módulo:** \`multilingual-dialogue-attribution-candidates.ts\`  
**Versión:** 0.1.0

La función \`scanMultilingualDialogueAttributionCandidates\` combina candidatos de cita con un inventario inicial de verbos de habla para cada uno de los 30 códigos de idioma. Solo considera coincidencias externas a la cita, dentro de la misma unidad ortográfica y a una distancia máxima acotada.

Cada hallazgo conserva el tramo del verbo y el contexto completo de su unidad. El resultado distingue señal anterior o posterior a la cita, pero no asigna el hablante ni demuestra que la cita sea habla literal. Los homógrafos, el discurso indirecto, las citas anidadas y las variantes regionales pueden producir omisiones o falsos candidatos.

La función queda integrada en \`understandMultilingualDocument\` y exportada desde \`src/index.ts\`. Las pruebas cubren español, inglés, chino y japonés, separación entre citas y otras oraciones, procedencia exacta de spans, abstención cuando no hay verbo de habla y una muestra por cada uno de los 30 códigos.

Estas pruebas usan fixtures sintéticos. La precisión por idioma requiere escritos elegibles y revisión nativa independiente.
