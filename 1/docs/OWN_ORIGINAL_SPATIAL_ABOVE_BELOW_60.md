# DATA-98 — Localización espacial arriba/abajo en 30 idiomas

**Lote:** OWN-BASE-SPATIAL-ABOVE-BELOW-60-2026-12-02  
**Contenido:** 60 borradores originales: una ubicación superior y otra inferior por cada idioma base.

## Diseño

Los pares sitúan una lámpara respecto de un escritorio o una repisa. La relación vertical se expresa mediante recursos propios de cada lengua; no se presupone equivalencia directa de preposiciones ni una misma orientación conceptual. Pueden intervenir adposiciones, casos, partículas, verbos locativos o marcos de referencia. Deben revisarse contacto, soporte, orientación y selección léxica por variedad.

## Procedencia y límites

Textos redactados específicamente para Motor Literario con asistencia de IA y directamente en la lengua objetivo, sin copiar datasets ni textos de terceros. Son borradores candidatos pendientes de revisión nativa, regional, cultural, de derechos y privacidad. No constituyen corpus empírico ni gold y no se integran en paquetes activos (`packageIntegration=false`). No alteran DATA-30, RUNTIME-30 ni COMPRENSIÓN-30.

## Verificación

Desde `1/`: `npm run verify:spatial-above-below` y `node --test tests/own-spatial-above-below-60.test.mjs`.
