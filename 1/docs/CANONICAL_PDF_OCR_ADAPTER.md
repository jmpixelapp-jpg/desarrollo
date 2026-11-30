# Adaptador OCR local de PDF al modelo canónico

**Módulo:** `src/canonical-pdf-ocr-adapter.ts`  
**API pública:** `buildCanonicalPdfOcrImport(input)`  
**Adaptador:** 1.0.0 · **Esquema de salida:** 1.0.0 · **Contrato común:** 1.0.0  
**Dependencias internas:** contrato de evidencia OCR local, lector TXT derivado, segmentador estructural, modelos canónicos de documento y libro.

## Alcance preciso

Este adaptador compone un documento y un libro canónicos a partir de los resultados estructurados que un backend OCR local haya producido previamente para cada página. No abre el PDF ni las imágenes, no rasteriza páginas y no reconoce texto por sí mismo. Su responsabilidad es validar la coherencia de identidad/procedencia y convertir la evidencia OCR serializable en una representación editorial que las otras áreas puedan consumir.

La implementación no incorpora motores, modelos, paquetes lingüísticos, ejecutables ni servicios externos. La propiedad `execution: "local"` del motor OCR continúa siendo una declaración del backend, no una prueba de aislamiento de red. El anfitrión que suministre imágenes y ejecute el reconocedor debe demostrar esa condición fuera de este contrato.

## Entrada

La operación recibe:

- Identidad de proyecto, documento, revisión, libro y revisión del libro.
- Nombre, tamaño y SHA-256 del PDF original.
- `pageCount` y exactamente una entrada ordenada para cada página 1-based.
- Geometría de la página original en puntos PDF y rotación original.
- Para cada página, un resultado OCR que cumple `LocalOcrPageInput`, o una omisión explícita con código y razón.

Cada página OCR vuelve a pasar por `buildLocalOcrPageEvidence`. El adaptador comprueba que todas las páginas de un mismo libro compartan proyecto/documento/revisión y que los metadatos PDF coincidan exactamente. El número, dimensiones y rotación de la página del sidecar deben coincidir con el manifiesto.

Una página sin resultado no puede desaparecer del array: debe declararse como omitida. Los códigos actuales son `not-attempted`, `rasterization-failed`, `recognition-failed`, `omitted-by-budget` y `unsupported-page`; todos exigen una razón no vacía. Esto permite distinguir página no procesada de página procesada sin texto.

## Documento canónico y offsets

El transcript incluye solo texto OCR. Entre páginas no vacías se inserta un separador derivado `\n\n`; los separadores se registran como intervalos explícitos. No se agrega separador por páginas vacías ni se inventa texto para páginas omitidas.

Cada página conserva:

- Número, dimensiones en puntos y rotación de origen.
- Estado `complete`, `partial`, `no-text` u `omitted`.
- Texto exacto de su evidencia OCR, rango absoluto UTF-16 dentro del documento y base `textOffsetBaseUtf16`.
- Sidecar OCR íntegro (cuando la página fue procesada) o código/razón de omisión.
- Geometría de raster, hashes, bloques, líneas y tokens a través del sidecar validado.

Los offsets `startUtf16/endUtf16` de la evidencia OCR son locales al texto OCR de la página. Para obtener offsets absolutos del documento canónico se suma `textOffsetBaseUtf16`. El rango absoluto de la página excluye el separador que la precede. Los offsets se miden sobre el texto exacto del documento derivado, en unidades UTF-16, con inicio inclusivo y final exclusivo.

Las coordenadas de bloques, líneas y tokens continúan en `raster-pixel-top-left`. Las dimensiones PDF en puntos se conservan separadamente. Esta versión no afirma una transformación exacta pixel↔PDF y no reordena bloques mediante coordenadas: respeta los órdenes explícitos del backend para no invertir RTL ni columnas.

## Separación de texto digital y OCR

