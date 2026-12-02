# DATA-58 — narraciones extendidas para los 30 idiomas base

**Fecha:** 2026-12-02 · **Área:** 2/ · **Prioridad:** DATA-30 P0.

## Entrega

Se añaden **30 narraciones originales extendidas**, una por cada uno de los 30 códigos base. Cada documento contiene varios párrafos, una secuencia de hechos y cambios de escena, y una longitud mayor que las muestras breves del corpus.

El corpus pasa de 388 a **418 escritos únicos**:
- Códigos base: 30 × 5 géneros = 150 documentos.
- Variantes regionales: 67 × 4 géneros = 268 documentos.
- Total: 418 documentos y 97 tags.

## Preparación y validación

El género nuevo es `original-long-form`, procesado por `acquireSourceText` como contenido narrativo de la familia `literary-corpus`. El preparador ahora exige cinco géneros en cada código base y cuatro en cada tag regional. El informe conserva el estado por documento, los hashes, los spans/offsets observados, las omisiones y los rangos no procesados.

Las narraciones largas se escribieron directamente en el idioma base. No se ha traducido una semilla común ni reutilizado el mismo texto entre idiomas. Los escritos CJK y otras escrituras densas se aceptan según el contenido real y los puntos de código; no se aplica un mínimo fijo idéntico que penalice a una escritura por su densidad gráfica.

Comando: `npm --prefix 2 run prepare:written-corpus-30`.

## Archivos principales

- `data/original-written-corpus-30/written-corpus-30.jsonl`: 418 documentos únicos.
- `data/original-written-corpus-30/registry.json`: 30 idiomas, 97 tags, 418 documentos.
- `scripts/prepare-written-corpus-30.mjs`: género `original-long-form` y validación de cinco documentos base por tag base.
- `tests/written-corpus-30.test.mjs`: longitud extendida, cobertura 30/97, integridad y recorrido integrado.
- `docs/MATRIZ_COBERTURA_30_IDIOMAS.md`: distribución actualizada por tag.

## Procedencia y límites

Contenido original del proyecto creado con asistencia de IA; `humanAuthored:false`, `goldStatus:not-gold`, sin material de terceros. No se presenta como escritura humana ni gold. No se espera certificación humana para crear y procesar estos textos propios.

La narración extendida aumenta la diversidad de longitud y permite probar el comportamiento del observador con documentos mayores. No demuestra todavía extracción semántica/narrativa completa. La CI de DATA-58 se registrará después de comprobar los 418 recorridos.



## Validación ejecutada — CI 2026-12-02

Run [Área 2–3 narrative integration #46826376782](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46826376782) verificó el corpus de 418 documentos:

| Métrica | Resultado |
|---|---:|
| Idiomas base | 30/30 |
| Tags | 97/97 |
| Documentos base | 150 |
| Documentos regionales | 268 |
| Documentos únicos | 418/418 |
| Extracciones completas | 418/418 |
| Extracciones parciales | 0 |
| Unidades de texto procesadas | 87.128 |
| Mismatch de escritura | 0 |
| Mismatch de dirección | 0 |
| Suite de Área 2 | 1.021/1.021 pass |

La prueba integrada comprobó cinco géneros por idioma base y cuatro por variante regional. Typecheck/build de Área 2 y auditoría QA 30/97 terminaron en success. El workflow general quedó en failure por el build independiente de Área 3; los pasos de Área 2 terminaron correctamente y no se modificó la carpeta 3.
