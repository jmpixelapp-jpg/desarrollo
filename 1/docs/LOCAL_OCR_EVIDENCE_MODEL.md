# Contrato de evidencia OCR local

**Módulo:** src/local-ocr-evidence.ts  
**API pública:** buildLocalOcrPageEvidence(input), assessPdfPagesForOcr(pages)  
**Esquema:** 1.0.0 · **Contrato común:** 1.0.0  
**Estado:** normalizador y validador de evidencia de OCR local implementado; motor de reconocimiento y rasterizador no incluidos.

## Propósito

Establecer una frontera verificable entre una página PDF y el resultado de un OCR que se ejecute localmente. El módulo recibe la salida estructurada del motor y la convierte en un sidecar serializable por página, preservando identidad, revisión, checksums, geometría raster, bloques, líneas, palabras, escritura, idioma, orden de lectura y offsets UTF-16.

Este módulo **no reconoce imágenes, no rasteriza PDF, no instala ni carga modelos y no ejecuta procesos externos**. No constituye por sí solo OCR funcional. Ninguna dependencia de OCR de terceros ha sido incorporada al paquete.

## Evaluación conservadora de páginas

assessPdfPagesForOcr clasifica páginas sin texto digital como no-digital-text-image-assessment-required: primero se debe comprobar si la página contiene texto visual; puede ser una página en blanco o un gráfico. Una página con texto digital se clasifica digital-text-present-image-coverage-unknown, porque puede contener además imágenes con texto que el extractor no detecta. La función no decide que el OCR sea innecesario.

Las páginas se devuelven en orden numérico ascendente. Se rechazan números repetidos, inválidos o texto UTF-16 malformado.

## Contrato de entrada y procedencia

Cada resultado declara:
- proyecto, documento y revisión;
- nombre, tamaño y SHA-256 del PDF original;
- página PDF 1-based, dimensiones en puntos y rotación original;
- imagen raster (PNG/JPEG/WebP/TIFF), dimensiones en píxeles, DPI, SHA-256 y si se aplicó rotación;
- backend, versión, modo declarado local, modelo, versión y checksum del modelo;
- etiquetas de idioma solicitadas y, por bloque, idioma BCP 47, escritura ISO 15924 y dirección LTR/RTL/mixta/desconocida.

El módulo valida los metadatos y conserva los hashes suministrados; no calcula ni verifica el hash de los bytes porque no recibe el contenido binario. La declaración execution local es metadato de procedencia, no una prueba criptográfica de aislamiento de red. El backend futuro deberá demostrar que no usa servicios remotos y que respeta la política de privacidad.

## Estructura, geometría y orden

El resultado conserva bloques con rol editorial, líneas y tokens/palabras. Los rangos de tokens son offsets UTF-16 relativos a su línea; el constructor los convierte en offsets UTF-16 absolutos dentro del texto OCR de la página. Los extractos deben coincidir exactamente con los rangos.

Las cajas se expresan en raster-pixel-top-left, con origen arriba a la izquierda, ancho y alto positivos y límites dentro del raster. Se conserva separadamente la geometría PDF en puntos y su rotación. No se calcula una transformación píxel↔PDF en esta versión; la rasterización puede aplicar la rotación, que debe declararse.

El orden procede de los índices explícitos del backend, nunca de ordenar por coordenadas X/Y. Esto evita invertir texto RTL o alterar el flujo de lectura de columnas. Los IDs resultantes son deterministas y aislados por proyecto, documento, revisión, página y jerarquía bloque/línea/token.

## Puntuaciones, confianza y revisión humana

- score conserva value, rango y métrica nativa. **No se interpreta como probabilidad ni como confianza calibrada.**
- calibratedConfidence solo se acepta si referencia un perfil incluido con método/versión, corpus, idioma, tamaño de muestra y métrica de calibración (Brier o expected calibration error). El normalizador conserva la declaración; no certifica científicamente la calibración ni recalcula la métrica.
- needsReview permite que backend o política posterior marquen token, línea o bloque para revisión. No se establece un umbral universal porque las puntuaciones no son comparables entre motores.
- Las regiones omitidas requieren advertencia explícita y producen partial. Una página sin texto y sin omisiones produce no-text; si todas las regiones fueron omitidas por presupuesto, el resultado es partial, no no-text.

## Comparación con texto digital

Cuando se proporciona el texto extraído digitalmente de la misma página, el módulo compara líneas después de normalizar a NFC, colapsar espacios y pasar a minúsculas. Solo marca coincidencias de línea completa. Es una **señal de posible duplicado**, no una prueba de identidad. El texto OCR se conserva siempre; nunca se descarta ni se fusiona automáticamente con el texto digital. No detecta coincidencias parciales ni duplicados aproximados.

## Límites y presupuestos

- PDF original: 20.000.000 bytes.
- Raster por página: 40.000.000 píxeles como máximo.
- Texto OCR por página: 5.000.000 unidades UTF-16.
- 20.000 bloques, 250.000 líneas, 1.000.000 tokens y 10.000 advertencias por página.
- Máximo 256 perfiles de calibración y 64 idiomas solicitados.
- DPI admitido en metadatos: 36–1.200.

Los límites protegen la validación del sidecar; el backend de reconocimiento y el rasterizador tendrán que aplicar sus propios límites de bytes de imagen, memoria, duración, concurrencia y cancelación antes de reservar recursos.

## API

buildLocalOcrPageEvidence(input) devuelve complete, partial, no-text o rejected. En errores no devuelve una página parcialmente válida. La salida aceptada es profundamente inmutable y no congela ni modifica objetos del proveedor.

assessPdfPagesForOcr(pages) clasifica páginas para revisión de adquisición; no ejecuta OCR.

## Pruebas y validación

La suite tiene **36 casos** positivos/adversos: offsets y Unicode, bloques/líneas/tokens, orden independiente del array, RTL/script, geometría, raster/checksums, score bruto, perfiles calibrados, revisión humana, duplicados exactos conservadores, omisiones, presupuestos y evaluación de páginas.

Harness local parcial: Node 22.16.0 + TypeScript 5.8.3; tsc --noEmit, build y node --test tests/*.test.mjs: **175/175** pruebas combinadas (36 OCR + 26 PDF + 23 DOCX + 26 EPUB + 20 libro + 22 documento + 22 streaming). No representa el checkout completo, no usa TypeScript ^5.9.3 y no ejecuta reconocimiento de imágenes.

El snapshot remoto contabiliza **239 pruebas definidas** tras añadir esta suite. El paquete completo todavía no se ha ejecutado en un único entorno.

## Pendiente para OCR funcional

1. Comparar opciones de ejecución local/instalable, idiomas, escrituras, licencia, precisión, velocidad, memoria y hardware sin introducir dependencia hasta revisar su compatibilidad con las restricciones del proyecto.
2. Implementar rasterización local de páginas PDF con límites de memoria/bytes, resolución, rotación y checksum.
3. Implementar un backend real o una interfaz de proceso local autorizada; exigir modelos versionados, checksums y paquetes lingüísticos verificables.
4. Crear corpus sintético/legal por idioma y escritura con verdad de referencia; medir CER/WER por lengua, página, calidad de imagen y tipo de layout.
5. Validar confianza y calibración en corpus independientes; no usar scores brutos como probabilidades.
6. Conectar el sidecar OCR al modelo PDF y a la auditoría de extracción como evidencia separada, sin sobrescribir el texto digital.
