# DATA-150 — informes inmutables de recepción humana

## Cambio

El generador de la cola de recepción humana devuelve ahora una estructura profundamente protegida frente a mutaciones ordinarias del consumidor: filas, particiones requeridas, resúmenes por estado/familia/tag/idioma, listas de familias, metadatos de privacidad y gates se congelan antes de publicar el informe.

## Motivo

El informe es una instantánea de auditoría derivada de un preflight. Congelar solo el objeto raíz o cada fila no bastaba: una lista anidada como `requiredPartitions`, o un agregado como `byFamily`, podía modificarse después de la auditoría y dejar una representación contradictoria.

## Verificación

La prueba DATA-150 confirma `Object.isFrozen` en colecciones y agregados anidados y comprueba que las mutaciones directas lanzan `TypeError` en módulos ES estrictos. Se mantienen las pruebas de orden determinista y conciliación exacta de 194 slots/97 tags.

## Límites

La inmutabilidad del objeto no autentica documentos, autores, revisores, derechos ni firmas. Tampoco crea recepción humana ni habilita DATA-30, extracción o COMPRENSIÓN-30. La cola sigue siendo un informe de estado; no sustituye revisión humana competente.
