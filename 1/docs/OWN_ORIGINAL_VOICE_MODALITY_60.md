# OWN-BASE-VOICE-MODALITY-60 — voz/diátesis y modalidad

**Fecha de trabajo:** 2026-12-01  
**Rama:** `main`  
**Lote:** `OWN-BASE-VOICE-MODALITY-60-2026-12-01`  
**Archivo de datos:** `data/own-language-packs/drafts/own-original-voice-modality-60-v0.1.0.jsonl`  
**Commit final del archivo:** `782699b9bd1e5b1b8775b39f31cd5b66d5436f1f`

## Contenido incorporado

Se publicaron **60 ejemplos originales asistidos**, dos por cada uno de los 30 idiomas base:

- **30 ejemplos de voz/diátesis:** una construcción pasiva o estrategia pasiva candidata por idioma. Se anotan paciente, agente, partes del predicado pasivo y marcadores visibles.
- **30 ejemplos de modalidad:** una construcción de obligación o necesidad por idioma. Se anotan la expresión modal y el alcance de la obligación.

Los textos se redactaron directamente en en, zh, es, fr, de, ru, ja, pt, it, ar, ko, nl, hi, bn, ur, tr, pl, sv, fa, id, vi, el, he, uk, ro, cs, th, da, no y ta. No se tradujeron desde una lengua pivote ni se copiaron textos o datasets de terceros. Se mantuvieron los códigos de escritura y las direcciones de los perfiles existentes, incluidas las cuatro lenguas RTL (ar, ur, fa y he).

## Criterios de anotación

- No se presupone que todas las lenguas formen la pasiva de la misma manera. Los registros distinguen estrategias perifrásticas, morfológicas, analíticas y la forma pasiva en -s del sueco.
- Los predicados discontinuos se representan como una lista de partes; así se evita incluir dentro del predicado el sintagma agente que queda intercalado.
- El chino usa 被 como marcador de la construcción; el japonés conserva la forma verbal pasiva; el turco y el indonesio muestran formas verbales pasivas; el hindi, bengalí y urdu usan construcciones analíticas/perifrásticas.
- Se mantienen cautelas explícitas cuando un marcador depende del contexto: en vietnamita, được puede tener lectura pasiva o benefactiva; en tailandés, ถูก puede aportar matices adversativos. No se convierten estas muestras en reglas exhaustivas.
- La construcción árabe conserva vocalización en el verbo pasivo para que la forma propuesta sea visible; requiere revisión de especialista.
- Las notas explicativas `analysisNoteEs` están redactadas en español.
- Los offsets de todas las anotaciones se expresan en unidades UTF-16 y se comprueban directamente contra la cadena.

## Contrato y procedencia

Cada fila incluye versión, lote, ID propio, código/tag BCP 47, escritura, dirección, familia `syntax`, clase y oración. La procedencia es `assistant-authored-original-draft`, con `writtenDirectlyInTargetLanguage: true`, `translatedFrom: null`, `externalTextCopied: false` y `sourcePolicy: no-third-party-dataset-used`.

La revisión por hablantes competentes, los derechos y la privacidad permanecen pendientes. Los registros llevan `annotationStatus: candidate`, `goldStatus: not-gold`, `empiricalCorpusStatus: not-empirical-corpus` y `packageIntegration: false`. No se modificaron manifiestos ni se promovieron recursos.

## Verificación sobre el archivo final recuperado desde GitHub `main`

| Comprobación | Resultado |
|---|---:|
| Filas JSONL parseables | 60 |
| IDs únicos | 60 |
| Idiomas base cubiertos | 30/30 |
| Registros por idioma | 2 |
| Voz/diátesis | 30 |
| Modalidad de obligación/necesidad | 30 |
| Filas RTL | 8 |
| Errores de spans UTF-16 | 0 |
| Errores de procedencia/estado | 0 |
| Tamaño UTF-8 | 78.839 bytes |
| SHA-256 | `0b4ebbbe0608ca5d3642520230228fccbb25b9a25fd3284747065b41b818027b` |

El cálculo SHA-256 se comprobó con el vector de prueba conocido `abc`. Se recuperó el archivo final de `main` después de corregir los spans del predicado pasivo noruego y la formulación de la muestra pasiva urdu; después se repitieron la comprobación de JSONL, IDs, cobertura, procedencia y todos los offsets.

## Límites y pruebas no ejecutadas

Son borradores originales asistidos por IA. No constituyen corpus humano/empírico, gold, traducción profesional ni validación por hablantes nativos. La etiqueta pasiva y los análisis modales son candidatos por oración, no descripciones completas de cada lengua. Requieren revisión lingüística competente, verificación de derechos y revisión de privacidad antes de integración.

No se ejecutaron typecheck, build ni CI porque esta entrega añade datos y documentación, no código de runtime. La verificación realizada se limita al archivo JSONL publicado y sus metadatos/anotaciones.
