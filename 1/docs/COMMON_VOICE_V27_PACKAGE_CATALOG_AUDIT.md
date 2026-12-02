# Auditoría del catálogo Mozilla Common Voice Scripted Speech 27.0

**Fecha del último corte en vivo:** 2 de diciembre de 2026  
**Endpoint:** catálogo público de Mozilla Data Collective  
**Resultado:** 170 elementos reportados/leídos; 14 locales base exactos; 3 variantes regionales; 0 paquetes descargados.

## 14 locales base exactos

| Código | Idioma | Ficha |
|---|---|---|
| ar | Árabe | https://mozilladatacollective.com/datasets/cmu5wom3z00ceo107guxtg4xa |
| bn | Bengalí | https://mozilladatacollective.com/datasets/cmu5kut0d00pomh07yay2f34r |
| cs | Checo | https://mozilladatacollective.com/datasets/cmu5wz04e00eenq07xy4d6rhz |
| da | Danés | https://mozilladatacollective.com/datasets/cmu5unqiw008jnq079btgdfgm |
| de | Alemán | https://mozilladatacollective.com/datasets/cmu5ktqhe00pgmh07p1xamabd |
| el | Griego | https://mozilladatacollective.com/datasets/cmu62fru800nko107kvyi4hrc |
| en | Inglés | https://mozilladatacollective.com/datasets/cmu5jplf300nwmh07iqvk9leo |
| es | Español | https://mozilladatacollective.com/datasets/cmu5kitx700pemi073feoiqqu |
| hi | Hindi | https://mozilladatacollective.com/datasets/cmu5vlext009to107ev1s9lk8 |
| ko | Coreano | https://mozilladatacollective.com/datasets/cmu5rwtaf003dnq07e7n3q6tf |
| nl | Neerlandés | https://mozilladatacollective.com/datasets/cmu62gjbl00nso107n7ct8dyl |
| ro | Rumano | https://mozilladatacollective.com/datasets/cmu5w65wf00ccnq07n7jxral6 |
| ru | Ruso | https://mozilladatacollective.com/datasets/cmu5x45pn00dao107j4o9w2yv |
| uk | Ucraniano | https://mozilladatacollective.com/datasets/cmu5wgebl00d0nq07ktip1i6c |

## Tres variantes regionales que no se suman a los locales exactos

| Locale | Identificador | Estado |
|---|---|---|
| zh-CN | cmu5lcunh00qimh078sdd5so8 | Pendiente de política regional/lingüística |
| zh-HK | cmu5wp2bp00dgnq07ylmgbnrz | Pendiente de confirmar variedad hablada/escrita |
| zh-TW | cmu5wkw5i00c6o107jnm3t51u | Mandarín taiwanés/chino tradicional; mantener separado de zh genérico |

## Límites de esta evidencia

- Los 14 exactos son fichas de metadatos que coinciden con el locale base; no son archivos descargados.
- Las variantes regionales no se colapsan en zh. En particular, zh-HK no debe asumirse automáticamente como mandarín.
- El paquete de cada idioma debe volver a comprobarse en Mozilla Data Collective antes de descargar: nombre de dataset, release 27.0, tarea Scripted Speech, locale exacto y licencia CC0-1.0.
- El archivo público del catálogo incluye cero descargas. El importador local solo acepta train.tsv o train.tsv.gz.
- No se deben re-alojar o redistribuir los paquetes Common Voice. Este proyecto conserva únicamente la transcripción de entrenamiento necesaria, su procedencia y hashes; elimina audio, rutas, IDs de hablantes y metadatos demográficos.
- Tener una ficha no demuestra que el proyecto haya adquirido el TSV, que la transcripción haya pasado auditoría local ni que el modelo haya sido entrenado.

Índice reconciliado: data/external-corpus/common-voice-v27-availability.json.
