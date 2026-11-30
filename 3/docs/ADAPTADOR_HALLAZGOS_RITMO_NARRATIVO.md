# Adaptador editorial de ritmo narrativo

**Módulo:** `src/narrative-rhythm-finding-adapter.ts`  
**API:** `adaptNarrativeRhythmReportToEditorialFindings`  
**Versión:** 0.1.0  
**Auditoría fuente:** `auditNarrativeRhythm` 0.1.0

## Propósito y frontera

El adaptador convierte señales ya calculadas por la auditoría de ritmo en hallazgos editoriales normalizados mediante `createEditorialFinding`. No vuelve a segmentar escenas, extraer beats, estimar tensión ni inferir la función narrativa. Consume exclusivamente anotaciones serializadas de la fuente.

## Correspondencias

| Señal de origen | Categoría editorial | Severidad | Lectura prudente |
|---|---|---|---|
| `sharp-tension-shift-between-scenes` | `style/rhythm` | `info` | Cambio marcado entre medias anotadas de escenas consecutivas. |
| `long-scene-with-high-annotated-tension` | `style/rhythm` | `info` | Escena extensa según umbral configurado con tensión media anotada alta. |
| `peak-without-subsequent-annotated-release` | `style/rhythm` | `info` | Pico sin beat de liberación posterior anotado en esa escena. |

Todos los resultados tienen `status=candidate` y `reviewState=unreviewed`. Se usa severidad informativa para no presentar una métrica como defecto. Los hallazgos con varias escenas tienen alcance documental; los de una escena, alcance de escena.

## Evidencia y validación

- Conserva los IDs de escenas y beats, así como la métrica cuando la fuente la aporta.
- Conserva todas las evidencias localizadas de la señal.
- `createEditorialFinding` valida proyecto, documento, revisión, offsets UTF-16 y extractos contra el snapshot exacto.
- Señales desconocidas, incompletas o con métricas fuera de 0..10 se omiten y se contabilizan.
- Se aceptan hasta 10.000 señales por informe; cada señal puede incluir hasta 10.000 IDs/evidencias.

## Límites editoriales

- Un cambio brusco puede ser deliberado y eficaz.
- Una escena larga con tensión alta no prueba que deba acortarse.
- Un pico sin liberación puede ser cliffhanger, final abierto o una elección estructural.
- No existe una curva universal de tensión para todos los géneros, estilos y estructuras.
- Las anotaciones de escena, beat, función, tensión y movimiento proceden de la auditoría/productor upstream.
- No se modifica el manuscrito ni se aplican recomendaciones. El usuario decide qué señales revisar y qué hacer con ellas.

## Pruebas

Suite: `tests/narrative-rhythm-finding-adapter.test.mjs` (10 pruebas). Cubre las tres correspondencias, conservación de IDs/métricas/evidencias, abstención ante señales desconocidas o malformadas, evidencia de otra revisión, validación de entrada, límite de 10.000, determinismo, congelación y conexión con la auditoría fuente.

La validación de typecheck/build/tests del snapshot se registrará en `ESTADO_Y_PROGRESO.md` y `BITACORA_DE_DESARROLLO.md` tras finalizar CI.
