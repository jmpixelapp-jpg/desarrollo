# DATA-134 — aislamiento entre corpus y adjudicación CJK por tag

**Área:** 2 — adquisición, calidad y trazabilidad.  
**Fecha:** 3 de diciembre de 2026.  
**Estado:** implementación y pruebas en rama de trabajo; ejecución sobre corpus externo privado real pendiente.  
**Separación:** no modifica DATA-30, suplementos propios, corpus de QA, corpus gold ni runtime de producto.

## Frente A — auditoría entre escritos propios y entrenamiento externo

### Problema

DATA-117 ya elimina duplicados entre fuentes externas antes de separar train/holdout. Faltaba comprobar una frontera distinta: si una frase del entrenamiento auxiliar privado aparece literalmente dentro de un escrito original del proyecto. Sin esa comparación, la separación de carpetas evita la mezcla física, pero no detecta reutilización textual accidental.

### Implementación

Archivo: `scripts/audit-cross-source-owned-overlap.mjs`.  
Pruebas: `tests/audit-cross-source-owned-overlap.test.mjs`.  
Comando:

```bash
npm --prefix 2 run audit:cross-source-owned-overlap
```

El auditor:
- recorre los JSONL `original-written-*` y solo los `prepared-training.jsonl` dentro de `2/.private-training-corpus/<datasetId>/<version>/`;
- acepta únicamente fuentes y estados aprobados por el registro; un preparado de una fuente en hold (por ejemplo FineWeb-2) se rechaza;
- valida esquema, base/tag exactos, licencia, flags de exclusión de audio/metadata y SHA-256 literal de cada registro privado antes de comparar;
- crea una vista temporal NFC + minúsculas para comparar, sin reescribir las fuentes;
- busca igualdad completa y frases externas completas incrustadas en escritos propios, solo dentro del mismo idioma base;
- conserva los tags regionales únicamente en el lado del corpus propio; nunca asigna una coincidencia de `en` a `en-US`, ni infiere variantes desde Tatoeba;
- genera métricas agregadas por idioma base, tag regional y dataset externo.

Si el workspace privado no existe o no contiene preparados, el resultado es `not-run-no-private-training-corpus`, no `success` ni “cero solapamientos”. Cuando hay coincidencias, el resultado es `needs-manual-review`; el código no elimina escritos, no altera el corpus ni marca plagio.

### Privacidad

El informe no emite textos, extractos, IDs, hashes individuales ni rutas privadas. Las coincidencias se cuentan como pares de documentos/strings únicamente en memoria. El informe agregado por defecto queda en `reports/cross-source-owned-overlap-audit.json`.

### Límites

El cotejo detecta igualdad normalizada completa y frases completas incrustadas con un mínimo de puntos de código. No detecta paráfrasis, traducciones ni similitud semántica. Una coincidencia puede ser una fórmula común y no demuestra copia o contaminación. Cada coincidencia exige inspección humana antes de adoptar medidas.

## Frente B — intake de adjudicaciones humanas para residuos CJK

### Problema

DATA-111/114 genera una cola por tag, conserva train/holdout y separa candidatos por canal, pero no había un contrato validado para incorporar decisiones de hablantes/revisores competentes sin reinsertar superficies o textos en informes versionados.

### Implementación

Archivo: `scripts/ingest-cjk-residual-review-decisions.mjs`.  
Pruebas: `tests/cjk-residual-review-decision-intake.test.mjs`.  
Comando:

```bash
npm --prefix 2 run review:cjk-residual-decisions -- \
  --queue reports/cjk-residual-candidate-review-queue.json \
  --decisions .private-training-corpus/cjk-review/decisions.json
```

