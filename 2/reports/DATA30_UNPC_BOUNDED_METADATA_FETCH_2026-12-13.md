# DATA-30 — límite efectivo de memoria en descubrimiento UNPC

Fecha: 2026-12-13  
Rama: `data30/tatoeba-freshness-guard-20261213`  
PR: [#779](https://github.com/jmpixelapp-jpg/desarrollo/pull/779)

## Riesgo corregido

El descubridor del corpus paralelo de Naciones Unidas ya imponía un máximo de 8 MiB al HTML, pero lo comprobaba después de llamar a `response.text()`. Eso limitaba el tamaño aceptado, pero no el tamaño que podía leerse y almacenarse temporalmente antes del rechazo. Una respuesta anormalmente grande podía consumir memoria por encima del límite declarado.

## Implementación

En `2/scripts/discover-un-parallel-corpus.mjs`:

- Si el servidor anuncia un `Content-Length` numérico superior a 8 MiB, se rechaza antes de leer el cuerpo.
- Con respuestas Fetch que exponen un stream, se contabilizan los bytes recibidos y se cancela el lector en cuanto se supera el límite.
- La decodificación UTF-8 es estricta: secuencias inválidas no se convierten silenciosamente en texto de metadatos.
- Se mantiene una ruta acotada para adaptadores de prueba que solo exponen `text()`, con comprobación inmediata posterior.

## Pruebas añadidas

En `2/tests/discover-un-parallel-corpus.test.mjs`:

1. Un `Content-Length` excesivo debe fallar sin invocar `text()`.
2. Un stream que excede 8 MiB debe ser cancelado y rechazado.

## Alcance y evidencia

- Archivos modificados: solo bajo `2/`.
- No se descargaron archivos TEI ni se leyó texto del corpus.
- No se incorporaron documentos al entrenamiento.
- Los tests se añadieron, pero todavía no se dispone de una ejecución confirmada de la suite completa en CI para estos commits.
- No se declara una mejora de cobertura, entrenamiento ni calidad lingüística a partir de este endurecimiento.

Commits:
- `f90bf9841d70d5b7924e930e88cbfb74a6d72c0e` — lectura acotada del HTML durante streaming.
- `c9c68e2ed5ea16cc544084ffa1830b32a9371d65` — pruebas del límite de lectura.
