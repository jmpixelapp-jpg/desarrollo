# Propuesta de integración del rasterizador PDF local

**Propietaria:** Área 1 · **Estado:** propuesta para coordinación; no modifica código ajeno.  
**Contrato:** `src/local-pdf-rasterizer.ts` (1.0.0).

## Brecha observada

En la auditoría del lector PDF anfitrión, `NarrativePdfPage` expone número, ancho, alto y rotación, texto y rangos. El contrato consumido por Área 1 no expone el CropBox original ni `/UserUnit`. El motor de Área 1 requiere esos datos exactos para dimensionar el raster y construir `pdfToRaster`; deducirlos a partir de ancho/alto podría desplazar cajas, omitir recortes o perder escala. El renderer tampoco existe hoy en el lector auditado.

## Cambio sugerido al productor de geometría

El propietario del parser PDF debe añadir, sin alterar el significado de los campos existentes, metadatos por página que preserven literalmente:

- CropBox efectiva aplicada (en coordenadas PDF de usuario, cuatro límites).
- UserUnit efectivo (1 cuando no aparece).
- Rotación normalizada 0/90/180/270.
- Dimensiones derivadas comprobables contra CropBox × UserUnit.
- Identidad y SHA-256 del PDF que se sometió a parsing.

El parser debe respetar MediaBox/CropBox y herencia de recursos/atributos; si no puede resolver el CropBox efectivo, declarar geometría no disponible en vez de inventarla.

## Cambio sugerido al productor de raster

El runtime anfitrión debe proveer una implementación de `LocalPdfRasterRenderBackend` residente en el dispositivo, con:

- `execution: "local"`, ID y versión de código y decoder.
- `openDocument({pdfBytes, sourcePdf, budgets, signal})` que valide/procese el PDF sin red.
- Sesión `renderPage({page, signal})` que aplique CropBox, UserUnit, DPI, matriz/rotación, transparencia y perfil de color y devuelva PNG.
- `close()` que libere decoder, buffers, GPU/CPU y temporales.
- Control interno de memoria/tiempo/concurrencia coherente con los presupuestos.
- Resultados deterministas o registro de la versión del decoder cuando existan variaciones de plataforma.

El backend debe devolver PNG con las dimensiones de la matriz/plano. Su implementación debe probarse con PDF reales permitidos y fixtures sintéticos. Área 1 no debe copiar el parser ni afirmar que la etiqueta `execution: local` prueba el aislamiento por sí misma.

## Composición propuesta

1. La selección del archivo local obtiene los bytes una sola vez.
2. El lector PDF inspecciona su estructura y produce las páginas/geometrías. El hash del documento se calcula sobre esos mismos bytes.
3. Área 1 valida el plan con `buildLocalPdfRasterizationPlan`.
4. El anfitrión inyecta su backend a `rasterizePdfPagesLocally`; el consumidor escribe cada PNG en almacenamiento privado del proyecto y libera el buffer.
5. Los metadatos `LocalPdfRasterPageArtifact` (hash, dimensiones, DPI, matriz, origen y página) y la ruta privada de almacenamiento se entregan al OCR local real.
6. El OCR produce `LocalOcrPageInput`; Área 1 valida la evidencia y la compone mediante `buildCanonicalPdfOcrImport`.

La ruta debe mantener separados texto digital y texto OCR. En PDF híbridos cada bloque debe conservar origen, página y geometría; la política de deduplicación nunca borra texto sin evidencia/revisión.

## Pruebas de integración requeridas

- PDF con CropBox desplazado, MediaBox mayor, UserUnit ≠ 1 y cuatro rotaciones.
- Orientación mixta por página, tamaños variados, cajas heredadas y valores malformados.
- Escaneos 1-bit, grayscale, RGB/CMYK, transparencias, imágenes inline y XObject.
- PDF vectorial, mixto, sin capa digital, con capa digital parcial y texto oculto.
- PDF cifrado/dañado, objetos comprimidos, xref incremental, streams grandes y referencias circulares.
- DPI alto, páginas panorámicas, millones de píxeles, exceso de bytes, PNG corrupto y decoder que ignora cancelación.
- Verificación OCR: mismo SHA PDF, página, PNG hash, DPI, matrices y geometría.
- Pruebas de recursos en Android/WebView/Chromium/Electron y desktop; ningún PNG queda fuera del almacenamiento aislado.

## Restricciones

La propuesta no autoriza cambios fuera de `1/`, ni incorpora bibliotecas/ejecutables/servicios de terceros. El renderer real será una decisión coordinada con evaluación de licencia, privacidad, tamaño, rendimiento y arquitectura multiplataforma. Sin esa aprobación se mantiene el backend como dependencia inyectada y la capacidad como parcial.
