# Carpeta 1 — Sprint de entrega de 48 horas

**Fecha límite objetivo global: 3 de diciembre de 2026.** Esta carpeta tiene prioridad inmediata porque bloquea la ingesta de datos de la Carpeta 2.

## CI integrada completada — ejecución #4193

[GitHub Actions #4193](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46733201382) pasó compilación, auditoría de los 30 paquetes, verificación de muestras y suite completa de Carpeta 1. El lote de muestras contiene 90 textos originales sintéticos: 3 por cada uno de los 30 idiomas; SHA-256 del JSONL: `2d8873d067cfc80d1df3ad8a04246da4915e5fa209b52891f42483b291b1cc6e`. Son borradores pendientes de revisión, no corpus humano ni gold.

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
