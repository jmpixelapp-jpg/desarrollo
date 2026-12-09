# DATA-30 — admisión de RoDraCor para entrenamiento rumano (2026-12-09)

## Propósito

Ampliar el texto de entrenamiento generativo del motor DATA-30 con una fuente rumana especializada, sin alterar el corpus original, las particiones de calibración y test, ni las etiquetas regionales que no están presentes en la fuente.

La adquisición es privada y está limitada a la partición `train` del modelo autoregresivo de caracteres. No produce etiquetas narrativas ni datos gold.

## Fuente fijada

- Repositorio: https://github.com/dracor-org/rodracor
- Versión lógica: commit fijado del 2 de octubre de 2026.
- Commit: `973767c79485fc66d27c13cb0b87b798c6481dfc`
- Archivo: https://codeload.github.com/dracor-org/rodracor/tar.gz/973767c79485fc66d27c13cb0b87b798c6481dfc
- SHA-1 Git de `corpus.xml`: `b44ddee4000c61e346c103c237817d68f86be50b`
- SHA-1 Git de `LICENSE`: `0e259d42c996742e9e3cba14c677129b2c1b6311`
- El árbol fijado contiene 93 archivos TEI, con aproximadamente 11,5 MB de XML.
- El README del commit declara 93 obras teatrales rumanas de 1849–1944.
- Licencia de publicación del repositorio y de las ediciones TEI: CC0 1.0. El encabezado del corpus usa el URI `https://creativecommons.org/share-your-work/public-domain/cc0/`; los TEI individuales usan `https://creativecommons.org/publicdomain/zero/1.0/`. El importador valida cada URI en su propia capa.

### Diferencias de metadatos upstream

El README actualizado declara 93 obras; el encabezado de `corpus.xml` aún contiene una descripción anterior que menciona 30 obras. La admisión utiliza el número del árbol de archivos fijado (93), la afirmación del README y el SHA del manifiesto, y conserva documentada esta discrepancia. No se toma el número 30 del encabezado antiguo como recuento actual.

Las obras incorporan una capa de procedencia separada:
- `sourceDesc/originalSource`: solo se admite cuando la licencia de la obra original está explícitamente declarada como dominio público.
- `sourceDesc/digitalSource`: su fuente y su licencia se conservan por documento. Algunas fuentes digitales declaran CC-BY-3.0; no se asume que esa capa tenga los mismos derechos que el corpus TEI.
- `publicationStmt`: se exige CC0 1.0 para la edición TEI que se incorpora.

El código no extiende CC0 sobre derechos que el proveedor no posea y no presenta la admisión como certificación jurídica independiente para todas las jurisdicciones.

## Cobertura exacta

El idioma XML de las obras rumanas se declara como `xml:lang="ro"`. DATA-30 admite esas obras solamente como:

- Idioma base: `ro`
- Tag exacto: `ro`

No se infiere `ro-RO`, `ro-MD` ni ninguna otra variante regional. Por tanto, la fuente puede elevar el material del idioma rumano base, pero representa **1/97 tag exacto** y **1/30 idiomas base**, no cobertura regional completa.

## Implementación

Importador: `scripts/prepare-rodracor-training-corpus.mjs`.

- Descarga el archivo público fijado, sin API keys ni secrets.
- Comprueba la raíz del archivo, rutas seguras, miembros regulares, commit, blob SHA de `LICENSE` y `corpus.xml`, CC0 y el recuento de 93 archivos TEI.
- Valida `xml:lang="ro"`, `publicationStmt` CC0 y el dominio público explícito de cada obra original.
- Extrae texto del elemento TEI `body`, conserva metadatos de título, autor, año de edición, ID TEI, fuente digital y licencias de las capas.
- Conserva hashes SHA-256 del archivo, del XML original y del texto extraído; separa origen humano de transcripción/edición digital y marca `syntheticText=false`.
- Excluye texto corto, duplicados y posibles correos o teléfonos directos.
- Escribe JSONL privado y recibo agregado fuera del repositorio; el texto, rutas, IDs y hashes individuales no se publican.
- Limpia el área temporal al finalizar.

El entrenador acepta las variables opcionales:

- `COMPRENSION30_RODRACOR_PREPARED`
- `COMPRENSION30_RODRACOR_REPORT`

Se deben proporcionar juntas. El entrenador vuelve a validar commit, recibo, hashes, licencia, obra PD, idioma exacto y `split=train`; deduplica frente a datos propios y las otras fuentes externas ya cargadas. El contenido solo se agrega al conjunto de entrenamiento.

## Pruebas y ejecución

Suite: `tests/rodracor-training-corpus.test.mjs`.

Cubre: metadatos y extracción de texto TEI, separación de licencias de las capas, restricción exacta a `ro`, exclusión de obras sin dominio público explícito o sin CC0, texto corto, privacidad, duplicados, integridad de hashes, recibo y prohibición de particiones `calibration/test`.

Comandos:

```bash
npm run test:rodracor-training-corpus --prefix 2
npm run prepare:rodracor-training-corpus --prefix 2
```

El workflow smoke del PR ejecuta esta suite, descarga la fuente y obliga a que los registros admitidos aparezcan en `trainingSourceCoverage.bySource.rodracor`. El workflow general también intenta adquirir la fuente, pero continúa con los conjuntos anteriores si el proveedor está temporalmente inaccesible.

## Estado

El importador, su suite, el registro y la integración al entrenador/CI han sido añadidos en la rama del PR #661. La primera adquisición alcanzó el archivo y sus manifiestos, pero se detuvo por una comparación demasiado estricta entre el URI CC0 del encabezado del corpus y el URI CC0 usado por los TEI individuales. Se corrigió para verificar cada URI por separado; la nueva ejecución debe confirmar que la descarga termina, qué obras superan la comprobación de dominio público original y cuántas llegan al modelo. **Todavía no se atribuyen documentos rumanos a las métricas de entrenamiento.**

## Próximos pasos

1. Verificar adquisición CI de los 93 archivos, número real admitido y motivos de exclusión.
2. Confirmar en el reporte del modelo que `rodracorTrainingDocuments` coincide con la cobertura por fuente.
3. Medir por separado el cambio en la evaluación retenida de rumano sin modificar DATA-77 test.
4. Mantener la búsqueda de texto para `id`, `da` y las variantes exactas aún poco cubiertas. No usar la excepción local de obras gubernamentales de Indonesia como licencia mundial automática.
5. No presentar pérdida de siguiente carácter ni generación de texto como evidencia de comprensión o razonamiento.
