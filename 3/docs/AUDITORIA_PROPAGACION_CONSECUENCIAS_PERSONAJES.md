# Auditoría de propagación de consecuencias entre personajes

**Versión:** 0.2.0  
**Estado:** módulo implementado; integración con anotaciones upstream pendiente.

## Propósito
Representar cadenas explícitas de repercusiones entre personajes. Una consecuencia que afecta a un personaje puede enlazarse con otra consecuencia que ese personaje provoca o transmite a un tercero. El módulo resume entradas/salidas por personaje, ramificaciones y profundidad de cadenas.

## Modelo de entrada
Cada impacto aporta identificadores estables de impacto, consecuencia, evento fuente, personaje de origen y personaje afectado; línea temporal; clase de efecto (beneficio, perjuicio, cambio de objetivo/creencia/relación, activación, habilitación o bloqueo de acción, cambio de estado); relación directa/indirecta/no clasificada; IDs de impactos progenitores; orden cronológico; estado y evidencia exacta.

La referencia a un impacto progenitor es una relación de propagación anotada por la fuente. El módulo no decide que una consecuencia causó otra.

## Resultados
- Métricas de impactos recibidos y emitidos por personaje.
- Recuento de beneficios, perjuicios, cambios de objetivos, creencias, relaciones y acciones.
- Personajes de origen y destino diferenciados.
- Cadenas, ramificaciones, terminales y profundidad.
- Señales para referencias progenitoras ausentes, saltos de línea temporal, identidad intermedia incompatible, orden temporal posterior inválido, empate temporal indeterminado, ciclos, efectos no clasificados y autoimpactos.

Las cadenas se construyen únicamente con enlaces que mantienen la misma línea temporal, continuidad entre personaje afectado y siguiente personaje de origen, y orden cronológico ascendente. La detección de ciclos se realiza aparte de la validación temporal para no ocultar referencias circulares.

## Validación y límites
Hasta 10.000 impactos y 2.000.000 unidades UTF-16. Valida snapshot/revisión, evidencia literal exacta, IDs, referencias progenitoras, enums, estado y rangos de evidencia no duplicados. Excluye registros ambiguos. Resultados y colecciones se congelan.

## Límites interpretativos
La ausencia de un impacto no demuestra que nadie haya sido afectado. Las cadenas enlazadas no prueban causalidad real ni intención. Los datos de efecto y propagación deben proceder de anotaciones previas verificables. Los ciclos y referencias incompletas requieren revisión humana. No modifica el manuscrito y solo se ejecuta por petición explícita.


## Empates cronológicos — 2026-11-30

Cuando el impacto progenitor y el impacto derivado comparten `chronologyOrder`, el orden es indeterminado. El par no se incorpora a una cadena y genera `impact-parent-chronology-unordered`; no se etiqueta como inversión temporal. Solo un progenitor con orden estrictamente posterior genera `impact-parent-is-not-chronologically-earlier`. La distinción evita convertir ausencia de precedencia en contradicción narrativa.
