# DATA-174 — ampliación a seis idiomas de las adquisiciones humanas privadas DATA-163

**Fecha:** 4 de diciembre de 2026  
**Repositorio:** `jmpixelapp-jpg/desarrollo`, Área 2, rama `main`  
**Workflow:** [DATA-163 run 47444954850](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47444954850)  
**Commit de catálogo corregido y ejecutado:** `de6a7a07c1842df3f64b54563fbb29034b060c4d`  
**Resultado del workflow:** `success`

## 1. Cambio incorporado

Se amplió la lista de muestras de prueba privada con `it-i-canti-leopardi-1920-pd-cc0`, una muestra italiana de *I Canti* de Giacomo Leopardi, basada en la cuarta edición Hoepli de Milán de 1920, editada por Michele Scherillo. El catálogo registra la obra, la edición y la capa de transcripción por separado, fija el commit upstream, conserva el `source_note` exacto (incluidas las barras invertidas del manifiesto), verifica la evidencia CC0 y declara la calidad OCR conocida. El fixture, test loop, selector de ejecución, staging separado, resumen agregado y limpieza del workspace italiano quedaron añadidos al flujo DATA-163.

El primer intento de CI con el nuevo registro detectó correctamente una divergencia de dos caracteres en la nota `source_note` respecto al manifiesto fijado. Se corrigió el catálogo preservando el valor exacto del manifiesto; no se cambió la validación del adaptador ni se relajó ningún gate. La segunda ejecución confirmó la adquisición italiana.

## 2. Resultados medidos por idioma base

| Idioma base | Bytes de fuente | Puntos de código | Advertencias | Documentos completos | Parciales | Auditoría |
|---|---:|---:|---:|---:|---:|---|
| `ta` | 242.149 | 90.253 | 33 | 1 | 0 | passed |
| `es` | 398.336 | 387.660 | 54 | 1 | 0 | passed |
| `en` | 169.479 | 169.137 | 26 | 1 | 0 | passed |
| `fr` | 207.502 | 198.439 | 27 | 1 | 0 | passed |
| `pt` | 371.322 | 364.716 | 52 | 1 | 0 | passed |
| `it` | 147.852 | 146.677 | 27 | 1 | 0 | passed |
| **Total** | **1.536.640** | **1.356.882** | **219** | **6** | **0** | **6/6 passed** |

En las seis adquisiciones se verificó el SHA-256 de la fuente y la evidencia de derechos/CC0 configurada para esa fuente. Cada workspace generó un informe individual con `resourceCount=1`, `distinctTextCount=1`, `completeDocumentCount=1`, `partialDocumentCount=0` y `coverageStatus=incomplete`. El informe privado de cada idioma demuestra que su documento pudo recibirse y procesarse; no representa la cobertura completa del catálogo.

## 3. Resultado específico de italiano

- ID: `it-i-canti-leopardi-1920-pd-cc0`.
- Idioma base y tag evaluado: `it`.
- Edición fuente: Hoepli, cuarta edición, Milán 1920.
- Fuente: transcripción Markdown de Project Gutenberg eBook 55236, fijada a upstream commit `9b46e42725b2a7409d057eed93498682a3801099`.
- Bytes adquiridos: 147.852; puntos de código observados: 146.677; documento completo: 1; parcial: 0.
- `auditStatus=passed`; SHA-256 verificado; evidencia CC0 coincidente; 27 advertencias.
- Entre las categorías observadas aparecen una señal `language-fit-mixed`, una `language-profile-limit`, una `direction-heuristic-limit`, una `point-unit-vs-word-limit` y una `script-observation-limits`; las 22 advertencias restantes se agrupan como `other-layer-warning`. Esto requiere revisión de idioma/superficie y no equivale a una aprobación lingüística.
- La fuente declara una corrección OCR puntual y retirada de un índice de front matter. No hay cotejo integral certificado con los escaneos ni revisión por hablante nativo; no es gold.

## 4. Calidad conocida y tratamiento

- `ta`: mantener revisión de ajuste de escritura/lengua y marcas ortográficas observadas.
- `es`: la fuente es OCR con discrepancias conocidas y correcciones manuales basadas en escaneos; necesita cotejo de calidad adicional.
- `en`: transcripción respaldada por escaneos de una primera edición; el paso técnico no sustituye la revisión de fidelidad.
- `fr`: la edición incluye prefacio y notas editoriales; separarlos de la voz autoral antes de usar el texto en pruebas narrativas.
- `pt`: transcripción histórica con correcciones estructurales de encabezados y números de página conocidas.
- `it`: edición histórica con OCR; conservar las señales `language-fit-mixed` y de superficie para revisión.

