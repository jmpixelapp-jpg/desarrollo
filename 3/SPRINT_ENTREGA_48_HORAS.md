# REGISTRO HISTÓRICO DE SPRINT — FASE 3 / COMPRENSIÓN-30

> **Precedencia vigente (2026-12-06):** este sprint conserva su planificación, resultados y decisiones de la fecha original. La frase histórica «después de las puertas RUNTIME-30 y DATA-30» no ordena esperar para iniciar desarrollo: Área 3 trabaja simultáneamente con Áreas 1 y 2; las puertas condicionan únicamente integración y aceptación que dependan de sus entradas. La autorización vigente permite utilizar corpus externos como datos para desarrollo, entrenamiento propio, calibración, regresión y evaluación cuando los derechos y términos del release concreto lo permitan. Ver [política de corpus externos](docs/POLITICA_USO_CORPUS_EXTERNOS_COMPRENSION_30.md) y [regla de desarrollo paralelo](../DESARROLLO_PARALELO_3_AREAS.md).

Carpeta 3 es responsable de comprender los escritos en los 30 idiomas. Debe incluir comprensión lingüística y narrativa, diálogos, entidades, acciones, interacciones, relaciones, tramas, cronologías y continuidad. Seguir [plan de Fase 3](RESPONSABILIDAD_Y_PLAN_FASE_3_COMPRENSION_30.md) y [arquitectura maestra](../ARQUITECTURA_PRIORIDADES_Y_REPARTO_30_IDIOMAS.md). Las métricas descriptivas y fixtures sintéticos mencionados abajo no acreditan comprensión completa.

---

# ALCANCE P0 DE ENTREGA — 3 DE DICIEMBRE DE 2026

Área 3 debe demostrar una operación integrada de análisis de coherencia/continuidad sobre el mundo, personajes, eventos y cronología de Área 2, con hallazgos trazables y sin modificar el canon. Debe integrarse a la demo del producto. Ver [alcance del Área 3](PRODUCTO_Y_RESPONSABILIDAD_AREA_3.md) y [arquitectura integral](../ARQUITECTURA_PRODUCTO_Y_REPARTO_48H.md).

---


## Verificación integral más reciente — CI #4214

La ejecución [#4214](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46734886828) terminó con **success**: build/typecheck de Áreas 1, 2 y 3; auditoría de recursos base; verificación de 90 muestras; ingesta real de Área 1 en Área 2; análisis descriptivo de las 90 muestras en Área 3; suites unitarias de las tres áreas; auditoría del piloto sintético histórico e integración cruzada. La ingesta mantiene explícitamente estado parcial por revisiones/familias/variantes pendientes.

# Carpeta 3 — Sprint de entrega de 48 horas

**Fecha límite objetivo global del sprint histórico: 3 de diciembre de 2026 (ya transcurrida).** Esta sección describe la integración prevista para ese sprint: interpretación de snapshots de Carpeta 2 con procedencia e integridad comprobables. No prohíbe el uso separado de corpus externos autorizados conforme a la política vigente de COMPRENSIÓN-30.

## Informe de interpretación generado — CI #4207

El paso `Interpret original synthetic drafts across all 30 languages` de CI #4207 terminó correctamente: **90/90 muestras analizadas, 30/30 idiomas, 3 muestras por idioma**, con `style-metrics` y `text-quality`; 1 hallazgo candidato total. El informe JSON se generó en el directorio temporal del runner (no se añadió al repositorio) y registra hash de origen `2d8873d067cfc80d1df3ad8a04246da4915e5fa209b52891f42483b291b1cc6e`. La clasificación mantiene `empiricalCorpus=false`, `humanReviewed=false` y `gold=false`. La CI integrada #4207 terminó con **success**, incluidas las suites de Áreas 1, 2 y 3 y las pruebas de integración cruzada: [resultado final](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46734352168).

## Interpretación descriptiva 30/30 validada — CI #4201

[GitHub Actions #4201](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46733918021) terminó con **success**. La prueba cruzada leyó los 90 textos sintéticos originales de Área 1 y ejecutó `analyzeStyleMetrics` para los 30 idiomas (3 muestras por idioma). Se amplió el soporte de `style-metrics` a todos los códigos base, con segmentación de palabras `Intl.Segmenter` y puntuación terminal CJK/árabe/índica. Esto es interpretación descriptiva, no un corrector lingüístico completo.

Se añadió también `scripts/analyze-own-language-sample-drafts.mjs`, que ejecuta métricas y `text-quality` y genera un informe JSON trazable sin copiar los textos al informe. El nuevo workflow #4207 ejecuta ese informe; resultado pendiente.

## CI integrada completada y siguiente incremento

[GitHub Actions #4193](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46733201382) pasó build/typecheck, suite completa de Carpeta 3 y pruebas de integración existentes (incluida la ruta real 1→2→3). Se identificó que el motor `style-metrics` solo aceptaba en/es/pt, aunque el contrato general ya enumeraba los 30 idiomas. Se amplió la métrica descriptiva a los 30 códigos con segmentación de palabras de `Intl.Segmenter` cuando el runtime la ofrece, fallback explícito y finales de oración CJK/árabe/índicos. Se añadió una prueba de integración que consume los 90 borradores de Carpeta 1 y comprueba 3 por idioma. **Validación de este nuevo cambio pendiente en CI #4201.**

## Trabajo P0
1. Verificar el contrato de entrada y los formatos de datos emitidos por Carpeta 2.
2. Conectar la carga del lote base de 30 idiomas con los analizadores existentes; no afirmar integración completa donde solo hay adaptadores parciales.
3. Ejecutar interpretación sobre muestras originales de cada uno de los 30 idiomas.
4. Guardar resultados reproducibles con ID de entrada, idioma, versión del analizador, hallazgos, evidencia y estado (incluido abstenerse/no soportado).
5. Añadir pruebas end-to-end que recorran Carpeta 1 → Carpeta 2 → Carpeta 3 por idioma y reporten cobertura.

## Criterio de salida
30/30 idiomas procesados o con limitación explícita y comprobable; resultados persistidos y trazables; pruebas de integración y suite de Carpeta 3 aprobadas. No confundir fixtures sintéticos históricos ni adaptadores parciales con interpretación de un lote nuevo.

## Evidencia CI al inicio
En integración #4171, build/typecheck y suite de Carpeta 3 pasaron y las 21 pruebas actuales de integración pasaron. Eso demuestra rutas existentes concretas, no interpretación de datos nuevos en los 30 idiomas. [Ver ejecución](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46732018295).

**Regla del sprint:** ejecutar el motor sobre el nuevo lote y producir resultados medibles; documentación sola no cuenta como avance.
