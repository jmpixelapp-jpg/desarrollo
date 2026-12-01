# Carpeta 1 — Sprint de entrega de 48 horas

**Fecha límite objetivo global: 3 de diciembre de 2026.** Esta carpeta tiene prioridad inmediata porque bloquea la ingesta de datos de la Carpeta 2.

## Trabajo P0 inmediato
1. Corregir las tres pruebas CI fallidas identificadas en la ejecución de integración #4171: hashes SHA-256 de CLDR supplemental y UCD.
2. Reejecutar `npm test --prefix 1` mediante CI y revisar el resultado completo.
3. Ejecutar `audit:own-data` y `verify:original-language-samples`.
4. Auditar los 30 paquetes por manifiesto, recursos presentes, integridad, revisión y cobertura real.
5. Corregir código y pruebas de Unicode/segmentación/dirección de escritura que bloqueen los 30 idiomas.

## Criterio de salida
No se cierra Carpeta 1 hasta que los 30 idiomas tengan recursos originales identificados y verificables, los checks relevantes pasen y los límites de soporte estén documentados. Catálogo 30/30 no equivale a validación funcional 30/30.

## Evidencia CI al inicio
Integración #4171: typecheck/build de carpetas 1–3 correctos; suite Carpeta 1 falla en 3 pruebas por hashes de CLDR/UCD; carpetas 2 y 3 e integración (21/21) pasan. [Ver ejecución](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46732018295).

**Regla del sprint:** priorizar correcciones de código/datos y pruebas ejecutables. No dedicar este plazo a expandir variantes regionales ni a crear documentación redundante.
