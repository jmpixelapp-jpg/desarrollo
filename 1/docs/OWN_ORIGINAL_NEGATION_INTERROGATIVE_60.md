# OWN-BASE-NEGATION-INTERROGATIVE-60 — negación y preguntas polares

**Fecha:** 2026-12-01  
**Rama:** `main`  
**Commit de datos:** `9aaf6f34352bd52a8a0353c3087df7352c6d4d09`  
**Archivo:** `data/own-language-packs/drafts/own-original-negation-interrogative-60-v0.1.0.jsonl`

## Contenido incorporado

Se añadieron 60 registros originales, exactamente dos por cada uno de los 30 idiomas base:

- **30 ejemplos de negación:** oración negativa, alcance anotado de la negación, uno o más marcadores y estrategia candidata. Se distinguen partículas previas/postverbales, negación discontinua, auxiliares, afijos o formas verbales negativas.
- **30 preguntas polares (sí/no):** oración interrogativa completa, tipo de pregunta, marcadores léxicos/morfológicos y, cuando procede, puntuación interrogativa. Se registran estrategias diferentes: partícula inicial o final, auxiliar/orden verbal, morfología en el verbo, entonación y puntuación.

Los ejemplos se redactaron directamente en en, zh, es, fr, de, ru, ja, pt, it, ar, ko, nl, hi, bn, ur, tr, pl, sv, fa, id, vi, el, he, uk, ro, cs, th, da, no y ta. Se mantiene la dirección RTL en árabe, persa, urdu y hebreo.

## Decisiones de anotación relevantes

- El francés representa la negación discontinua con dos spans (`n’` y `pas`), no como una única partícula.
- El coreano registra separadamente los componentes de la construcción negativa `지 않았다` y utiliza la terminación interrogativa formal `습니까`.
- El japonés conserva la forma verbal negativa y la partícula interrogativa final `か`.
- El turco anota el segmento negativo dentro de la forma verbal como candidato; la segmentación morfológica requiere revisión.
- El tailandés usa una construcción negativa analítica y una expresión interrogativa final para preguntar si el evento ya ocurrió.
- En griego se conserva el signo interrogativo griego `;`, distinto del signo de interrogación latino.
- En tamil se conserva la forma verbal interrogativa completa como marcador; no se afirma un límite interno del sufijo en esta muestra.

No se fuerza una partícula interrogativa donde el ejemplo usa inversión, orden verbal, entonación o puntuación. Tampoco se usa un marcador ortográfico como sustituto de la anotación sintáctica.

## Contrato y procedencia

Cada fila incluye versión, lote, ID único, idioma/tag, escritura, dirección, familia `syntax`, clase, oración, spans UTF-16 y estado candidato. La procedencia declara `assistant-authored-original-draft`, redacción directa en la lengua objetivo, `translatedFrom: null`, `externalTextCopied: false` y `no-third-party-dataset-used`. Las notas `analysisNoteEs` están en español.

Revisión nativa, derechos y privacidad permanecen pendientes; `goldStatus: not-gold`, `empiricalCorpusStatus: not-empirical-corpus` y `packageIntegration: false`.

## Verificación sobre la versión final recuperada desde GitHub `main`

| Comprobación | Resultado |
|---|---:|
| Filas JSONL | 60 |
| IDs únicos | 60 |
| Idiomas cubiertos | 30/30 |
| Filas por idioma | 2 |
| Ejemplos de negación | 30 |
| Preguntas polares | 30 |
| Spans UTF-16 exactos | 0 errores |
| Procedencia y metadatos requeridos | 0 errores |
| Tamaño UTF-8 | 82,738 bytes |
| SHA-256 | `747c2a929e0583988ad7ae6941487993b11a80b871a7fbcdcb9cef27b5110b81` |

El contenido se volvió a recuperar desde `main` después de publicar y corregir las notas explicativas, y se verificaron filas, unicidad, cobertura, offsets, procedencia, tamaño y hash. La implementación de SHA-256 se comprobó con el vector de prueba conocido `abc`.

## Límites

Son borradores originales asistidos por IA; no corpus humano/empírico, gold, traducción profesional ni validación nativa. Las estrategias anotadas representan ejemplos individuales, no inventarios completos ni reglas exhaustivas de cada lengua. No se integraron en manifiestos. No se ejecutaron typecheck, build o CI porque esta entrega añade datos y documentación, no código de runtime.
