# DATA-262 — cobertura de adquisición externa combinada: 30/30 idiomas base

**Fecha:** 2026-12-07  
**Área:** DATA-30, carpeta 2  
**Objetivo de referencia:** registro de 30 idiomas base y 97 variantes exactas.

## Hallazgo verificado

Al combinar dos campañas independientes de adquisición externa, existe presencia de al menos un conjunto de datos admisible para cada uno de los 30 códigos base del catálogo DATA-30. Esta es una cobertura de **presencia de fuente por idioma**, no una afirmación de volumen suficiente, dominio lingüístico ni checkpoint unificado.

### Fuente A — Tatoeba CC0, 20 idiomas

Workflow #47790934363, artefacto ID `16047286780`, ZIP SHA-256 `bdffc866c5652420d78393beea5f516052c71ba9e8652e61fda319b59336bd3c`.

Códigos observados:
`ar, bn, cs, da, de, en, es, fr, he, hi, it, ja, nl, no, pl, pt, ru, sv, uk, zh`.

- 2.959 frases originales aceptadas de 86.963 elegibles en el export CC0.
- Solo frases originales; no traducciones, audio ni metadatos de colaboradores.
- La cantidad por idioma es muy desigual: por ejemplo ar=2, ja=2, zh=1, cs=4, no=5, mientras en/fr/ru/bn llegan a 500. Por tanto, la presencia 20/20 no equivale a volumen útil uniforme.
- No se infieren variantes regionales.

### Fuente B — ELTeC-rom + MOT v1.11 + Tamil IndicCorpV2 CC0, 10 idiomas adicionales

Workflow #47790425926, job de adquisición/entrenamiento específico terminado success; artefacto ID `16050523215`, ZIP SHA-256 `4fc1a9b9677d4b13f8a09c79dc6a9d3f3dbebde8abf1c480017ba89a14257e7d`.

Códigos adicionales:
- ELTeC-rom: `ro` — 88 documentos elegibles aceptados.
- MOT v1.11: `el, fa, id, ko, th, tr, ur, vi` — 8 idiomas, 1.172.295 documentos leídos y 815.866 usados.
- Mozhi / IndicCorpV2 CC0: `ta` — 63 shards, 546.966 filas leídas, 33.201 rechazadas por derechos y 294.651 documentos elegibles.

Por idioma se seleccionaron 2.000 ejemplos train, 500 dev y 500 test para el piloto de continuación débil.

## Comprobación contra el catálogo

La unión de los 20 códigos Tatoeba y los 10 códigos adicionales coincide exactamente con la lista `SOURCE_CORPUS_LANGUAGE_CODES` del catálogo:
`en, zh, es, fr, de, ru, ja, pt, it, ar, ko, nl, hi, bn, ur, tr, pl, sv, fa, id, vi, el, he, uk, ro, cs, th, da, no, ta`.

**Resultado de adquisición por presencia:** 30/30 idiomas base observados a través de fuentes externas separadas.

## Lo que NO demuestra

- No demuestra que cada idioma tenga volumen suficiente: Tatoeba contiene varios idiomas con entre 1 y 5 frases.
- No significa que un solo checkpoint haya sido entrenado en los 30 idiomas; los pilotos tienen objetivos y checkpoints separados.
- Los entrenamientos son específicos: Tatoeba usa reconocimiento lingüístico y proxies débiles; ELTeC/MOT/Tamil usa continuación débil; UN aporta traducción supervisada en seis idiomas.
- **Variantes regionales: 0/97 demostradas por estas campañas.** Las fuentes se mapean a idiomas base y no se inventan tags regionales.
- Ninguna de estas métricas demuestra comprensión, razonamiento o competencia lingüística.

## Próximos pasos

1. Aumentar el volumen de Tatoeba en clases de baja representación o adquirir otra fuente autorizada para esos idiomas.
2. Completar entrenamiento con datos de supervisión adecuados y evaluaciones por idioma.
3. Obtener muestras y revisión humana de las 97 variantes exactas; no convertir presencia de idioma base en presencia regional.
4. Unificar los paquetes solo después de verificar licencias, deduplicación, splits por obra/documento y compatibilidad de objetivos.
5. Medir cada tarea por idioma y variante, incluyendo generación libre y evaluación humana.

