# DATA-251 — reducción del tiempo de adquisición Wikidata

**Fecha:** 2026-12-08  
**Objetivo:** evitar que los dos recolectores WDQS mantengan la fase de adquisición bloqueada durante largos períodos sin resultados verificables.

## Lexemes CC0

Se cambió la adquisición secuencial de 30 idiomas a dos workers concurrentes. Cada idioma sigue escribiendo un shard independiente, el manifiesto se persiste mediante una cola serializada y los fallos quedan asociados al código de idioma sin detener el resto de la adquisición.

Límites de red:
- timeout por consulta: 25 segundos;
- máximo de tres intentos;
- backoff acotado y sin esperas de minutos;
- hasta dos consultas activas en paralelo.

Se conserva la selección de hasta 300 entradas léxicas distintas por idioma, el límite de 1.500 filas y el registro de entradas únicas por partición. Los shards se escriben en JSONL con separadores de línea reales. El grupo de concurrencia de GitHub Actions cambió a v2 para no quedar detrás de una ejecución WDQS antigua.

Nueva ejecución: [47983824617](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47983824617). La comprobación sintáctica pasó y la adquisición ya está en curso; el artefacto y la diversidad mejorada todavía no están verificados.

## Etiquetas BCP-47 exactas

Se redujo el límite de cada consulta a tres intentos y 20 segundos por intento, con backoff acotado. Se cambió el grupo de concurrencia a v4 para liberar la adquisición optimizada de la consulta anterior.

Nueva ejecución: [47983870629](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47983870629), pendiente de runner al documentar. La ejecución anterior [47982561125](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47982561125) seguía activa y no había publicado el artefacto.

## Entrenamiento conjunto

La suite completa del workflow [47983525382](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47983525382) terminó correctamente y el job avanzó a la espera de los cinco artefactos base. El entrenamiento no ha comenzado mientras faltan Lexemes y etiquetas exactas.

## Límites

- Los límites nuevos reducen el tiempo máximo de cada petición, pero un idioma puede quedar sin datos si WDQS no responde dentro de los intentos; ese caso debe quedar visible en `manifest.errors`.
- La concurrencia está limitada a dos para no intensificar la presión sobre Wikidata Query Service.
- No se considera cubierta una lengua sin filas reales.
- No se infieren las 97 variantes desde los códigos base.

### Equidad de muestreo por tag exacto

Se eliminó el límite global compartido que podía dejar sin filas a variantes regionales cuando una etiqueta base consumía primero el cupo de resultados. Ahora cada tag BCP-47 tiene su propia subconsulta SPARQL con límite de diez etiquetas, unidas mediante `UNION`. Esto garantiza un presupuesto independiente por tag consultado; no garantiza que Wikidata tenga datos para todos ellos.

- Prueba actualizada: valida un subquery y límite por tag y los `UNION` esperados.
- Nueva ejecución de exact-tag tras el cambio: [47984090666](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47984090666), pendiente de runner al documentar.

### Verificación de la adquisición por subconsultas

La ejecución [47984103502](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47984103502) ya superó la suite de tests y está ejecutando la consulta exact-tag con el grupo de concurrencia v5. La validación de artefacto y la cobertura real por tag quedan pendientes hasta que termine.
