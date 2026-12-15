# DATA-30 — ampliación de corpus CJK en Wikisource (2026-12-15)

## Objetivo

Aumentar corpus original de chino, japonés y coreano con textos históricos públicos, fijados por página y revisión exactas. La adquisición no se considera completada ni entrenada hasta que el flujo de GitHub Actions confirme preparación, integridad y muestras consumidas por el optimizador.

## Nuevas páginas fijadas

| Idioma | Obra / sección | pageId | revisionId | Nota |
|---|---|---:|---:|---|
| Japonés (ja) | おくのほそ道 | 21849 | 249504 | Texto original de Matsuo Bashō; edición base de 1911 por Miyake Kisen (fallecido en 1940). |
| Coreano (ko) | 훈민정음언해 | 1338 | 460083 | Texto histórico de 1459 en coreano medio y Hangul arcaico; no representa por sí solo el coreano moderno. |
| Chino (zh) | 南遊記/01 | 885057 | 2371292 | Primer capítulo de la obra Ming atribuida a 余象斗. |
| Chino (zh) | 南遊記/02 | 885058 | 1543606 | Segundo capítulo de la misma obra. |

El manifiesto pasa de 47 a 51 páginas, mantiene cobertura de 30 idiomas y registra 39 obras. Nueva versión: `2026-12-15-multilingual-wikisource-51-pages-30-languages-39-works`.

## Derechos y trazabilidad

- La obra subyacente de cada entrada se revisa por separado de la transcripción digital.
- Las obras históricas indicadas son de dominio público en Brasil conforme al plazo del artículo 41 de la Ley 9.610/1998.
- La capa de transcripción de Wikisource se fija como CC BY-SA 4.0; deben conservarse atribución y compartir-igual.
- En japonés se considera también la edición base de 1911 y la muerte documentada del editor Miyake Kisen en 1940.
- En coreano se conserva la etiqueta de texto histórico (coreano medio / Hangul arcaico); no se mezcla sin etiqueta con datos de coreano moderno.
- La revisión es asistida por IA; no se presenta como revisión humana independiente ni certificación jurídica.
- Se fijan pageId, revisionId y licencia. La descarga debe abortar si cualquiera cambia.

## Corrección operativa del flujo

El workflow de adquisición todavía consume una ruta histórica fija para el paquete Wikisource. El script ahora conserva la ruta canónica bajo la nueva versión y genera una copia privada temporal de compatibilidad en la ruta histórica que espera el workflow. El paquete debe conservar la versión canónica leída desde los registros preparados; la ruta antigua es solamente un alias de ejecución y no cambia la procedencia ni la versión del corpus.

## Línea base previa a la ampliación (ejecución 2026-12-15)

El recibo del optimizador BPE seleccionado registró 102.146 documentos en el conjunto de entrenamiento y 14.977 muestras externas consumidas: 10.364 Tatoeba CC0, 2.570 Wikisource y 2.043 IndicCorpV2. Las 2.820 muestras externas informadas para el modelo de caracteres pertenecen a ese candidato y no deben sumarse ni confundirse con el total BPE. La evaluación independiente cubrió 30 idiomas y 97 variantes.

| Idioma | Muestras externas BPE | Perplexity | Bits/byte |
|---|---:|---:|---:|
| ar | 115 | 28,99 | 2,635 |
| bn | 800 | 27,56 | 1,760 |
| cs | 217 | 30,05 | 4,488 |
| da | 800 | 13,37 | 3,684 |
| de | 800 | 18,87 | 4,173 |
| el | 64 | 26,80 | 2,617 |
| en | 800 | 16,84 | 4,074 |
| es | 800 | 15,62 | 3,845 |
| fa | 64 | 25,64 | 2,560 |
| fr | 800 | 20,38 | 4,154 |
| he | 800 | 20,32 | 2,472 |
| hi | 800 | 32,78 | 1,953 |
| id | 64 | 15,75 | 4,040 |
| it | 738 | 15,72 | 3,913 |
| ja | 202 | 457,70 | 3,009 |
| ko | 64 | 137,21 | 2,822 |
| nl | 800 | 16,50 | 4,013 |
| no | 256 | 12,81 | 3,541 |
| pl | 800 | 38,76 | 4,930 |
| pt | 727 | 14,63 | 3,811 |
| ro | 64 | 30,41 | 4,348 |
| ru | 800 | 20,86 | 2,397 |
| sv | 800 | 16,60 | 3,900 |
| ta | 800 | 19,38 | 1,529 |
| th | 128 | 70,74 | 2,126 |
| tr | 64 | 22,30 | 4,247 |
| uk | 800 | 23,11 | 2,510 |
| ur | 800 | 19,71 | 2,383 |
| vi | 64 | 38,42 | 3,743 |
| zh | 146 | 774,02 | 3,250 |

