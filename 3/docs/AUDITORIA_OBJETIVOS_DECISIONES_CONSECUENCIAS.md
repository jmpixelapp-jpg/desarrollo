# Auditoría cruzada de objetivos, decisiones y consecuencias

**Versión:** 0.4.0  
**Estado:** módulo implementado; integración con las fuentes upstream pendiente.

## Propósito

Cruzar tres conjuntos de anotaciones que ya existen en el flujo narrativo: objetivos/motivaciones, decisiones y consecuencias. Esta auditoría complementa los módulos de motivación y acción: no vuelve a detectar objetivos, acciones ni causalidad. Verifica la coherencia de los enlaces declarados entre ellos.

## Entradas y relaciones

- **Objetivos:** identidad de personaje y línea temporal, fase (establecido, perseguido, cuestionado, cambiado, cumplido, abandonado, pausado, reanudado o desconocido), expectativa de resultado y evidencia.
- **Decisiones:** personaje, objetivo opcional, alineación anotada (apoya, contradice, abandona, no relacionada o desconocida), consecuencias enlazadas y si se esperaba una consecuencia.
- **Consecuencias:** personaje, decisiones de origen enlazadas, objetivo opcional y efecto anotado (avanza, bloquea, cambia, no relacionado o desconocido).

Los enlaces se validan en ambas direcciones: una decisión debe mencionar la consecuencia y la consecuencia debe referenciar la decisión. Se comprueba identidad del personaje, línea temporal y orden cronológico. Para respaldar un objetivo cumplido o un resultado esperado, la consecuencia debe estar enlazada al objetivo, pertenecer al mismo personaje y línea temporal, tener efecto `advances-goal` y aparecer en un orden estrictamente posterior. Un empate se informa como orden indeterminado.

## Señales

- Decisión anotada como contraria o de abandono respecto del objetivo declarado.
- Decisión sin consecuencia esperada bajo cobertura completa.
- Consecuencia sin decisión enlazada.
- Consecuencia enlazada a otro personaje.
- Objetivo marcado cumplido sin resultado positivo posterior enlazado (solo cuentan consecuencias anotadas como `advances-goal`).
- Resultado positivo y objetivo con el mismo `chronologyOrder`: orden indeterminado, sin asumir precedencia.
- Resultado esperado ausente bajo cobertura completa.
- Referencias cruzadas inexistentes o inconsistentes.
- Consecuencia anterior a la decisión que supuestamente la origina.
- Decisión y consecuencia con el mismo `chronologyOrder`: orden indeterminado; no se acepta como precedencia válida ni se degrada a referencia sin resolver.

Las señales no equivalen a errores. Una decisión contradictoria puede revelar conflicto interno, estrategia, engaño o cambio de objetivo. El resultado puede ser deliberadamente indirecto o no estar anotado.

## Validación y límites

Máximo conjunto combinado de 10.000 elementos y 2.000.000 unidades UTF-16. Valida IDs, enums, evidencia exacta, revisión del snapshot, rangos únicos, enlaces, arrays y cronología. Excluye elementos ambiguos. Devuelve resultados congelados y no modifica el manuscrito.

La integración requiere mapear los IDs estables de Carpeta 2 y las referencias de acciones/motivaciones del anfitrión. No debe crearse una segunda extracción de estas entidades.


## Resumen explícito de fases

Cada combinación personaje/línea temporal informa conteos separados para objetivos establecidos, perseguidos, cuestionados, modificados, cumplidos, abandonados, pausados, reanudados y desconocidos. En particular, `paused` no se fusiona con abandono, `changed` no se interpreta como cumplimiento y `unknown` permanece como estado indeterminado. Los conteos reflejan las fases anotadas por la fuente y no una inferencia del auditor.


## Orden entre decisión y consecuencia — versión 0.4.0

La relación bidireccional solo se considera cronológicamente válida cuando `decision.chronologyOrder < consequence.chronologyOrder`. Si ambos valores son iguales y el enlace es recíproco, se emite `decision-consequence-chronology-unordered` con ambas evidencias. No se considera el enlace válido, pero tampoco se etiqueta como referencia rota: la limitación es exclusivamente la falta de orden temporal.

Si la consecuencia aparece antes que la decisión, se conserva la señal `decision-consequence-order-inconsistent`. El adaptador editorial presenta el empate como candidato informativo de continuidad temporal. Los identificadores, la posición textual y el orden de entrada no se usan para desempatar.
