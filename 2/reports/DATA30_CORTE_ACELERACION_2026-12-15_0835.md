# DATA-30 — corte de aceleración y verificación de CI (15-12-2026)

**Ámbito:** exclusivamente `2/` del repositorio `jmpixelapp-jpg/desarrollo`.
**HEAD observado:** `759f3e7c4afa4e56ed764d112973d60b1811d955`.
**Momento de consulta:** 2026-12-15 12:35 UTC (08:35 UTC-04:00).
**Naturaleza:** auditoría operativa; no es un recibo de entrenamiento nuevo ni una certificación de finalización.

## Estado de automatización del HEAD observado

| Workflow | Run | Estado observado |
|---|---:|---|
| Area 2-3 narrative integration | [49541251465](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49541251465) | pending |
| Cross-area contract integration | [49541251499](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49541251499) | pending |
| Area 3 Literary Analysis Quality | [49541251540](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49541251540) | in_progress |
| COMPRENSIÓN-30 Wikisource rights gate and neural training | [49541251546](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49541251546) | skipped |

No se declara CI verde para este HEAD. Los estados son una fotografía al momento de consulta y deben volver a comprobarse antes de integrar cambios.

## Última evidencia multifuente disponible

El recibo [DATA30_ENTRENAMIENTO_MULTIFUENTE_2026-12-15.md](./DATA30_ENTRENAMIENTO_MULTIFUENTE_2026-12-15.md) corresponde al run [49513719300](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49513719300), commit `b43080f7776cf8fcc4e463c0d57ec4c1cabf3b80`, no al HEAD de este corte. Registra 102.146 documentos en el feed agregado, 12.162 muestras Tatoeba consumidas, 376 ejemplos neuronales derivados de Wikisource y 13.607 documentos IndicCorpV2 preparados/admitidos (sin inferir consumo del optimizador). La evaluación retenida cubrió 30 idiomas y 97 tags; el modelo obtuvo 3,00536 bits/byte. Esa cifra no constituye por sí sola una mejora causal ni acredita fluidez o comprensión.

## Brechas de cierre que permanecen verificadas

1. **Cobertura de entrenamiento no equivale a cobertura de evaluación.** Tatoeba aportó 20 idiomas; el número de locales entrenados debe contabilizarse por muestra realmente consumida.
2. **Wikisource necesita diversidad de obras.** El manifiesto de 47 páginas agrupa 36 obras; solo seis idiomas alcanzan el mínimo operativo de dos obras. Páginas/capítulos no deben contarse como obras independientes.
3. **La fuente MASSIVE no cubre el objetivo completo.** La evidencia disponible corresponde a 28 idiomas base y 29 locales exactos; checo y ucraniano siguen ausentes de esa fuente.
4. **El baseline del motor propio sigue siendo experimental.** Su ejecución independiente usa 1.940 textos originales asistidos por IA, no gold humano; la perplejidad reportada es alta y sus checkpoints de prueba se limpian al terminar.
5. **El gate de derechos de Wikisource aparece omitido en el HEAD consultado.** Este corte no atribuye una causa no verificada ni contabiliza una adquisición/entrenamiento que el workflow omitido no ejecutó.

## Próximas acciones técnicas de máximo impacto

- Consultar la conclusión y los logs de los runs pendientes del HEAD antes de dar por aprobada la integración.
- Resolver en el workflow propietario la condición que deja omitido el gate de derechos; no eludir la validación de derechos para forzar entrenamiento.
- Expandir adquisición train-only de fuentes con licencia verificable, priorizando checo, ucraniano y locales con menor volumen; mantener fuentes independientes y deduplicación por hash.
- Emitir contabilidad por fuente × idioma × tag × split con estados separados: descubierto, adquirido, preparado, admitido y consumido por el optimizador.
- Comparar checkpoints antes/después con el mismo holdout, tokenizador, semilla y presupuesto; publicar métricas macro y por cada uno de los 97 tags.
- Mantener texto fuente y checkpoints fuera del repositorio público; publicar solo recibos agregados y hashes.

**Decisión:** DATA-30 continúa abierto. Este corte no cambia porcentajes de cobertura ni declara nuevo entrenamiento. El siguiente cierre válido requiere evidencia nueva de adquisición autorizada, consumo efectivo, checkpoint y evaluación independiente reproducible.
