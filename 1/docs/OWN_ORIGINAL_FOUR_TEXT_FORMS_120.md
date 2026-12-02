# DATA-94 — Cuatro formas de texto original en 30 idiomas

**Lote:** OWN-BASE-FOUR-TEXT-FORMS-120-2026-12-02  
**Contenido:** 120 textos originales breves, cuatro por cada uno de los 30 idiomas base.

## Cobertura

- 30 observaciones descriptivas.
- 30 instrucciones procedimentales.
- 30 micro-narraciones con evento y hallazgo.
- 30 muestras de discurso directo.

Cada fila contiene el texto objetivo completo y un span UTF-16 que lo cubre exactamente. Los cuatro tipos son muestras iniciales de registros discursivos distintos; no pretenden cubrir toda la gramática ni todas las convenciones de diálogo de cada idioma.

## Integridad y límites

Los textos fueron redactados específicamente para Motor Literario con asistencia de IA y directamente en cada lengua objetivo; no se importó ni copió corpus de terceros. Son candidatos pendientes de revisión nativa, regional, cultural, de derechos y privacidad. No son corpus empíricos, no son gold y no se integran en paquetes activos (packageIntegration=false). No incrementan DATA-30, RUNTIME-30 ni COMPRENSIÓN-30.

## Verificación

Ejecutar desde 1/: `npm run verify:four-text-forms` y `node --test tests/own-four-text-forms-120.test.mjs`.
