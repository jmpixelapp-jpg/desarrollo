# DATA-54 — ampliación del corpus original a cuatro géneros en 30 idiomas

**Fecha:** 2026-12-02 · **Área:** 2/ · **Prioridad:** DATA-30 P0.

## Entrega implementada

El corpus pasa de 60 a **120 escritos únicos**, con cuatro textos por cada uno de los 30 idiomas base. Se añadieron 60 escritos nuevos, compuestos de forma independiente en su idioma declarado:

| Género | Documentos |
|---|---:|
| Prosa narrativa | 30 |
| Diálogo | 30 |
| Descripción de entorno | 30 |
| Carta / correspondencia | 30 |
| **Total** | **120** |

Cada idioma tiene exactamente un documento de cada género. Los cuatro tipos usan IDs de documento y fuente diferentes. Los 120 cuerpos son distintos. No se tradujo una semilla común ni se reutilizó contenido entre idiomas.

## Archivos

- `data/original-written-corpus-30/written-corpus-30.jsonl`: 120 documentos.
- `data/original-written-corpus-30/registry.json`: catálogo actualizado (30 idiomas, 120 documentos, distribución por familia y género).
- `data/original-written-corpus-30/README.md`: uso y alcance actualizado.
- `scripts/prepare-written-corpus-30.mjs`: validador de 120 documentos y cuatro géneros requeridos por cada idioma; procesamiento integrado por documento.
- `tests/written-corpus-30.test.mjs`: unicidad, cobertura de géneros, procedencia, extracción completa y ausencia de mismatch.
- `package.json`: versión 0.19.0; comando `prepare:written-corpus-30`.

## Cambios en el procesamiento

El ejecutor ya no valida solo un par narrativo/dialogal. Exige exactamente un documento de cada tipo (`original-short-prose`, `original-dialogue`, `original-description`, `original-letter`) por cada código base y verifica la correspondencia familia↔género. Emite contadores de géneros globales y por idioma; procesa cada documento con `acquireSourceText` y conserva métricas de superficie/estructura sin escribir el texto fuente en el informe.

## Procedencia y política

Los 120 escritos son contenido original del proyecto creado con asistencia de IA. No son autoría humana ni gold y no se presentan como tales. La ausencia de certificación humana no bloquea la creación, el almacenamiento ni el procesamiento técnico de estos datos originales. No se incorporó contenido de terceros. Los contadores que midan categorías distintas conservan su significado.

## Alcance no cubierto

Este lote cubre los 30 códigos base, no los 97 tags de variante regional. No se atribuye dialecto/región a textos base ni se generan variantes por traducción. La extracción sigue siendo de superficie y estructura; todavía no se declara comprensión lingüística o narrativa integral.

## Validación

El resultado de typecheck, build y CI de esta ampliación se registra después de que el workflow ejecute la suite de Área 2. No declarar completos los 120 recorridos hasta que estén confirmados los contadores reales de la prueba integrada.
