> **ACLARACIÓN NORMATIVA DATA-189 — 2026-12-06:** la falta de revisión nativa indicada en este snapshot es una limitación histórica de evaluación, no un requisito humano vigente. La evaluación lingüística pendiente debe realizarse por IA conforme a DATA-189 y registrarse por idioma/tag. Este informe técnico no demuestra por sí solo calidad lingüística ni autoría humana.

# DATA-44 — conteo independiente de eojeol en la auditoría 30/97

**Módulo:** `scripts/audit-assistant-generated-corpus.mjs`  
**Suite:** `tests/assistant-generated-corpus-pilot.test.mjs`  
**Versión de auditoría:** 0.2.0  
**Paquete:** 0.12.95

## Cambio

La auditoría procesa los 291 documentos del piloto QA a través de `observeNarrativeSourceSurface`. DATA-44 separa el conteo de `eojeol-candidate` del total genérico de candidatos de unidades: total por idioma, por variante y por las 97 sondas.

## Resultado CI

En el HEAD `7dfc58f08912044059f4e536f9be4a37691f8bd2`:
- Carpeta 2: typecheck y build aprobados;
- suite Carpeta 2: 979/979 pruebas aprobadas, 0 fallidas;
- auditoría del piloto QA: `technical-input-audit-complete`;
- 138 candidatos eojeol en los 291 documentos;
- 6 candidatos en las 97 sondas: dos en cada una de `ko`, `ko-KR` y `ko-KP`;
- las otras 94 variantes registran cero para esta familia.

La familia conserva sus offsets y superficies literales UTF-16. La suite comprueba el conteo específico separado del contador genérico.

## Límites de procedencia

Los 291 documentos son borradores originales generados por IA para QA. No son corpus humano, gold, evidencia empírica ni aptos para el intake productivo. El nuevo campo mide ejecución mecánica del extractor sobre ese material y no cambia G-DATA-30, G-EXTRACT-30 ni el bloqueo de interpretación.

La ingesta productiva permanece con 0 documentos narrativos recibidos. Los paquetes léxicos y ortográficos base de los 30 idiomas siguen pendientes de revisión nativa. DATA-44 no sustituye la adquisición de documentos originales ni esa revisión.
