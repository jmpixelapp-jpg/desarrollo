# DATA-206 — cierre de validación cruzada y brechas reales de adquisición

**Fecha:** 15 de diciembre de 2026  
**Área:** 2 — DATA-30  
**Rama:** `data30/repair-neural-subword-ci-20261215`  
**HEAD validado:** `6f0ee21de18017c1d3b0257787180081bba41d0b`  
**PR:** [#874](https://github.com/jmpixelapp-jpg/desarrollo/pull/874)

## Validación de integración completada

En el HEAD indicado finalizaron correctamente los tres workflows relacionados:

| Workflow | ID | Resultado |
|---|---:|---|
| Integración narrativa Área 2 → Área 3 | `49623618093` | success |
| Contratos compartidos Áreas 1, 2 y 3 | `49623618122` | success |
| Baseline de entrenamiento multitarea DATA-77 | `49623618087` | success |

El workflow Área 2 → 3 completó build/typecheck independiente de Áreas 2 y 3, auditoría de unión de corpus externo para 30 idiomas, preparación y auditoría del espacio privado de intake (30 idiomas, 97 tags y 194 slots), auditoría del corpus original, suite completa de Área 2, auditoría QA 30/97, suite de Área 3 e integración real 2 → 3.

El workflow de contratos cruzados completó builds de Áreas 1/2/3, auditoría de paquetes lingüísticos, verificación de muestras originales, ingestión de recursos locales, interpretación de borradores sintéticos y las suites de las tres áreas.

DATA-77 completó su suite, entrenamiento/calibración/evaluación de ocho cabezas sobre DATA-77, comprobación de procedencia y publicación agregada. Es una validación separada: no convierte DATA-77 en corpus DATA-30 ni acredita comprensión humana.

## Estado de adquisición: no confundir catálogo con datos consumidos

Los recibos y auditorías disponibles distinguen explícitamente estas situaciones:

- **Corpus propio:** 1.940 documentos del proyecto, originales asistidos por IA; no son autoría humana ni gold.
- **Tatoeba CC0:** la evidencia de distribución fijada en el informe del 2026-12-03 registra 86.952 frases aceptadas, 20 idiomas base representados, 5 idiomas con perfil provisional, 15 con volumen bajo y 10 ausentes. Es una instantánea de distribución y no un recibo de consumo en la ejecución neuronal actual. La nueva ruta de descarga/entrenamiento Tatoeba está implementada y probada con fixtures privados, pero no se declara aquí una importación fresca ni consumo efectivo sin el recibo `trainingInput` de una ejecución con feed real.
- **Common Voice v27.0:** el registro contiene evidencia de catálogo para 33 tags y los 30 idiomas base. Los 33 paquetes aparecen como no descargados/no importados en ese registro; por tanto, la evidencia de catálogo no se cuenta como texto de entrenamiento.
- **IndicCorpV2:** integración CC0 train-only para bengalí, hindi, tamil y urdu, con revisión de commit/blob, tamaño, SHA-256, idioma y split. Su activación es explícita y su consumo se debe acreditar por recibo.
- **Common Corpus / PleIAs:** la inspección disponible es de metadatos/parquet y no de documentos adquiridos; el acceso de filas sigue bloqueado por el límite de row-group del servicio. No se cuentan documentos de esa fuente.

Ninguna de estas fuentes auxiliares altera el corpus original del proyecto ni las particiones de evaluación. Los textos externos permanecen fuera de Git y en staging privado; no se publican en informes ni artefactos CI.

## Alcance de lo validado

La CI valida construcción, pruebas, contratos y rutas de integración en el commit indicado. No certifica calidad nativa, suficiencia estadística, comprensión narrativa humana, autoría humana, ni competencia completa en las 97 variantes. El smoke test de generación verifica continuación técnica mínima, no fluidez ni razonamiento.

## Siguientes trabajos priorizados

1. Ejecutar una adquisición fresca de Tatoeba CC0 en un entorno con red y conservar su recibo agregado privado; después ejecutar el entrenador con `DATA30_EXTERNAL_TATOEBA_CC0_FEED` y verificar `trainingInput.tatoebaDocuments`, conteos por idioma/tag y consumo real por MLP y Transformer.
2. Descargar Common Voice v27.0 desde su distribución pública para los locales realmente disponibles, validar hashes/licencia/manifiestos y ejecutar entrenamiento train-only sin secretos. No marcar como disponibles los locales solo catalogados.
3. Ampliar fuentes compatibles para los idiomas con menor volumen, especialmente los 10 ausentes y los 15 de bajo volumen de la instantánea Tatoeba, sin inferir variantes regionales.
4. Mantener la brecha 30/97 visible por fuente, por idioma y por tag exacto; solo un registro con tag exacto puede aumentar cobertura regional.
5. Mantener el PR #874 sin integrar hasta que se revise el conjunto completo de cambios y sus resultados; los workflows de este HEAD ya terminaron correctamente.

## Regla de reporte

Los estados `catalogued`, `downloaded`, `prepared`, `accepted`, `selected-for-training` y `consumed-by-optimizer` son etapas distintas. Un avance solo puede promoverse a la siguiente etapa cuando exista evidencia y recibo reproducible.