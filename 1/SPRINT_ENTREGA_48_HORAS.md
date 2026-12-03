> **DIRECTIVA DEL PROPIETARIO — 2026-12-03:** el trabajo de esta carpeta debe producir cambios reales de código/datos/pruebas directamente en `main`; no basta con planificar ni documentar. Consultar [Directiva de trabajo real y cierre](DIRECTIVA_TRABAJO_REAL_Y_CIERRE_2026-12-03.md). Respetar el reparto de áreas y no declarar terminado lo que no esté validado.

# PRIORIDAD CORREGIDA — FASE 1 / RUNTIME-30

El objetivo prioritario de Carpeta 1 es procesar realmente los 30 idiomas en el runtime principal. La creación de idiomas ficticios, ingesta de corpus y análisis literario no desplazan esta fase. Seguir [plan de Fase 1](RESPONSABILIDAD_Y_PLAN_FASE_1_RUNTIME_30.md) y [arquitectura maestra](../ARQUITECTURA_PRIORIDADES_Y_REPARTO_30_IDIOMAS.md). Los registros históricos de CI que siguen abajo son evidencia de sus ejecuciones en ese momento; no demuestran RUNTIME-30.

---

# ALCANCE P0 DE ENTREGA — 3 DE DICIEMBRE DE 2026

Área 1 debe entregar ingesta/lectura estructural y el recorrido mínimo de creación/guardado/exportación de un idioma ficticio (fonología, escritura, reglas y léxico). Los 30 idiomas base son soporte multilingüe del sistema y no sustituyen la capacidad de crear conlangs. Ver [alcance del Área 1](PRODUCTO_Y_RESPONSABILIDAD_AREA_1.md) y [arquitectura integral](../ARQUITECTURA_PRODUCTO_Y_REPARTO_48H.md).

---


## Verificación integral más reciente — CI #4214

La ejecución [#4214](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46734886828) terminó con **success**: build/typecheck de Áreas 1, 2 y 3; auditoría de recursos base; verificación de 90 muestras; ingesta real de Área 1 en Área 2; análisis descriptivo de las 90 muestras en Área 3; suites unitarias de las tres áreas; auditoría del piloto sintético histórico e integración cruzada. La ingesta mantiene explícitamente estado parcial por revisiones/familias/variantes pendientes.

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
