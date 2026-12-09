# DATA-224 — reproducción de ablación y prioridades por idioma (2026-12-09)

**Área:** 2 — DATA-30 / motor neuronal propio  
**Workflow:** https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48290294832  
**Job:** 148255700263  
**Commit evaluado:** 8054ce3aaef972ec66be317c9ff8d128bff05680  
**Estado:** adquisición, entrenamiento, evaluación, verificación y limpieza completados; CI success.

## 1. Adquisición y entrenamiento reproducidos

- DATA-77 original: 457 documentos.
- Tatoeba CC0-1.0, snapshot 2026-12-08: 86.954 documentos / 20 idiomas; SHA-256 `93b98ffd37a3cf122fc7737831bea294c0f0bcee0339ad202a9fb5f43634596f`.
- Wikisource: 35 páginas / 33 obras / 30 idiomas base; 34 transcripciones CC BY-SA 4.0 y 1 CC BY-SA 3.0. Obra subyacente y licencia de transcripción se validan por separado; la revisión IA no es certificación legal independiente.
- Total: 87.446 documentos train-only.
- Calibración y evaluación DATA-77: 30 idiomas / 97 variantes; holdout 5.000 muestras.
- Los dos modelos se compararon con la misma semilla, hiperparámetros y holdout. Selección experimental: vocabulario 2.048, embedding 8, hidden 16, contexto 8, 2 épocas, seed 30120826.
- Generación mecánica: 30/30 idiomas. No es evaluación de fluidez, comprensión ni razonamiento.
- Staging privado, checkpoints e informes temporales eliminados al finalizar el job.

## 2. Resultado global en holdout

| Métrica | DATA-77 solo | DATA-77 + Tatoeba + Wikisource |
|---|---:|---:|
| Documentos de entrenamiento | 457 | 87.446 |
| Cross-entropy | 4,17451 | 3,92408 |
| Perplejidad | 65,00797 | 50,60647 |
| Exactitud siguiente carácter | 16,82 % | 20,78 % |
| Objetivos desconocidos | 153 | 254 |

Deltas aumentado menos baseline: cross-entropy −0,25043; perplejidad −14,40150; exactitud +3,96 puntos porcentuales. Los objetivos desconocidos aumentaron 153 → 254 y siguen siendo una deuda técnica.

## 3. Resultado por idioma: no uniforme

Se calculó el delta de cross-entropy aumentado menos baseline en las 30 lenguas base, sobre 128 muestras por idioma:

- **12/30 mejoraron** cross-entropy: chino (−2,351), coreano (−1,941), tamil (−0,626), japonés (−0,124), bengalí (−0,097), hindi (−0,059), vietnamita (−0,053), noruego (−0,052), indonesio (−0,047), portugués (−0,045), hebreo (−0,041) y sueco (−0,035).
- **18/30 empeoraron**: ruso (+0,420), tailandés (+0,261), polaco (+0,253), ucraniano (+0,231), francés (+0,202), urdu (+0,183), danés (+0,177), inglés (+0,169), árabe (+0,167), alemán (+0,151), turco (+0,130), neerlandés (+0,120), checo (+0,115), persa (+0,105), español (+0,095), griego (+0,040), rumano (+0,036) e italiano (+0,035).

Estos valores son diagnósticos de un experimento pequeño (128 muestras por idioma), no una estimación definitiva de calidad. No se deben usar para afirmar que un corpus perjudica permanentemente una lengua. Sí justifican dejar de optimizar solo el promedio global y añadir balance de muestreo y selección por idioma/variante en calibración.

## 4. Correcciones y prioridades inmediatas

1. Evitar que los idiomas de gran volumen dominen el muestreo de entrenamiento; incorporar cuotas por idioma y variante, manteniendo límites por documento y deduplicación.
2. Priorizar auditoría de la distribución y calidad del train para ruso, tailandés, polaco, ucraniano, francés, urdu, danés, inglés, árabe y alemán, que mostraron las mayores regresiones en este holdout.
3. Ampliar el inventario real de documentos por idioma y obra independiente; 35 páginas Wikisource no son una cobertura equilibrada aunque estén presentes los 30 idiomas.
4. Medir caracteres desconocidos por idioma/variante y ampliar vocabulario solo si gana en calibración sin degradar otras lenguas.
5. Mantener el holdout intacto; selección de hiperparámetros solo con calibration.
6. No cambiar el candidato seleccionado hasta que una nueva ablación controlada demuestre mejora.

## 5. Fuentes adicionales investigadas; aún no incorporadas

- **HPLT Monolingual v3.0:** catálogo oficial de 198 combinaciones idioma/escritura, shards JSONL Zstandard, mapas por idioma y checksums MD5. El sitio declara CC0 para el empaquetado de los datos, pero aclara que HPLT no es propietario del texto subyacente y que el usuario debe cumplir la ley aplicable. Por ello **no se tratará el texto extraído como CC0 automáticamente**; antes de incorporarlo se necesita filtro por fuente/obra y evidencia de derechos. Fuente: https://hplt-project.org/datasets/v3.0
- **Multilingual Open Text (MOT):** el paper y el repositorio del proyecto describen noticias de Voice of America en 43 idiomas; el material fuente se declara de dominio público y la colección CC BY 4.0. Incluye varios idiomas de la lista DATA-30 con pocos recursos, como bengalí, griego, indonesio, coreano, mandarín, persa, tailandés, turco, urdu y vietnamita. Es una candidata prioritaria para un adaptador selectivo con atribución, pins, hash, filtro de idioma y staging privado; todavía no se descargó ni se entrenó con ella. Fuentes: https://github.com/bltlab/mot/ y https://aclanthology.org/2022.lrec-1.224/
- **PleIAs Common Corpus:** el proyecto ya contiene un lector con allowlist por documento, pero el visor de filas ha excedido el límite de memoria del servicio. No se afirma que el corpus completo haya sido adquirido. Se mantiene pendiente seleccionar shards acotados y conservar la licencia de cada fila.

## 6. Límites de interpretación

El resultado acredita que el flujo de adquisición y entrenamiento experimental se ejecutó y pasó las aserciones definidas. No acredita comprensión narrativa, razonamiento general, calidad humana, cobertura equilibrada de corpus ni preparación para producción. Se mantienen `humanGold=false` y `productionEligible=false`.