La tabla muestra una prioridad doble: bajo consumo externo en ja/ko/zh y bajo desempeño por bits/byte en pl/cs/ro/tr/de/fr/en. El volumen de 800 es el cupo observado en esta selección BPE, no una medida de calidad ni de suficiencia lingüística. Las métricas de perplexity entre idiomas con escrituras y segmentación distintas no deben compararse como si fueran una escala universal; se usan principalmente para comparar versiones del mismo idioma y variante con idéntico conjunto held-out.

## Criterios de aceptación de esta tanda

1. Las cuatro páginas fijadas pasan validación de metadatos, revisión exacta y licencia CC BY-SA 4.0.
2. El corpus preparado contiene las cuatro páginas y conserva UTF-8, hashes y procedencia.
3. El informe agregado confirma páginas preparadas y cobertura lingüística, sin publicar texto privado.
4. El recibo del optimizador confirma muestras reales de Wikisource; documentos adquiridos o preparados no se cuentan como entrenamiento por sí solos.
5. Se comparan bits por byte y perplexity en evaluación independiente para los 30 idiomas y 97 variantes. No se declara mejora si las métricas no la demuestran.


## Recuperación de adquisición por página

La adquisición fijada ahora mantiene checkpoints privados independientes para metadatos y HTML de cada par `pageId/revisionId`, bajo `.private-training-corpus/.checkpoints/<datasetVersion>/`. Cada archivo conserva el cuerpo únicamente en el área privada, junto con SHA-256, etapa y pins exactos; los archivos se escriben de forma atómica con permisos restrictivos. Una etapa solo se reutiliza si coinciden versión de esquema, página/revisión esperadas y hash. Si el checkpoint está ausente, corrupto o no coincide, se vuelve a descargar únicamente esa etapa; las demás etapas verificadas se conservan.

La prueba automatizada `resumes pinned pages from private hash-verified checkpoints and refetches only a corrupt stage` confirma que, al corromper el HTML de una página, se reutilizan los dos metadatos y el HTML sano, y solo se vuelve a descargar el HTML dañado. No se incluyen textos ni identificadores individuales en el informe agregado.

## Estado de validación de esta revisión

- Carpeta 2: 2.445 pruebas aprobadas, 0 fallos.
- Auditoría de fuentes externas: 9 pruebas aprobadas, 0 fallos.
- Suite adicional de integración lingüística: 1.580 pruebas aprobadas, 0 fallos.
- Integración narrativa áreas 2–3: aprobada.
- Integración contractual áreas 1–2–3: aprobada.
- Primera adquisición ejecutada: 51/51 páginas preparadas en 30 idiomas; licencias de transcripción verificadas: 50 CC BY-SA 4.0 y 1 CC BY-SA 3.0. El primer intento no llegó al optimizador porque el directorio privado quedó fuera de `2/`; se corrigió la ruta predeterminada. La nueva ejecución con salida dentro de `2/.private-training-corpus` y checkpoints está en curso. Todavía no se declara consumo real de Wikisource ni mejora de métricas hasta validar el recibo del optimizador y la evaluación independiente de 30 idiomas/97 variantes.


## Auditoría de Tatoeba CC0 — exportación oficial 2026-12-12

