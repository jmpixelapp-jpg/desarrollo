# DATA-141 — aceptación de UTF-32LE/BE en el adaptador canónico de Área 2

**Fecha:** 3 de diciembre de 2026  
**Área modificada:** únicamente `2/`  
**Rama:** `area2/data141-utf32-canonical-document-input-20261203`

## Hallazgo

El lector TXT/Markdown de Área 1 ya declara soporte para UTF-32LE y UTF-32BE, con o sin BOM cuando la codificación se declara explícitamente, y genera un mapa de offsets de bytes a UTF-16. El adaptador de documento canónico de Área 2 todavía limitaba el contrato a UTF-8, UTF-16LE/BE y Windows-1252; por ello rechazaba un modelo que el lector ya podía producir.

## Implementación en Área 2

En `src/canonical-document-adapter.ts`:

- Se incorporan `utf-32le` y `utf-32be` al tipo de codificación del mapa y a los metadatos de origen.
- Se aceptan sus etiquetas BOM correspondientes.
- Se valida longitud BOM de cuatro bytes para UTF-32; UTF-8 sigue usando tres, UTF-16 dos y `none` cero.
- Para cada checkpoint UTF-32 se valida el offset exacto esperado (cuatro bytes por scalar Unicode), contando el tramo UTF-16 nuevo de forma lineal y respetando pares sustitutos.
- Se mantienen las validaciones existentes de longitudes, monotonicidad de checkpoints, cobertura byte↔UTF-16, límites de intervalo y prohibición de dividir pares sustitutos.
- El adaptador conserva el texto y los metadatos; no vuelve a decodificar ni modifica los bytes/texto recibidos.

## Regresiones

`tests/canonical-document-adapter.test.mjs` añade:

- UTF-32LE y UTF-32BE con BOM de cuatro bytes.
- UTF-32LE y UTF-32BE sin BOM, representando que el lector recibió la codificación explícitamente declarada.
- Texto `A😀ñ`: tres puntos de código, cuatro unidades UTF-16, longitud binaria calculada a cuatro bytes por scalar.
- Comprobación de conservación literal del texto, encoding, BOM y longitud.
- Rechazo de un mapa UTF-32 que declara incorrectamente un BOM de dos bytes.
- Rechazo de un checkpoint UTF-32 desalineado (un byte extra respecto al scalar correspondiente).
- Rechazo de un checkpoint que intente dividir el par sustituto de `😀` entre dos unidades UTF-16.

Comandos para CI/local:

```bash
npm --prefix 2 run typecheck
npm --prefix 2 run build
node --test 2/tests/canonical-document-adapter.test.mjs
npm --prefix 2 test
```

## Límites y coordinación

- El cambio actualiza solo el adaptador canónico de Área 2. No modifica el lector, segmentador ni contratos fuente de Área 1.
- No declara compatibilidad UTF-32 para EPUB, DOCX o PDF; esta PR cubre la ruta de modelo canónico TXT/Markdown recibida por Área 2.
- Una entrada UTF-32 sin BOM requiere que la capa lectora haya recibido la codificación explícitamente; Área 2 no intenta adivinarla.
- El éxito de estas pruebas técnicas no valida corpus gold ni adquisición integral por idioma. No cambia G-DATA-30, G-EXTRACT-30 ni el bloqueo de COMPRENSIÓN-30.


## Estado de integración CI

La rama incorpora el snapshot actualizado de `main` como ancestro, manteniendo la modificación limitada a Área 2. El build, la suite y la integración transversal deben evaluarse sobre el HEAD actual de esta rama; una ejecución iniciada antes de incorporar el snapshot no se considera prueba del commit integrado.
