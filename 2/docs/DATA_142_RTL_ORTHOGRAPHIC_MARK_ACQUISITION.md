# DATA-142 — observación de marcas ortográficas RTL en adquisición

**Fecha:** 3 de diciembre de 2026  
**Área:** 2 — adquisición de señales de texto  
**Estado:** implementación conectada; validación CI pendiente  
**Idiomas cubiertos:** árabe (ar), urdu (ur), persa (fa) y hebreo (he)

## Capacidad

Se incorpora source-rtl-orthographic-marks.ts al recorrido público de observeNarrativeSourceSurface. Sobre los grafemas ya segmentados, el módulo obtiene spans de marcas dentro de rangos internos explícitos para:

- Árabe, urdu y persa: candidatos de vocalización, modificadores de letra, marcas fonéticas y anotaciones coránicas.
- Hebreo: candidatos de vocalización, cantilación y puntos consonánticos.

Cada candidato conserva punto de código, superficie literal, offsets UTF-16 absolutos y el grafema contenedor. La asociación a la letra base se hace únicamente cuando esa base es identificable al inicio del mismo grafema. Las marcas sin base permanecen independientes. Se cuentan grafemas con marcas, marcas asociadas y marcas sin asociación.

## Integración y pruebas

- Entrada: idioma declarado, texto fuente original y resultado de segmentación propia de grafemas.
- Salida: rtlOrthographicMarks dentro de SourceSurfaceObservationResult.
- No modifica text, no normaliza, no translitera, no detecta idioma y no completa marcas ausentes.
- Si la segmentación es parcial, solo cuenta el prefijo cuyos spans están disponibles e informa el rango pendiente.
- Pruebas: tests/source-rtl-orthographic-marks.test.mjs para árabe, hebreo, urdu, persa, no aplicabilidad, asociación estructural, offsets y prefijos parciales.

## Límites

Los rangos son una selección interna, no un inventario Unicode completo. Las etiquetas de familia son nombres de candidatos, no diagnósticos lingüísticos. La presencia o ausencia de vocalización no permite inferir pronunciación, corrección gramatical, idioma, variante regional ni calidad nativa. No se elevan G-DATA-30, G-EXTRACT-30 ni corpus humano/gold. No se habilita COMPRENSIÓN-30.

**Siguiente brecha:** ampliar cobertura de marcas y controles por escritura mediante tablas propias versionadas; medir precisión y falsos positivos con revisión competente, sin reemplazar spans literales.

## Reproducibilidad de validación

Desde la raíz del repositorio, la comprobación integral se ejecuta con:

```bash
npm install --prefix 2 --no-audit --no-fund
npm run typecheck --prefix 2
npm run build --prefix 2
npm test --prefix 2
```

La prueba automatizada del módulo está en tests/source-rtl-orthographic-marks.test.mjs. El resultado local aislado no sustituye estos controles del paquete ni la integración 2→3.