El adaptador no recibe ni fusiona `source.text` del lector PDF digital. El campo `source.textOrigin` vale `local-ocr-only`; el idioma canónico permanece `und`. El sidecar de cada página puede conservar las comparaciones conservadoras que el contrato OCR ya hizo contra el texto digital de esa misma página, pero las coincidencias solo marcan posibles duplicados y no eliminan ni reemplazan texto.

Para un PDF híbrido, la integración futura debe coordinar por separado los resultados digitales y OCR y definir una política de ensamblaje con procedencia por tramo. No se permite concatenarlos a ciegas ni alterar offsets digitales validados por el adaptador PDF existente.

## Estados y cobertura

- `complete`: todas las páginas tienen un resultado OCR aceptado, incluso si alguna fue evaluada como `no-text`; este estado no afirma que una página sin texto esté en blanco.
- `partial`: existe al menos una página OCR parcial, una página omitida o una segmentación/documento derivado parcial.
- `no-text`: estado de página del sidecar cuando el backend aceptó la página y no produjo bloques; no es un diagnóstico de página en blanco.
- `omitted`: no se recibió reconocimiento utilizable y la razón se registra expresamente.

La cobertura informa páginas esperadas/procesadas/completas/parciales/sin texto/omitidas, unidades UTF-16 extraídas, bloques, líneas, tokens, elementos que requieren revisión y posibles coincidencias digitales. Las advertencias por página se propagan al documento.

## Presupuestos

- PDF original: el mismo máximo declarado por el contrato OCR local (20.000.000 bytes).
- Páginas: 20.000.
- Texto UTF-16 del transcript: 64 Mi unidades.
- Bytes UTF-8 del texto derivado: 64 MiB.
- Bloques agregados: 200.000.
- Líneas agregadas: 1.000.000.
- Tokens agregados: 2.000.000.
- Advertencias agregadas: 20.000.

El backend debe limitar también los bytes de raster, píxeles, memoria, tiempo, concurrencia y cancelación antes de crear la entrada. El adaptador valida las salidas y no sustituye esos controles previos.

## Integridad, errores e inmutabilidad

La función rechaza identidad divergente entre páginas, PDF distinto, hashes malformados, geometría discordante, páginas fuera de orden, cobertura incompleta del manifiesto, resultados OCR remotos, sidecars inválidos y exceso de presupuestos. No intenta reparar entradas incoherentes.

El documento se construye como TXT UTF-8 derivado y luego se estructura mediante los componentes ya presentes. El libro contiene un único documento hoja con orden editorial 0; no se infieren capítulos, partes ni títulos desde los resultados OCR. Título opcional solo se usa como metadato explícito.

La salida se congela profundamente y debe permanecer serializable por JSON. El SHA-256 del PDF y del raster se conserva como procedencia declarada; como este adaptador no recibe los bytes originales de ambos recursos, no recalcula ni certifica sus hashes. La verificación del contenido debe ejecutarse en la adquisición local que produce los sidecars.

## Pruebas

La suite focalizada cubre composición, identidad, procedencia, offsets página/documento, separadores, omisiones, estado parcial, página sin texto, documento sin texto, Unicode astral/RTL, geometría, backend remoto, score bruto, presupuestos/metadatos inválidos, serialización e inmutabilidad. Las pruebas se ejecutan mediante el workflow integrado del repositorio; la validación final se registra en la bitácora con el SHA exacto.

## Pendiente fuera de este adaptador

1. Rasterizador PDF local: render de páginas acotado, rotación/orientación, DPI, píxeles/bytes y SHA-256.
2. Motor OCR local seleccionable e instalable con licencia compatible, modelos firmados/versionados, idiomas y escrituras soportadas.
3. Backend que entregue `LocalOcrPageInput`, aplique cancelación y límites de recursos y demuestre operación sin red.
4. Corpus sintético/legal estratificado y medición CER/WER por idioma/script, calidad, layout, página y clase de documento.
5. Calibración independiente de confidence y umbrales de revisión humana.
6. Integración de PDF híbrido sin mezclar texto digital/OCR ni perder los mapas de origen.
7. Conservación/almacenamiento gestionado de imágenes raster: esta salida conserva hashes/metadatos, no incorpora los bytes de imagen.