Las advertencias son señales de observación y no fallos del job. No deben borrarse para aumentar puntuaciones, ni convertirse automáticamente en revisiones positivas. Los informes agregados no contienen texto fuente, títulos, nombres de autores, URLs de adquisición, identificadores de documento, hashes ni paths privados.

## 5. Alcance y restricciones

- Seis rutas privadas de adquisición comprobadas: `ta`, `es`, `en`, `fr`, `pt`, `it`.
- Seis documentos completos, cero parciales; seis auditorías técnicas aprobadas.
- Seis workspaces independientes; la limpieza del job terminó `success`.
- No se dejó un corpus humano combinado persistente ni se incorporaron los textos al inventario DATA-30.
- Los informes individuales indican cobertura `incomplete`. No es cobertura humana total 6/30 del inventario ni cobertura 6/30 de las 97 variantes.
- El `pt-BR` de origen de la obra portuguesa no acredita la variante regional `pt-BR`; el registro contabiliza sólo `pt`.
- Ninguna muestra se declara gold, benchmark semántico, revisión nativa, dato de entrenamiento, runtime o contenido de producto.
- No se cambian `G-DATA-30`, `G-EXTRACT-30`, RUNTIME-30 ni se desbloquea COMPRENSIÓN-30.

## 6. CI de otras áreas observado en paralelo

En el commit concurrente más reciente `9d9b237e1f599ba0eeb8c061c39f7d03bc5ba39e`, el workflow de calidad de Área 3 terminó `failure` en su type-check con `TS2741` en `src/character-dialogue-finding-adapter.ts(33,7)`: falta la propiedad `answer-linked-question-ambiguous` en un `Record` exhaustivo. Es una modificación/validación separada de Área 3 que ocurrió en paralelo; el flujo DATA-163 ejecutado en `de6a7a0` terminó `success`. No se modificó `3/` como parte de DATA-173/DATA-174.

## 7. Próximos pasos

1. Revisar las 219 advertencias, priorizando `language-fit-mixed` y errores de OCR/superficie; preservar las transcripciones originales y registrar cualquier corrección en una capa separada con su propia procedencia.
2. Ampliar las fuentes humanas revisadas a nuevos idiomas base. Próxima candidata documental: sueco `sv`, *Bannlyst* (1918) de Selma Lagerlöf, alojada por Litteraturbanken con declaración CC0 y nota de ausencia de cambios textuales; antes de automatizarla se debe inspeccionar la interfaz de descarga/e-text, fijar el artefacto y comprobar la capa de transcripción.
3. Seguir separando las pruebas por idioma, fuente, edición y licencia. No inferir variantes regionales desde una etiqueta del proveedor.
4. Mantener bloqueadas las fases de interpretación y comprensión hasta que DATA-30/EXTRACT-30 cumplan sus condiciones completas.

## 8. Referencias y artefactos

- DATA-163 CI: https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47444954850
- Registro italiano: `2/docs/DATA_173_IT_LEOPARDI_HOEPLI_1920_PRIVATE_PD_CC0_SAMPLE.md`
- Catálogo de fuentes: `2/data/human-test-corpus/verified-github-source-catalog.json`
- Test de adquisición: `2/tests/acquire-human-pd-cc0-github-test-corpus.test.mjs`
- Workflow DATA-163: `.github/workflows/area2-data163-human-pd-cc0.yml`
- Estado de Fase 2: `2/ESTADO_FASE_2_DATOS_30_IDIOMAS.md`
- Litteraturbanken, *Bannlyst* (1918), e-text CC0: https://litteraturbanken.se/f%C3%B6rfattare/Lagerl%C3%B6fS/titlar/Bannlyst/sida/355/etext?om-boken=
- Svenska Akademien, Selma Lagerlöf (1858–1940): https://www.svenskaakademien.se/svenska-akademien/ledamotsregister/selma-lagerl%C3%B6f

Este informe registra una prueba de adquisición técnica privada. No constituye asesoramiento jurídico ni certificación lingüística.
