# Auditoría de exposición narrativa y equilibrio de escena

**Versión:** 0.1.0  
**Estado:** consumidor de bloques segmentados; integración upstream pendiente.

## Propósito

Medir cómo se distribuyen narración y diálogo dentro de escenas y localizar información que una fuente ya identificó explícitamente tanto en narración como en diálogo. El módulo no decide si una escena está bien escrita ni recomienda convertir narración en diálogo o viceversa.

## Entrada

Cada bloque requiere blockId, sceneId, blockOrder, mode (narration/dialogue), status (supported/ambiguous) y evidencia literal. Puede incluir informationIds estables aportados por una fuente narrativa para señalar la misma pieza de información en bloques distintos.

## Métricas y señales

- **Distribución por escena:** palabras de narración, palabras de diálogo, total, proporciones y número de bloques.
- **information-repeated-across-narration-and-dialogue:** el mismo informationId aparece al menos una vez en cada modo dentro de la misma escena. La señal conserva los bloques y las evidencias implicadas.
- **narration-dominates-scene:** narración alcanza la proporción configurada (0.85 por defecto), con mínimo de 100 palabras por escena.
- **dialogue-dominates-scene:** diálogo alcanza la proporción configurada (0.85 por defecto), con el mismo mínimo.

Las proporciones y el mínimo de palabras son configurables. Las proporciones deben ser mayores que 0.5 y hasta 1; el mínimo debe estar entre 1 y 100.000.

## Validación y seguridad

Máximo 10.000 bloques y 2.000.000 unidades UTF-16. Valida snapshot y revisión, offsets UTF-16, excerpt exacto, IDs, modos, estados y duplicados. Excluye bloques ambiguos de métricas y señales. Orden determinista y salida inmutable. Nunca modifica el manuscrito.

## Límites interpretativos

Una escena con predominio narrativo o dialogado no es necesariamente defectuosa: depende del género, la intención, la voz y la función de la escena. Repetir información puede ser recapitulación, énfasis, perspectiva o ironía. Los IDs no permiten descubrir paráfrasis ni equivalencia semántica; solo comparan información previamente identificada por la fuente. No evalúa calidad descriptiva, contexto faltante, naturalidad ni ritmo estético.

## Integración pendiente

Carpeta 2 debe aportar segmentación tipada de bloques narrativos/dialogados e IDs de información compartida. Este módulo no crea otra extracción primaria ni anuncia una capability nueva del adaptador. Solo se ejecutará por petición explícita del usuario.
