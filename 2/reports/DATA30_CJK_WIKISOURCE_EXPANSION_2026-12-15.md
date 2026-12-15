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

## Línea base previa a la ampliación

En el entrenamiento multifuente anterior, el modelo BPE seleccionado consumió 14.977 muestras externas. La distribución externa por idioma base incluía aproximadamente 146 muestras zh, 202 ja y 64 ko. El modelo de caracteres contabilizó 2.820 muestras externas; esa cifra corresponde solo a ese modelo y no al consumo total del entrenamiento BPE.

## Criterios de aceptación de esta tanda

1. Las cuatro páginas fijadas pasan validación de metadatos, revisión exacta y licencia CC BY-SA 4.0.
2. El corpus preparado contiene las cuatro páginas y conserva UTF-8, hashes y procedencia.
3. El informe agregado confirma páginas preparadas y cobertura lingüística, sin publicar texto privado.
4. El recibo del optimizador confirma muestras reales de Wikisource; documentos adquiridos o preparados no se cuentan como entrenamiento por sí solos.
5. Se comparan bits por byte y perplexity en evaluación independiente para los 30 idiomas y 97 variantes. No se declara mejora si las métricas no la demuestran.
