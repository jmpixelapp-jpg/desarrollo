> **ACLARACIÓN NORMATIVA DATA-189 — 2026-12-06:** los estados `pending-native-linguistic-review` y la referencia a revisión humana nativa describen el flujo histórico de la cola CJK. La evaluación lingüística actual la realiza IA según DATA-189 por idioma/tag; los parsers y reportes que aún exigen revisión nativa deben migrarse. La priorización de candidatos no equivale a evaluación ejecutada ni autoriza inserción automática.

# DATA-160 — priorización reproducible de la cola de revisión CJK

**Integrado en `main`:** PR [#331](https://github.com/jmpixelapp-jpg/desarrollo/pull/331), commit `979ff08ba1f180829b1deac2d67fce27d57330cd`.  
**Área:** Carpeta 2 — DATA-30.  
**Fuente de candidatos:** únicamente escritos originales asistidos por IA del proyecto; no se importó material externo.  
**Estado de los candidatos:** todos continúan pendientes de revisión lingüística competente.

## 1. Problema

La cola anterior unía los canales `exactBoundaryNgram` e `icuWholeWord` por superficie y ordenaba las candidatas alfabéticamente. Eso conservaba las pruebas, pero no ayudaba a una persona revisora a empezar por los casos con corroboración en ambos métodos y mejor soporte documental.

## 2. Cambio implementado

El generador `scripts/build-cjk-residual-review-queue.mjs` ahora añade tres campos por candidato:

- `reviewPriority`: `cross-channel-corroboration` cuando la superficie aparece en ambos canales; `single-channel-evidence` cuando solo aparece en uno.
- `reviewEvidence`: contiene `supportingChannelCount` y los mínimos de documentos/ocurrencias de train/holdout entre los canales disponibles.
- `reviewOrder`: posición determinista de la candidata dentro de su idioma o tag.

### Orden de priorización

1. Primero, candidatas corroboradas por ambos canales.
2. Después, mayor `minimumHoldoutDocuments`.
3. Después, mayor `minimumTrainDocuments`.
4. Después, mayor `minimumHoldoutOccurrences`.
5. Después, mayor `minimumTrainOccurrences`.
6. En empate, orden lexicográfico de la superficie.

El uso del mínimo entre canales evita que una puntuación elevada en un método oculte evidencia débil en el otro. El criterio es un **orden de trabajo para revisión**, no una probabilidad de que una superficie sea una palabra correcta.

## 3. Campos y límites

Cada candidata mantiene además las pruebas originales completas de ambos canales, los nombres de canal usados, `channelOverlap` y el estado `pending-native-linguistic-review`.

El cambio no:
- modifica los umbrales de elegibilidad;
- altera la partición documental train/holdout;
- mezcla pruebas de tags regionales diferentes;
- certifica vocabulario, gramática, naturalidad ni uso dialectal;
- transforma candidatos en entradas aprobadas;
- inserta nada automáticamente en el léxico;
- cambia el inventario DATA-30 ni las puertas G-DATA-30/G-EXTRACT-30.

`automaticLexiconInsertion` continúa en `false`; `approvedLexiconInsertions` continúa en cero. Las decisiones de revisión siguen requiriendo la cola exacta, tag exacto y revisión de contexto. La competencia declarada por la persona revisora sigue siendo autoatestada, no verificada independientemente por el importador.

## 4. Evidencia de ejecución

La integración Área 2→Área 3 del HEAD de PR #331 completó correctamente:
- build independiente de Áreas 2 y 3;
- minería CJK por documento, con train/holdout;
- preparación DATA-110 de escritos originales sintéticos en 30 idiomas;
- preparación y auditoría del intake original 30/97 y de los 194 slots;
- exportación de la cola privada DATA-149;
- auditoría de calidad y casi duplicados de escritos propios;
- auditoría de solapamientos;
- suite completa de Área 2;
- auditoría QA del corpus sintético;
- suite completa de Área 3;
- integración real Área 2→Área 3.

Workflow de integración: [47267704946](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47267704946).

La ejecución transversal [47267704879](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47267704879) confirmó builds de Áreas 1/2/3, suite de Áreas 2 y 3 e integración transversal correctas, pero la suite independiente de Área 1 falló. Ese fallo no corresponde a este cambio de la cola CJK ni fue modificado desde Área 2.

## 5. Reproducibilidad

Desde la raíz del repositorio:

```bash
npm --prefix 2 run mine:cjk-residual-candidates:with-review-queue
npm --prefix 2 test
```

La cola es determinista para un informe de minería fijo. Los informes públicos agregados no contienen pasajes, IDs de documentos ni rutas de corpus.

## 6. Interpretación para DATA-30

La priorización ayuda a organizar la revisión de residuos detectados en escritos propios. No sustituye revisión humana nativa, no crea corpus humano y no desbloquea COMPRENSIÓN-30. Los datos sintéticos asistidos por IA permanecen identificados como tales y no se cuentan como corpus humano ni gold.
