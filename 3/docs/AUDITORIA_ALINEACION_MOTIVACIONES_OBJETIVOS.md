# Auditoría de alineación entre motivaciones y objetivos

**Versión:** 0.1.0  
**Estado:** consumidor de enlaces explícitos implementado; productor upstream pendiente.

## Propósito

Contrastar las fases anotadas de una motivación con la fase de un objetivo relacionado. La auditoría no intenta descubrir qué motivación corresponde a qué objetivo: la fuente debe proporcionar el enlace estable `characterId + goalId + motivationId`.

## Reglas

- Se ignoran enlaces marcados como ambiguos.
- Se valida que las evidencias pertenezcan exactamente al snapshot y revisión examinados.
- La motivación de referencia debe tener evidencia situada estrictamente antes de la evidencia del objetivo. Si no existe una referencia anterior, no se compara.
- Se utiliza la referencia anterior más cercana en el orden textual del snapshot, no una cronología diegética inferida.
- Si una motivación anotada como abandonada o cumplida precede a un objetivo que sigue anotado como establecido, perseguido, cuestionado o reanudado, se emite una señal candidata para revisión.
- Los IDs no resueltos y los enlaces entre personajes distintos se notifican sin intentar reparar el enlace.

## Señales

- `motivation-abandoned-goal-still-active`
- `motivation-fulfilled-goal-still-active`
- `motivation-goal-link-unresolved`
- `motivation-goal-character-mismatch`

Las dos primeras no prueban una contradicción. Puede haber subobjetivos, cambios de alcance, ironía, una anotación desfasada o una evolución narrativa válida. Se conservan ambas evidencias y la revisión humana decide.

## Validación de anotaciones

Las fases y estados de objetivos y motivaciones se validan contra los catálogos admitidos. Valores desconocidos o estados fuera de `supported/ambiguous` producen error de entrada; no se descartan silenciosamente como si fueran anotaciones ambiguas.

## Integración editorial

El adaptador `character-motivation-goal-finding-adapter.ts` convierte las cuatro señales conocidas en hallazgos editoriales `candidate/unreviewed`. Conserva los identificadores de personaje, objetivo y motivación, así como las evidencias exactas del snapshot. Las discrepancias de fase se mantienen informativas; un enlace no resuelto tiene severidad menor y un personaje discordante es una señal de continuidad para revisión. Las señales desconocidas o con evidencia ajena al snapshot se omiten y hacen que el resultado sea parcial.

El adaptador implementa también `warnings` y `omissions`, por lo que cumple directamente el contrato de entrada del agregador editorial. El test de integración de Áreas 2–3 ejecuta la auditoría, serializa su informe, lo convierte a hallazgos, vuelve a serializar y lo agrega al lote editorial. Verifica la procedencia de las evidencias y que el manuscrito no se modifique.

## Límites e integración

El módulo consume tipos de objetivo y motivación ya anotados; no extrae entidades, estados ni relaciones del texto. La comparación temporal usa offsets estrictos del snapshot como orden de aparición, que puede diferir de la cronología narrativa. La integración con el productor upstream de Carpeta 2 continúa pendiente. No se activa una nueva capability de runtime ni se modifica el manuscrito.
