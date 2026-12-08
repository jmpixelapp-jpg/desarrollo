# DATA-187 — ampliación de corpus rumano y noruego

**Fecha:** 7 de diciembre de 2026  
**Área:** 1 — RUNTIME-30 / corpus público de entrenamiento  
**Estado:** dos obras añadidas a la allowlist y al mapa source-specific; las tres obras añadidas en esta rama se adquirieron/verificaron en CI.

## Obras registradas

### Rumano — *Povești*

- Project Gutenberg eBook #62916.
- Autor: Ioan Slavici (1848–1925).
- Idioma: Romanian / `ro`.
- Edición original identificada en el texto: București, Editura Minerva, 1908.
- Ficha de derechos: https://www.gutenberg.org/ebooks/62916
- Texto UTF-8: https://www.gutenberg.org/ebooks/62916.txt.utf-8
- La ficha oficial declara dominio público en EE. UU. El autor murió en 1925; el plazo de vida + 70 años aplicable en Brasil terminó en 1996. El texto incluye un aviso editorial de 1908 ("Reproducerea oprită"); se conserva la evidencia de la ficha oficial y no se extiende el permiso a otros títulos/editoriales.

### Noruego — *Den engelske Lods*

- Project Gutenberg eBook #12844.
- Autor: Henrik Arnold Wergeland (1808–1845).
- Idioma: Norwegian / `no`.
- Primera publicación indicada: 1844; el texto identifica una edición de 1880 impresa como en las ediciones originales.
- Ficha de derechos: https://www.gutenberg.org/ebooks/12844
- Texto UTF-8: https://www.gutenberg.org/ebooks/12844.txt.utf-8
- La ficha oficial declara dominio público en EE. UU.; autor y publicación original constan en el texto. No se lista traductor ni editor moderno.

## Implementación

- Se añadieron ambos registros a `data/external-corpus/authorized-literature-sources-v1.json`.
- Se añadieron sus identidades exactas al mapa source-specific de Project Gutenberg.
- Las pruebas actualizan el recuento de 8 a 10 obras Gutenberg y validan la identidad bibliográfica de ambos autores.
- El verificador de una obra (`verify-one-approved-gutenberg-source.mjs`) descarga la ficha de derechos y el texto en memoria, valida autor/título/idioma/licencia y marcadores, y reporta solo hashes y metadatos. No persiste ni imprime el texto.
- La allowlist de esta rama pasa a 144 entradas: 102 archivos CC0/PD, 31 Common Voice CC0, 10 obras Gutenberg y 1 escaneo indonesio.

## Adquisición real verificada — workflow #47950165848

**Estado:** SUCCESS — 7 de diciembre de 2026. Build RUNTIME-30, descarga y validación de las tres obras completados.

| Obra | Bytes descargados | Puntos de código | SHA-256 del archivo |
|---|---:|---:|---|
| *A escrava Isaura* (#74475) | 348.122 | 321.938 | `b6d2b54ed8fed44044d6c0a4c4f4306f38b7b0cb579e927aedfc3a12b1c444fc` |
| *Povești* (#62916) | 327.302 | 275.662 | `2f49a227139ef99c4997b757071e7665cb367a1d8fe31fbbca7001ee9fbb07ed` |
| *Den engelske Lods* (#12844) | 147.011 | 125.020 | `1276e240addd5832ebe045fd38cdf0ac2eb3747532c34a7362ae4b843a374490` |

- Las tres fichas oficiales de derechos, autores, idiomas y marcadores de inicio/fin se verificaron.
- SHA-256 del texto extraído: *A escrava Isaura* `f1b9067affd85a6270eff75ddb011067d4c405414cb92ab5ba4e422a5d9c8567`; *Povești* `329e74367c608b65f0a9e9f3ebd9f62fdb918a3d85fc2b80d35de280e99dad86`; *Den engelske Lods* `1aec18de8fe04b05bd5e05496062aaab53b88eafc4078c9902715bae4118ab03`.
- Los textos solo se procesaron en memoria; no se imprimieron ni persistieron en el runner.

## Límites y próximos pasos

1. La allowlist de esta rama contiene 144 entradas, pero el último entrenamiento acreditado #47754018866 consumió 141 fuentes anteriores.
2. Las tres obras nuevas están adquiridas/verificadas. El entrenamiento RUNTIME-30 con la allowlist de 144 fuentes comenzó en workflow [#47959029025](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47959029025), activado desde esta PR; aún no hay resultado ni recibo de incorporación. Se actualizará este documento con el recuento efectivo y hashes de checkpoint solo cuando termine.
3. No se declara cobertura independiente de las 97 variantes ni mejora de comprensión hasta obtener recibo de entrenamiento y evaluación holdout disjunta.

## Evidencia

- https://www.gutenberg.org/ebooks/62916
- https://www.gutenberg.org/ebooks/62916.txt.utf-8
- https://www.gutenberg.org/ebooks/12844
- https://www.gutenberg.org/ebooks/12844.txt.utf-8
