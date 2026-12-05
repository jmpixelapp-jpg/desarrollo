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
