# Optimización de analizadores de formas verbales y modalidad

**Fecha:** 2026-12-02  
**Área:** COMPRENSIÓN-30  
**Módulos:** `multilingual-verbal-form-candidates.ts`, `multilingual-modality-candidates.ts`

## Motivo
Ambos analizadores inspeccionaban el carácter anterior mediante `Array.from(text.slice(0, offset))` para cada coincidencia. En documentos con muchas coincidencias esto recorría y materializaba repetidamente prefijos completos. La modalidad repetía el patrón también al construir el contexto de cada candidato.

## Cambios
- Se añadieron lectores de punto de código adyacente (`codePointBefore`, `codePointAt`) con coste constante, preservando offsets UTF-16.
- Los límites de palabra ya no recorren el prefijo completo en cada coincidencia.
- La modalidad incorpora límite de 2.000.000 unidades UTF-16.
- Ambos módulos validan IDs canónicos, longitud máxima de IDs y códigos de idioma mediante `Object.hasOwn`, evitando claves heredadas del prototipo.
- Se mantienen las etiquetas prudentes: `surface-form-candidate-not-predicate` y `lexical-candidate`. No se infieren predicados ni fuerza modal.

## Regresiones añadidas
- Offset UTF-16 exacto después de un carácter astral (emoji).
- Rechazo de documentos sobredimensionados.
- Rechazo de IDs con espacios exteriores.
- Rechazo de claves heredadas como `toString` como código de idioma.

## Limitaciones
La optimización elimina recorridos repetidos del prefijo para límites Unicode; no convierte inventarios superficiales en analizadores morfológicos completos. Siguen pendientes flexión productiva, lematización, desambiguación contextual, alcance modal, identificación de predicados y evaluación con corpus humanos. Los fixtures sintéticos no demuestran comprensión validada de 30 idiomas.

## Validación
Código y tests publicados en commits separados. La CI remota debe aprobar typecheck/build y las suites antes de considerar cerrada esta tanda.

## Ajuste adicional: fragmentos de cláusula

El generador de hipótesis de fragmentos recorría todos los conectores por cada unidad ortográfica, con coste proporcional a unidades × conectores. Ahora ambas listas, ordenadas por offset de origen, se recorren con un cursor monótono: cada conector se examina una sola vez para asignarlo a su unidad. Se añadió una prueba con 300 unidades y 300 conectores, verificando spans y ausencia de fuga entre unidades. Este módulo sigue produciendo hipótesis de fragmentos, no cláusulas parseadas.


## Índice de contención para pronombres y turnos de diálogo

El puente pronombre-diálogo antes comparaba cada referencia con todos los turnos mediante un filtro lineal, con coste potencial O(referencias × turnos) (límites de entrada: 50.000 × 10.000). Se incorporó un árbol de intervalos centrado para consultar los turnos que contienen un span pronominal; se preserva el orden original de turnos en la salida. El índice solo determina contención textual de spans: no confirma quién pronuncia el pronombre ni resuelve identidad. Se añadió una regresión de 1.200 turnos y 1.200 referencias.


## Índice de menciones por oración para enlaces evento-entidad

El enlazador de entidades repetía una búsqueda lineal de oración por cada mención y luego comparaba cada evento con la lista completa de menciones. Ahora ordena las oraciones una vez, localiza la oración de cada mención mediante búsqueda binaria y agrupa las menciones por índice de oración. Cada evento consulta únicamente su grupo, conservando el orden original de las menciones y los criterios conservadores de coaparición. Se añadió una prueba de estrés con 600 oraciones y menciones. No se asignan roles semánticos ni se confirma causalidad o correferencia.


## Indexación de enlaces verbo-fragmento y verbo-marco

Se eliminaron dos cruces completos adicionales. El enlazador verbo-fragmento ordena los candidatos verbales y localiza por búsqueda binaria los que comienzan dentro de cada fragmento, verificando después la contención exacta. El puente verbo-marco usa un árbol de intervalos para recuperar únicamente candidatos que se solapan con cada predicado anotado. Se preservan todas las coincidencias solapadas, sin forzar asignación única ni convertir co-localización en función gramatical. Pruebas de estrés: 400 oraciones con hipótesis fragmentarias y 500 anotaciones predicativas.


## Indexación de alcances proposicionales para enlazar operadores

El enlazador de pistas proposicionales comparaba cada candidato léxico con todos los alcances anotados. Se sustituyó ese cruce por un árbol de intervalos centrado sobre los alcances explícitos. Cada pista consulta solo los tramos que se solapan y después conserva la clasificación exacta (contenido o cruce de límite), el orden original de los alcances y la posibilidad de enlazar una pista a varios alcances solapados. Se añadió una prueba de estrés con 800 proposiciones y 800 pistas de negación. El índice acelera la asociación geométrica: no crea proposiciones, no resuelve alcance sintáctico ni interpreta polaridad o modalidad.


## Índice de coincidencias exactas entre eventos y dependencias

El puente de participantes comparaba cada enlace evento-entidad con todas las anotaciones de dependencia, aunque la unión solo es válida por la combinación exacta de entityId y evidencia de mención. Ahora indexa las dependencias por entityId, proyecto, documento, revisión, offsets y excerpt; cada enlace narrativo consulta únicamente su cubeta. Se conserva el comportamiento cuando hay cero, una o varias coincidencias disponibles, incluida la exclusión de dependencias ya consumidas. Prueba de estrés: 1.200 menciones/eventos y 1.200 dependencias con correspondencia exacta. La mejora acelera una unión de anotaciones, no infiere participación semántica ni resuelve correferencia.
