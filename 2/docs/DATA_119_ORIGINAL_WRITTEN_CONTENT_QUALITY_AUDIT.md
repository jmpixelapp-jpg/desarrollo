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
- duplicados normalizados entre documentos del mismo idioma base, incluidos sus tags regionales, sin excluir los textos breves;
- candidatos a casi-duplicado entre documentos largos del mismo idioma base.

La auditoría primero calcula una huella SHA-256 temporal de una vista NFKC + minúsculas + espacios colapsados. Detecta coincidencias normalizadas para cualquier longitud dentro de la misma lengua base, incluidos textos de pocas palabras, y cuenta los pares por idioma y los tags implicados. En una segunda comprobación, detecta coincidencias exactas normalizadas entre idiomas base distintos solo cuando cada documento tiene al menos 40 puntos de código; el umbral excluye fórmulas breves comunes. Solo conserva contadores: no escribe ni publica huellas individuales. Esta igualdad es una señal de revisión, no prueba de copia, traducción ni de autoría común.

La segunda capa compara shingles de cuatro tokens mediante Jaccard. No normaliza ni reescribe los escritos originales. Los pares con Jaccard ≥ 0,85 se reportan como candidatos; ≥ 0,95 se separan como similitud alta. Se excluyen del cotejo aproximado los documentos con menos de 20 unidades word-like, pero ya pasan por la detección de igualdad normalizada.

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

La comparación Jaccard aproximada se limita al mismo idioma base. La igualdad normalizada interlingüística solo detecta texto idéntico después de NFKC/minúsculas/espacios y aplica un mínimo de 40 puntos de código; no detecta traducciones, paráfrasis semánticas ni contaminación por significado. La vista NFKC/minúsculas/espacios puede equiparar representaciones compatibles distintas y requiere revisión antes de corregir datos. Los indicadores no prueban gramática, naturalidad, coherencia, comprensión o adecuación dialectal.

El informe contiene agregados por los 30 idiomas y 97 tags, pero no cuerpos, IDs de documentos, IDs de fuente, huellas comparativas ni hashes individuales. El contador por tag refleja pares que involucran ese tag; una coincidencia entre dos tags se atribuye a ambos, por lo que esos contadores no se suman para reconstruir el total global. El auditor valida que la procedencia declarada siga siendo la del corpus asistido por IA: no humano certificado, no gold y fuera de admisión automática del producto.

**No cambia DATA-30, G-DATA-30, G-EXTRACT-30 ni el bloqueo de interpretación.** La revisión humana y nativa continúa pendiente; esta mejora añade observabilidad de calidad, no sustituye esa revisión.
