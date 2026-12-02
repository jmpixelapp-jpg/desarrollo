# DATA-57 — cuatro géneros originales por cada uno de los 97 tags

**Fecha:** 2026-12-02 · **Área:** 2/ · **Prioridad:** DATA-30 P0.

## Entrega implementada

El corpus se amplía de 254 a **388 escritos originales únicos**. Los 30 códigos base conservan cuatro géneros (120 documentos) y las 67 variantes regionales reciben dos géneros adicionales por variante (268 documentos). El resultado es cuatro géneros para cada uno de los 97 tags.

| Segmento | Prosa / escena | Diálogo | Descripción | Carta | Total |
|---|---:|---:|---:|---:|---:|
| 30 códigos base | 30 | 30 | 30 | 30 | 120 |
| 67 variantes regionales | 67 | 67 | 67 | 67 | 268 |
| **Total** | **97** | **97** | **97** | **97** | **388** |

En los tags regionales adicionales se incorporaron 134 textos: 67 descripciones y 67 cartas/correspondencias. Cada pieza se compuso directamente en la variante declarada, con IDs y fuentes independientes. No se retaggeó un texto base, no se tradujo una semilla común y no se reutilizó ningún cuerpo de texto.

## Archivos principales

- `data/original-written-corpus-30/written-corpus-30.jsonl`: 388 registros.
- `data/original-written-corpus-30/registry.json`: alcance 30 idiomas / 97 tags / 388 documentos.
- `data/original-written-corpus-30/README.md`: distribución por géneros base y regionales.
- `scripts/prepare-written-corpus-30.mjs`: exige cuatro géneros por cada tag, procesa cada escrito y produce métricas por documento/tag.
- `tests/written-corpus-30.test.mjs`: cobertura, familia↔género, IDs y textos únicos, ingestión de los 388 escritos.
- `docs/MATRIZ_COBERTURA_30_IDIOMAS.md`: filas individuales para los 97 tags.
- `package.json`: paquete 0.22.0.

## Proceso de adquisición

El preparador consulta el catálogo local de Área 2 y valida la relación idioma base↔tag. Para cada código base exige prosa narrativa, diálogo, descripción y carta; para cada variante adicional exige escena, diálogo, descripción y carta propios. Después llama a `acquireSourceText` sobre cada documento y registra hashes, UTF-8, UTF-16, puntos de código, escritura/dirección, grafemas, estructura, unidades textuales, citas, números, puntuación, advertencias y omisiones.

Comando: `npm --prefix 2 run prepare:written-corpus-30`.

El informe agregado no exporta manuscritos ni spans literales. El estado por tag continúa siendo `sample-present-not-dialect-certified`.

## Procedencia y límites

Los 388 escritos son contenido original del proyecto creado con asistencia de IA. No son escritura humana ni gold, y no se presentan como tales. No se incorporó contenido de terceros. No se necesita certificación humana para crear, almacenar, procesar y ampliar estos datos propios.

Cuatro géneros por tag dan una matriz de escritura tangible y más rica, pero no certifican exhaustivamente la gramática, el léxico, el dialecto ni todos los registros. La siguiente prioridad es ampliar la longitud y profundidad, crear varias piezas por género en cada variante y desarrollar pruebas específicas de sus rasgos escritos.

## CI

La suite y el resultado de procesamiento de la versión 0.22.0 se registrarán después de que finalice la ejecución automatizada. No se afirma que los 388 hayan pasado hasta confirmar sus contadores en CI.



## Validación ejecutada — CI 2026-12-02

Run [Área 2–3 narrative integration #46825550617](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46825550617) confirmó:

| Métrica | Resultado |
|---|---:|
| Idiomas base | 30/30 |
| Tags del catálogo | 97/97 |
| Documentos base | 120 |
| Documentos regionales | 268 |
| Documentos / textos únicos | 388/388 |
| Géneros | 8 clases, 30 base o 67 regionales cada uno |
| Extracciones completas | 388/388 |
| Extracciones parciales | 0 |
| Unidades de texto procesadas | 63.046 |
| Mismatch de escritura | 0 |
| Mismatch de dirección | 0 |
| Pruebas de Área 2 | 1.021/1.021 pass |

El typecheck/build de Área 2 y la auditoría QA 30/97 terminaron en success. El workflow general aparece en failure por el paso independiente de typecheck/build de Área 3; Área 2 terminó correctamente y no se modificó la carpeta 3.

El informe de DATA-57 mantiene privacidad agregada: no exporta texto fuente ni spans literales. La presencia de cuatro géneros en un tag significa que hay datos escritos propios procesados para ese tag, pero no certifica por sí sola calidad dialectal exhaustiva.
