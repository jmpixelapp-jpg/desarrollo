# Puente multilingüe de eventos a participantes 0.1.0

Fecha: 2026-12-02  
Ámbito: `3/` — COMPRENSIÓN-30

## Objetivo
Componer dos resultados auditados: coocurrencia evento-entidad en la misma oración y enlace entidad-participante por evidencia exacta. La salida expone candidatos de participantes de eventos junto a la proposición y relación sintáctica de origen.

## Reglas
- Requiere informes del mismo proyecto, documento y revisión.
- Comprueba que las evidencias de evento y mención pertenezcan al snapshot declarado y que la mención esté contenida en la evidencia del evento.
- Conserva el estado candidate/ambiguous de la asociación evento-entidad.
- Copia por separado función sintáctica, voz y rol semántico anotados.
- Conserva asociaciones sin pareja para revisión.

## Límites
La coocurrencia no prueba participación semántica. Este módulo no reanaliza el snapshot fuente ni infiere correferencia, agencia, causalidad, intención o cronología. Las relaciones sintácticas se heredan de informes upstream auditados. No constituye validación de comprensión en ningún idioma.

## Pruebas
10 casos sintéticos originales en `tests/multilingual-event-participant-bridge.test.mjs`. Escritos, no ejecutados.