La descarga oficial de `sentences_CC0.csv` terminó correctamente: 41.878.100 bytes, SHA-256 `f0638ae2554c98fd1d9ffcd0c0036f1da2c3d38514b25c6d3cf1208b149fa5dc`, 86.970 registros aceptados y 475.363 rechazados por las reglas de importación. No hubo duplicados de texto; todos los registros aceptados conservaron licencia CC0-1.0 y se prepararon para entrenamiento, sin ajuste de perfiles ni publicación del texto.

La cobertura de este export no basta por sí sola para DATA-30: solo representó 20 idiomas base y 20 de los 97 tags objetivo; 0 registros tenían tag regional explícito y los 86.970 entraron con fallback al idioma base. Entre los volúmenes más débiles: ja=2, zh=1, ar=2, cs=4, no=5, pt=17, it=19, es=37, de=46 y ko no estuvo representado. Faltaron por completo fa, id, ko, vi, el, ro, th, ta, ur y tr. Esto justifica no usar Tatoeba como única fuente y priorizar Wikisource, IndicCorpV2 y fuentes adicionales con autorización verificable. La cobertura de documentos no equivale a cobertura de variantes ni a competencia lingüística.


## Fuente candidata adicional: Mozilla Common Voice 27.0

La documentación oficial de Mozilla indica que, desde Common Voice 23.0, las descargas se realizan exclusivamente mediante Mozilla Data Collective; cada registro del conjunto contiene una fila TSV con el texto y una ruta de audio, y las licencias de los conjuntos de idioma son CC0 (salvo conjuntos específicos con otra licencia). Referencias: https://common-voice.github.io/common-voice-docs/en/datasets/ y https://common-voice.github.io/common-voice-docs/en/datasets/data-rights/.

Decisión DATA-30: mantener Common Voice como candidato para extracción solo de texto, pero no incorporarlo al entrenamiento automatizado hasta confirmar una ruta pública de descarga sin credenciales ni secretos y validar la licencia del locale exacto. Esta comprobación no bloquea Tatoeba, Wikisource ni IndicCorpV2.


## Ampliación de la muestra de entrenamiento del tokenizador

El presupuesto del tokenizador pasa de 192 a 512 documentos por idioma base, alineándose con el límite de 512 documentos por idioma del corpus BPE de entrenamiento. La selección sigue siendo determinista, reparte documentos entre variantes regionales y balancea familias de procedencia antes de fuentes individuales. Esto aumenta la diversidad de texto observada por el vocabulario, especialmente importante para caracteres CJK, sin elevar el límite de 4.096 tokens ni reducir los conjuntos held-out. El checkpoint del tokenizador cambia de `multilingual-bpe-tokenizer-v0-3` a `v0-4` para forzar la reconstrucción y evitar reutilizar silenciosamente un vocabulario anterior. La nueva prueba comprueba 512 documentos por idioma en cuatro idiomas y dos variantes por idioma, incluyendo ambas familias de fuente.


## Optimización de latencia de adquisición Wikisource

Se redujo el intervalo predeterminado entre solicitudes HTTP consecutivas de 3.000 ms a 1.000 ms, conservando una pausa entre la verificación de metadatos y la descarga HTML y otra entre páginas. La tasa sigue siendo secuencial y limitada a aproximadamente una solicitud por segundo; no se introdujo concurrencia ni se relajaron reintentos, límites de tamaño, pins de revisión, comprobaciones de hash o validación de licencia. La prueba de integración ahora comprueba el intervalo predeterminado de 1.000 ms usando un reloj simulado, sin añadir esperas reales al conjunto de tests.

Este ajuste reduce la espera artificial por página de aproximadamente seis a dos segundos cuando ambas etapas requieren descarga. Las ejecuciones ya iniciadas conservan su configuración original; el ahorro solo se podrá medir en una nueva adquisición completada. El código no afirma todavía una mejora de tiempo real observada.


La prueba de selección de 512 documentos se reforzó con muestras de texto en escritura nativa: japonés (`奥の細道`), coreano (`훈민정음`) y chino (`南遊記`), además de inglés. Verifica que la selección balanceada conserva esas cadenas sin pérdida y mantiene 256 documentos por cada una de dos variantes sintéticas de prueba por idioma y ambas familias de procedencia. Son fixtures de prueba, no nuevos documentos de corpus ni afirmaciones de cobertura regional real.
