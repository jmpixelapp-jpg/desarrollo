# DATA-97 — Localización espacial interior/exterior en 30 idiomas

**Lote:** OWN-BASE-SPATIAL-CONTAINMENT-IN-OUT-60-2026-12-02  
**Contenido:** 60 borradores originales: una ubicación interior y otra exterior por cada idioma base.

## Diseño

Cada par sitúa una llave dentro o fuera de un cajón. La relación semántica de contención se mantiene, pero no se presupone una preposición equivalente en todas las lenguas: pueden emplearse adposiciones, casos, partículas locativas, clasificadores o construcciones distintas. También deben revisarse selección verbal, deixis y uso idiomático por variedad.

## Procedencia y límites

Textos redactados específicamente para Motor Literario con asistencia de IA y directamente en la lengua objetivo, sin copiar datasets ni textos de terceros. Son borradores candidatos pendientes de revisión nativa, regional, cultural, de derechos y privacidad. No constituyen corpus empírico ni gold y no se integran en paquetes activos (`packageIntegration=false`). No alteran DATA-30, RUNTIME-30 ni COMPRENSIÓN-30.

## Verificación

Desde `1/`: `npm run verify:spatial-containment` y `node --test tests/own-spatial-containment-in-out-60.test.mjs`.
