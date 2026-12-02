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



## Validación ejecutada — CI 2026-12-02

La ejecución [Área 2–3 narrative integration #46823591743](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46823591743), sobre el commit del lote 120, confirmó:

| Métrica | Resultado |
|---|---:|
| Idiomas | 30/30 |
| Documentos | 120/120 |
| Textos únicos | 120/120 |
| Prosa narrativa | 30 |
| Diálogos | 30 |
| Descripciones | 30 |
| Cartas | 30 |
| Extracciones completas | 120/120 |
| Extracciones parciales | 0 |
| Unidades de texto procesadas | 22.530 |
| Mismatch de escritura | 0 |
| Mismatch de dirección | 0 |
| Pruebas de Área 2 | 1.021/1.021 pass |

Typecheck/build de Área 2 y auditoría QA 30/97: success. El workflow general quedó en failure por el paso independiente de typecheck/build de Área 3; no se modificó Área 3. La suite y el build de 2/ terminaron correctamente en el mismo run.

El test ejecutó el preparador del corpus y envió los 120 documentos por el observador integrado. El resumen de CI confirma la distribución de 30 documentos en cada género y 22.530 unidades acumuladas. Los informes continúan sin exponer texto fuente ni spans literales.

## Próximo incremento

Crear textos originales independientes para los tags regionales adicionales del catálogo 97, validar variante declarada contra el catálogo y procesarlos con el mismo observador. No atribuir cobertura regional a los cuatro textos de código base.
