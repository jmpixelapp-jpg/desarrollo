# Estado de Fase 3 — Interpretación de datos originales en 30 idiomas

**Corte de auditoría:** 2026-12-01. **Estado:** pendiente de datos base de Fase 2.

## Evidencia inspeccionada
- Carpeta 3 contiene analizadores y adaptadores para calidad textual, métricas de estilo y análisis narrativo.
- Sus fixtures sintéticos incluyen cobertura técnica para 97 etiquetas BCP-47; el README advierte que no constituyen corpus humano ni validación lingüística.
- El README describe que algunos handlers aún no están conectados y que varias integraciones requieren validación adicional.
- La existencia de analizadores, fixtures y pruebas no demuestra que se hayan interpretado lotes persistidos de la nueva Fase 2 en los 30 idiomas.

## Próximo trabajo al abrir la fase
1. Consumir únicamente los lotes base de 30 idiomas ya almacenados en Carpeta 2.
2. Ejecutar análisis por idioma y persistir resultados trazables al ID y hash del texto fuente.
3. Registrar versión de analizador, métricas, hallazgos, errores y limitaciones.
4. Probar el recorrido completo archivo → lectura → interpretación → resultado.
5. Publicar una matriz con los 30 idiomas y ejecuciones reales; cero si no existe resultado.

No declarar interpretación completada a partir de código compilado, fixtures ni ejemplos desconectados.


## Directiva vigente del propietario — objetivo de cierre 2026-12-03

El propietario ha ordenado priorizar el desarrollo directo y terminar COMPRENSIÓN-30 hoy. La ejecución debe concentrarse en interpretación funcional de escritos completos, integración y pruebas; no en planes o cambios periféricos. La instrucción operativa completa está al inicio de `PLAN_DE_TRABAJO.md`. Esta fecha objetivo no permite falsear el estado: la aceptación integral requiere evidencia válida, pruebas ejecutadas y cobertura real; los bloqueos externos se reportarán de forma explícita.


## Actualización de interpretación textual — 2026-12-03

La vertical inicial español/portugués ahora produce candidatos de proposición a nivel de oración y enlaza evidencia local de predicado, negación y modalidad. Las estructuras con varios candidatos verbales se marcan ambiguas; no se inventan roles semánticos. Esta capacidad es experimental y de inventario limitado, con pruebas sintéticas aún pendientes de ejecución/CI. No representa cobertura completa de los 30 idiomas.


## Auditoría ejecutada — 2026-12-03 (CI, commit 07238dc30992e4a33bb8b7d0bad873c8105b0f4a)

La ejecución de GitHub Actions **Area 3 Literary Analysis Quality** terminó correctamente en el run [47070501591](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47070501591). Pasaron instalación, build y pruebas unitarias de Áreas 1 y 2, type-check de Área 3, build y suite de Área 3, análisis de muestras originales y pruebas de integración entre áreas.

El artefacto `own-language-sample-analysis` fue inspeccionado. Su informe identifica el origen exacto:
- Archivo: `1/data/own-language-packs/drafts/own-original-language-samples-30-v0.1.0.jsonl`
- SHA-256: `2d8873d067cfc80d1df3ad8a04246da4915e5fa209b52891f42483b291b1cc6e`

**Resultados reproducibles del informe:**
- 30 códigos de idioma, 3 muestras sintéticas originales por idioma: 90 muestras.
- 90/90 muestras pasaron análisis superficial.
- 9/90 muestras recibieron análisis inicial de candidatos proposicionales; 81/90 se abstuvieron por idioma sin soporte.
- Los idiomas con análisis de candidatos son inglés (`en`), español (`es`) y portugués (`pt`); 27 idiomas quedaron en abstención.
- 18 candidatos proposicionales y 27 candidatos predicativos; 3 hallazgos de interpretación.
- 0 construcciones modales contabilizadas en este lote.

**Límite de validez:** el propio informe clasifica las muestras como borradores originales generados por el asistente, no corpus empírico, no revisadas por humanos, sin anotación gold y sin texto de terceros copiado. Por tanto, este resultado prueba ejecución técnica del pipeline sobre muestras sintéticas, no comprensión validada, ni cobertura interpretativa de 30 idiomas, ni rendimiento sobre corpus real.

**Próximo trabajo prioritario:**
1. Conectar la ingestión de lotes empíricos licenciados de Área 1/2 con el intérprete y el ledger de Área 3, preservando ID, idioma y hash de origen.
2. Ampliar la interpretación de escritos completos más allá de candidatos de predicado: alcance de negación/modalidad, relaciones entre proposiciones, participantes, correferencia y causalidad con evidencia trazable.
3. Mantener abstención explícita en idiomas sin cobertura; no convertir fixtures de 30 idiomas en afirmaciones de soporte.
4. Añadir evaluación gold adjudicada por revisores competentes por idioma antes de calcular métricas de comprensión.

El estado de cierre continúa **parcial**: CI técnica aprobada para el commit citado; comprensión empírica multilingüe no validada.


## Corrección del alcance de la auditoría — 2026-12-03

La inspección del informe y del código detectó que el script de análisis de muestras solo invocaba el intérprete para `en`, `es` y `pt`, aunque el motor y sus pruebas ya incluían candidatos de predicado/proposición y negación discontinua francesa `ne...pas`. Se corrigió `3/scripts/analyze-own-language-sample-drafts.mjs` para incluir también `fr` y actualizar las listas de idiomas con análisis y de abstención.

- Commit de corrección: `9383da040e3a28b31bc1caeb129bb50f43096983`.
- El resultado previo (9/90 muestras, 3 idiomas) sigue siendo la evidencia del run anterior, no se presenta como resultado de esta corrección.
- La nueva cifra de análisis francés queda pendiente de la ejecución CI disparada por este commit y de la inspección de su artefacto.
- Esta ampliación solo aprovecha las reglas francesas explícitas existentes; no amplía el soporte a los otros 26 idiomas ni convierte las muestras sintéticas en corpus empírico.
