# Límite de cadenas de transmisión de conocimiento

**COMPRENSIÓN-30 · 2026-12-05**

El auditor de progresión de conocimiento acepta cadenas de fuentes declaradas con un mínimo de dos elementos y ahora limita su longitud a 32 fuentes. El límite evita entradas desproporcionadas y mantiene acotada la validación de identificadores y la copia de la cadena en los informes.

- Constante contractual: `MAX_CHARACTER_KNOWLEDGE_SOURCE_CHAIN_LENGTH = 32`.
- El exceso se rechaza con `RangeError`; no se trunca ni se reescribe la cadena.
- Se conserva la validación de fuente inmediata, unicidad y ausencia de ciclos.
- La cadena sigue siendo procedencia declarada por la fuente narrativa: no acredita que cada eslabón sea verdadero ni que la transmisión ocurriera.
- Regresión sintética: cadena de 33 fuentes rechazada; cadenas válidas y ciclos continúan cubiertos.
- No se leen ni procesan corpus externos.

La CI del commit resultante debe confirmar type-check, build y suite antes de considerar validado el incremento.


## Optimización del cotejo de cronología de fuentes

El auditor prepara una sola vez el resumen de primera adquisición por grupo (personaje, elemento de conocimiento y línea temporal). El cotejo posterior de cada receptor consulta ese resumen en un mapa, evitando filtrar y recorrer repetidamente el historial del emisor. El recorrido de esta fase pasa de trabajo potencialmente cuadrático por grupo de fuente a trabajo lineal respecto de los eventos indexados, más las consultas de receptores. Se conserva el comportamiento: si el emisor tiene una adquisición anterior o empatada, no se marca; si su primera adquisición es posterior, se marca, incluso cuando hay varias adquisiciones empatadas en ese orden futuro. Una regresión específica protege este último caso.
