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

## Ejecución CI verificada (2026-12-09)

GitHub Actions run [48433427819](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48433427819) completó correctamente la suite, la adquisición, el entrenamiento combinado, la evaluación y la limpieza.

- 93 archivos TEI procesados desde el commit fijado.
- **90 obras admitidas**; **3 excluidas**: 2 por menos de 64 puntos de código Unicode y 1 porque la edición TEI no declaraba CC0 1.0.
- 4.995.838 puntos de código Unicode incorporados.
- SHA-256 del archivo descargado: `c43e10715728bd5f52f39a316bc0edc4392f738556e2cf7e07f89e8f456cf5bb`.
- El conjunto fue asignado exclusivamente a `train`, como idioma base/tag exacto `ro`. No se dedujeron `ro-RO` ni `ro-MD`.
- La fuente refuerza el idioma rumano base, pero no aumenta el recuento de tags únicos del corpus combinado: el modelo ya dispone de etiquetas `ro`, `ro-RO` y `ro-MD` en DATA-77/original.
- El entrenamiento combinado utilizó 642 documentos: 457 del corpus original, 95 de multilingual-classics-markdown y 90 de RoDraCor; 20.456.513 puntos de código en total.
- DATA-77 mantuvo 187 documentos de calibración y 1.296 documentos de test, con los 97 pares en ambos conjuntos. Ninguna obra RoDraCor ni de las otras fuentes externas se usó para calibración ni test.
- Dos candidatos se compararon y se seleccionó `baseline-v0.2` por calibración. En test retenido: 5.000 muestras, cross-entropy 3,9647, perplexity 52,71 y exactitud del siguiente carácter 19,58 %.
- Para la agrupación rumana `ro`: 128 muestras, cross-entropy 3,3943, perplexity 29,79 y exactitud 17,97 %. Para `ro-RO` y `ro-MD` se informan sus métricas por separado; el corpus RoDraCor no está etiquetado con esas variantes.
- Media macro de exactitud del siguiente carácter: 18,31 % por idioma base y 20,15 % por tag.
- Se ejecutaron las comprobaciones de generación técnica en los 30 idiomas base. El informe mantuvo `humanGold=false`, `productionEligible=false` y `rawTextPublished=false`; los archivos de texto fuente permanecieron en staging privado y se eliminaron.

El resultado confirma adquisición y aprendizaje autoregresivo en este motor experimental. **No demuestra comprensión semántica, razonamiento, fluidez ni exactitud lingüística validada por hablantes nativos.** El CC0 de la edición TEI y la declaración de dominio público de la obra original se validan como capas diferentes; no se presenta como dictamen jurídico mundial.

## Próximos pasos

1. Incorporar más texto rumano con variedad de autores/obras y trazabilidad compatible; 90 obras mejoran volumen, pero todavía solo cubren el tag base `ro`.
2. Priorizar `id` y `da`, además de las variantes exactas con menos texto.
3. Mantener evaluación separada para generación de caracteres, calidad lingüística, comprensión, razonamiento y conocimiento.
4. Comparar resultados con datasets idénticos y splits inalterados; no declarar mejoras semánticas por menor perplexity.