El contrato `AREA2-CJK-RESIDUAL-HUMAN-REVIEW-DECISIONS` exige:
- ID de la cola y del reporte minero exactos, para impedir reutilizar decisiones sobre una cola regenerada;
- coincidencia exacta de `tag + surface` con un candidato vigente, sin transferir evidencia entre variantes;
- alias opaco del revisor, competencia autoatestada y declaración del tag exacto revisado;
- consulta declarada de contexto en corpus privado y al menos un documento contextual inspeccionado;
- clasificación cerrada (`lexical-word`, `proper-name`, `compound`, `fragment`, `tokenization-artifact`, `false-positive`, `undetermined`) y código de justificación controlado;
- confianza alta obligatoria para clasificaciones léxicas positivas;
- ausencia de campos de texto libre, notas, correos o pasajes en el manifiesto.

El resumen resultante contiene solo cantidades por tag y clasificación. No incluye superficies, textos, IDs ni alias.

### Formato del manifiesto privado de decisiones

El archivo `2/.private-training-corpus/cjk-review/decisions.json` debe ser local y no versionarse. Las superficies deben copiarse exactamente desde la cola vigente para el tag correspondiente; el texto siguiente es una plantilla estructural y no una decisión real:

```json
{
  "schemaVersion": "1.0.0",
  "contractId": "AREA2-CJK-RESIDUAL-HUMAN-REVIEW-DECISIONS",
  "queueReportId": "AREA2-CJK-RESIDUAL-CANDIDATE-REVIEW-QUEUE",
  "queueSourceReportId": "IDENTIFICADOR_DEL_REPORTE_MINERO_VIGENTE",
  "reviewedAt": "2026-12-03T22:00:00.000Z",
  "reviewer": {
    "reviewerId": "alias-opaco",
    "qualificationAttestation": "professional-linguist",
    "languageTags": ["ja-JP"]
  },
  "decisions": [
    {
      "tag": "ja-JP",
      "surface": "SUPERFICIE_EXACTA_COPIADA_DE_LA_COLA",
      "classification": "undetermined",
      "confidence": "low",
      "rationaleCode": "insufficient-context",
      "privateSourceContextReviewed": true,
      "contextDocumentCount": 2
    }
  ]
}
```

El ejemplo usa una etiqueta sin resolver a propósito. El sistema valida el formato y la correspondencia exacta; no afirma que esa decisión haya ocurrido. No se deben incluir notas libres, fragmentos de obras ni datos personales.

### Advertencias de confianza

El importador no puede verificar la identidad, cualificación ni la consulta del contexto declaradas por un revisor; las marca explícitamente como `self-attested-not-independently-verified`. Una clasificación positiva es una candidata revisada, no una aprobación de diccionario. La promoción al léxico sigue desactivada y requiere un proceso separado de curación/aprobación. El archivo de decisiones debe mantenerse fuera de Git y con acceso restringido.

## Pruebas

Las nuevas pruebas cubren:
- coincidencia exacta normalizada y frase incrustada;
- ausencia de inferencia entre idiomas/tag base y regional;
- deduplicación de filas externas repetidas;
- privacidad del informe y hashes de texto;
- rechazo de hashes alterados y fuentes en hold;
- resultados explícitos de “no ejecutado” cuando faltan corpus privados;
- adjudicación parcial por tag, competencia específica, decisión stale, confianza y consulta de contexto;
- rechazo de campos libres y duplicados;
- ausencia de promoción automática al léxico.

Comandos:

```bash
npm --prefix 2 run build
node --test 2/tests/audit-cross-source-owned-overlap.test.mjs
node --test 2/tests/cjk-residual-review-decision-intake.test.mjs
npm --prefix 2 test
```

## Estado de datos y gates

- Esta implementación añade capacidad de auditoría/adjudicación; no crea registros privados ni simula una revisión humana.
- Hasta que exista una ejecución con archivos reales en `.private-training-corpus`, el solapamiento externo- propio permanece **no evaluado**.
- Hasta que un revisor competente inspeccione los documentos de contexto y entregue un manifiesto, las decisiones CJK siguen pendientes.
- Ningún resultado de DATA-134 se cuenta como cobertura de un nuevo idioma, gold, corpus humano certificado, revisión dialectal o comprensión semántica.
- No cambia `G-DATA-30`, `G-EXTRACT-30` ni el bloqueo de COMPRENSIÓN-30.
