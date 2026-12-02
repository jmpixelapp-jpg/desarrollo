# DATA-95 — Polaridad afirmativa y negativa en 30 idiomas

**Lote:** OWN-BASE-POLARITY-AFFIRMATIVE-NEGATIVE-60-2026-12-02  
**Contenido:** 60 borradores originales, un par afirmativo/negativo por cada uno de los 30 idiomas base.

## Diseño

Los pares describen el mismo estado: la puerta del archivo está abierta hoy / no está abierta hoy. La intención es contrastar polaridad proposicional manteniendo el escenario estable, no imponer una morfología negativa común. Algunas lenguas expresan negación con partículas, auxiliares, cópulas, afijos u otras construcciones; el análisis formal debe validarse por lengua y variedad.

## Procedencia y límites

Textos redactados específicamente para Motor Literario con asistencia de IA, directamente en la lengua objetivo y sin copiar datasets ni textos de terceros. Son anotaciones candidatas pendientes de revisión nativa, regional, cultural, de derechos y privacidad. No constituyen corpus empírico ni gold; no se integran en paquetes activos (`packageIntegration=false`). No alteran DATA-30, RUNTIME-30 ni COMPRENSIÓN-30.

## Verificación

Desde `1/`: `npm run verify:polarity` y `node --test tests/own-polarity-affirmative-negative-60.test.mjs`.
