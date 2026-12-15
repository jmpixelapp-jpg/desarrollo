# DATA-30 — tanda de aceleración y estado verificable

**Fecha de observación:** 2026-12-15 07:47 (UTC-04:00)  
**Ámbito:** exclusivamente `2/`  
**Repositorio:** `jmpixelapp-jpg/desarrollo`  
**Rama de documentación:** `main`  
**Tipo:** fotografía operativa; no es una certificación de finalización.

## Evidencia multifuente ya disponible

El recibo `DATA30_ENTRENAMIENTO_MULTIFUENTE_2026-12-15.md` documenta una ejecución exitosa (run [49513719300](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49513719300), commit `b43080f7776cf8fcc4e463c0d57ec4c1cabf3b80)):

- Feed agregado: 102.146 documentos.
- Tatoeba CC0: 86.970 documentos preparados; 12.162 muestras consumidas por el optimizador.
- IndicCorpV2: 13.607 documentos preparados/admitidos, con refuerzo de bengalí, hindi, tamil y urdu.
- Wikisource: 47 documentos y 376 ejemplos neuronales.
- Evaluación held-out: 30 idiomas base y 97 tags.
- Modelo autoregresivo: 3,00536 bits/byte; macro de exactitud de siguiente carácter 18,28 % por idioma y 18,64 % por variante.
- La generación técnica produjo salida no vacía en los 30 idiomas.

Interpretación: existe entrenamiento real con varias fuentes y cobertura de evaluación 30/97. No se debe confundir cobertura de evaluación con suficiencia de entrenamiento por locale, ni la generación no vacía con fluidez o comprensión. El recibo mantiene `humanGold=false` y `productionEligible=false`.

## Estado de CI observado en main

HEAD observado durante esta tanda: `abadaa5e96b59547b1a02c2039c8b085cbbf0f3d`.

- [Area 2-3 narrative integration #49532839028](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49532839028): en ejecución al consultar.
- [Cross-area contract integration #49532839206](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49532839206): pendiente al consultar.
- [Area 3 Literary Analysis Quality #49532839113](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49532839113): en ejecución al consultar.
- [Wikisource rights gate and neural training #49532839336](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49532839336): omitido (`skipped`) en ese HEAD.

No se declara CI verde para estos runs porque no habían concluido.

## Entrenamiento en curso en rama colaborativa

La ejecución [DATA-30 autoregressive neural LM smoke #49532128708](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49532128708), asociada al PR [#842](https://github.com/jmpixelapp-jpg/desarrollo/pull/842), estaba en ejecución en la rama `fix/c30-neural-training-acceptance-gate-20261215`. Su único job, `train-and-evaluate-data77-only`, había terminado instalación y compilación; seguía entrenando candidatos autoregresivos sobre DATA-77. La evaluación held-out, smoke de generación y limpieza privada aún estaban pendientes.

Esta ejecución no es entrenamiento externo DATA-30 y no debe contabilizarse como consumo de Tatoeba/Wikisource. Se deja intacta la rama y no se cancela ni modifica su ejecución.

## Brechas prioritarias que bloquean el cierre

1. La cobertura externa de entrenamiento no demuestra todavía suficiencia para los 97 tags. El informe multifuente advierte que Tatoeba cubre 20 idiomas y que Wikisource aporta todavía un volumen pequeño.
2. La evidencia MASSIVE corresponde a 28 idiomas base y 29 locales exactos; no cubre checo ni ucraniano.
3. El baseline narrativo DATA-77 tiene etiquetas débiles, no gold; las tareas memory y coherence muestran recall prácticamente nulo. No es válido afirmar comprensión narrativa.
4. La ruta principal de entrenamiento Wikisource aparece omitida en los runs recientes. La condición de workflow que la omite debe resolverse en el área propietaria antes de esperar adquisición/entrenamiento desde esa ruta; no se modifica fuera del alcance de esta tanda.
5. Debe mantenerse una matriz auditable por fuente × idioma × tag × split con cuatro estados separados: adquirido, preparado, admitido y realmente consumido por cada optimizador.

## Próxima tanda de máximo impacto

- Reconciliar recibos por fuente y locale exacto, sin inferir consumo a partir de descargas o documentos preparados.
- Reforzar primero los idiomas de menor volumen y los ausentes en fuentes grandes (incluidos cs y uk), con nuevas fuentes públicas y licencias por documento verificadas.
- Asegurar que el workflow de adquisición y entrenamiento multifuente quede ejecutable sin secretos y sin compuertas permanentes de omisión.
- Ejecutar comparación antes/después con el mismo holdout, tokenizador, semillas y configuración; informar métricas por idioma y variante, no solo promedios.
- Mantener checkpoints privados reanudables, deduplicación entre proveedores, hashes, procedencia y limpieza de datos privados.

**Conclusión:** hay aprendizaje neuronal efectivo y multifuente demostrado; DATA-30 continúa abierto. No se infla el progreso con métricas de smoke, evaluación 30/97 ni datos meramente preparados.
