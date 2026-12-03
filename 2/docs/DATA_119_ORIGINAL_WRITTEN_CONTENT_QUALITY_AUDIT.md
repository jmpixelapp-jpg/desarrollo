# DATA-119 — auditoría diagnóstica de calidad del corpus escrito propio

**Área:** 2 — corpus, adquisición y preparación.
**Estado:** implementación y pruebas incorporadas en una rama de trabajo; diagnóstico, no gate.
**Entrada:** únicamente `2/data/original-written-*/*.jsonl`.
**Separación:** no lee ni mezcla `2/.private-training-corpus/`, Common Voice, Tatoeba ni otros corpus externos.

## Qué añade

`audit-original-written-quality.mjs` evalúa la forma de los escritos ya adquiridos y preparados, sin modificarlos:

- unidades `word-like` de `Intl.Segmenter` por tag BCP 47;
- longitud en puntos de código, párrafos y marcadores de cierre de oración;
- diversidad de tokens aproximada y párrafos repetidos dentro de un documento;
- candidatos a casi-duplicado entre documentos del mismo idioma base, incluidos sus tags regionales.

La comparación usa una vista temporal NFKC + minúsculas, shingles de cuatro tokens y Jaccard. No normaliza ni reescribe los escritos originales. Los pares con Jaccard ≥ 0,85 se reportan como candidatos; ≥ 0,95 se separan como similitud alta. Se excluyen del cotejo los documentos con menos de 20 unidades word-like.

## Ejecución

Desde la raíz del repositorio:

```bash
npm --prefix 2 run audit:original-writing-quality
npm --prefix 2 test
```

Para guardar el informe agregado:

```bash
npm --prefix 2 run audit:original-writing-quality -- --write-report
```

El informe queda en `2/reports/original-written-content-quality-audit.json`. Se puede ajustar la detección con `--similarity-threshold`, `--strong-similarity-threshold`, `--minimum-tokens` y `--shingle-size`.

## Interpretación y límites

Una similitud alta no prueba plagio, copia ni mala calidad: puede provenir de fórmulas comunes, género o tema compartido, y exige inspección humana. Un texto sin salto de párrafo, sin marcador terminal o con diversidad baja no se declara defectuoso automáticamente. La segmentación ICU es una medida aproximada; no es tokenización morfológica ni adjudicación nativa.

La comparación se limita al mismo idioma base. No detecta traducciones, paráfrasis semánticas ni contaminación entre idiomas. Los indicadores no prueban gramática, naturalidad, coherencia, comprensión o adecuación dialectal.

El informe contiene agregados por los 30 idiomas y 97 tags, pero no cuerpos, IDs de documentos, IDs de fuente ni hashes individuales. El auditor valida que la procedencia declarada siga siendo la del corpus asistido por IA: no humano certificado, no gold y fuera de admisión automática del producto.

**No cambia DATA-30, G-DATA-30, G-EXTRACT-30 ni el bloqueo de interpretación.** La revisión humana y nativa continúa pendiente; esta mejora añade observabilidad de calidad, no sustituye esa revisión.
