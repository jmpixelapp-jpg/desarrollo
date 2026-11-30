# Auditoría de progresión de motivaciones de personajes

**Versión:** 0.2.0  
**Estado:** consumidor de fases narrativas explícitas implementado; productor e integración upstream pendientes.

## Propósito

Organizar referencias ya identificadas a motivaciones u objetivos de personajes y señalar transiciones que merecen revisión editorial. No vuelve a extraer personajes, objetivos, acciones, emociones ni relaciones.

## Contrato de entrada

Cada referencia incluye:
- `characterId`: identidad estable de personaje resuelta por la fuente.
- `motivationId`: identidad estable de la motivación/objetivo.
- `status`: supported o ambiguous.
- `phase`: initial, reaffirmed, challenged, changed, abandoned, fulfilled o unknown.
- `evidence`: extracto y offsets exactos del mismo proyecto, documento y revisión.

Las fases son etiquetas de origen. Carpeta 3 no deduce que una frase implique cambio de motivación ni asigna identidades.

## Resultado

`auditCharacterMotivationProgression` agrupa por pareja personaje/motivación, ordena por aparición en el manuscrito y crea señales de revisión cuando una referencia posterior está etiquetada como challenged, changed, abandoned, fulfilled o unknown. Conserva las dos evidencias que permiten comparar la transición. Excluye referencias ambiguas y valida duplicados, IDs, fases, offsets y presupuesto máximo de 10.000 referencias.

## Interpretación segura

Una motivación que cambia, se abandona o se cumple puede representar evolución deliberada, sacrificio, aprendizaje, fracaso o cierre satisfactorio. La señal solicita revisar el arco; no declara incoherencia, contradicción ni falta de desarrollo.

La ausencia de una referencia posterior tampoco prueba que el personaje haya olvidado su objetivo. Para juzgar consistencia se necesita el contexto completo del arco, cronología, decisiones, consecuencias y revisión humana.

## Integración pendiente

La API pública actual de Carpeta 2 ofrece catálogo y menciones nominales de entidades, pero no un contrato tipado de motivaciones de personaje con fases y evidencias enlazadas. Este módulo define un consumidor futuro; no se declara integración extremo a extremo ni se activa una capability nueva.


## Integridad de referencias — versión 0.2.0

La unicidad de la combinación `characterId/motivationId/evidence.start/evidence.end` se comprueba antes de excluir referencias ambiguas. Una mención ambigua sigue fuera del análisis de progresión, pero no puede ocultar una referencia duplicada del mismo fragmento para esa motivación. Se mantienen las identidades y fases aportadas por la fuente; la secuencia se ordena por offsets exactos del snapshot y no pretende representar una cronología diegética.
