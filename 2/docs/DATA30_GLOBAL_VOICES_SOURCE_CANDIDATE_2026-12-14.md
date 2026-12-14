# DATA-30 — candidato de corpus multilingüe Global Voices / ILSP PGV

**Fecha:** 2026-12-14  
**Ámbito:** exclusivamente `2/`  
**Estado:** candidato registrado en cuarentena; **no descargado, no admitido y no utilizado para entrenamiento**.

## Motivo de selección

ILSP Parallel Global Voices (PGV) ofrece una ruta pública a archivos monolingües en formato XML compatible con XCES, además de archivos TMX derivados de alineación de traducciones. Es relevante para reforzar varios idiomas con baja cobertura documental dentro de los 30 idiomas objetivo.

El catálogo público del proyecto expone un patrón de archivo por idioma:

```text
https://nlp.ilsp.gr/pgv/archives/{languageCode}.zip
```

El corpus describe contenido de Global Voices de 2015–2016. La documentación de la publicación informa 174.629 documentos monolingües totales, 151.071 documentos implicados en al menos un par de traducción y 8.356.943 alineaciones para 756 pares de idiomas. Son cifras publicadas por la investigación, no documentos descargados, aceptados o consumidos por DATA-30.

## Licencias: dos ámbitos que no deben confundirse

- El contenido original publicado por Global Voices se identifica bajo **CC BY 3.0**. La atribución debe preservar autor/creador, aviso de copyright y licencia, título cuando exista, enlace al material y declaración de modificaciones cuando se hayan efectuado.
- Los recursos derivados de alineación de documentos/segmentos se describen bajo **CC BY 4.0**. Esa licencia para alineaciones no se extiende automáticamente al texto monolingüe subyacente.
- El registro mantiene los dos ámbitos en campos distintos y deja `trainingEligible=false`, `ingestEligible=false` y `productEligible=false`.

## Cobertura publicada de documentos emparejados

La tabla de la publicación informa los siguientes documentos por lengua que participan en al menos un par. Se agrupan las dos escrituras chinas en el idioma base DATA-30 `zh`; no se infieren variantes regionales.

| Idioma base | Documentos emparejados reportados |
|---|---:|
| Árabe (ar) | 3.560 |
| Bengalí (bn) | 7.348 |
| Checo (cs) | 464 |
| Danés (da) | 316 |
| Alemán (de) | 2.608 |
| Griego (el) | 3.623 |
| Inglés (en) | 39.743 |
| Español (es) | 30.425 |
| Persa (fa) | 760 |
| Filipino (fil) | 254 |
| Francés (fr) | 15.422 |
| Hebreo (he) | 22 |
| Hindi (hi) | 164 |
| Indonesio (id) | 505 |
| Italiano (it) | 4.700 |
| Japonés (ja) | 1.886 |
| Coreano (ko) | 350 |
| Neerlandés (nl) | 1.273 |
| Polaco (pl) | 1.606 |
| Portugués (pt) | 5.128 |
| Rumano (ro) | 69 |
| Ruso (ru) | 3.530 |
| Sueco (sv) | 339 |
| Turco (tr) | 153 |
| Urdu (ur) | 136 |
| Chino (zh; simplificado + tradicional) | 10.010 |

**Interpretación:** estos recuentos son un subconjunto de documentos emparejados reportados por la publicación, no el tamaño total de cada archivo monolingüe. El catálogo revisado ofrece presencia publicada en 25 idiomas base DATA-30; faltan noruego (no), tamil (ta), tailandés (th), ucraniano (uk) y vietnamita (vi). Esto no prueba ausencia de fuentes en Internet ni cobertura de las 97 variantes.

## Condiciones obligatorias antes de admitir texto

1. Descargar el archivo por idioma desde el sitio oficial y conservar URL final, tamaño, fecha de recuperación y SHA-256 del archivo.
2. Inspeccionar el ZIP de forma segura antes de extraer: límites de tamaño/expansión, rutas relativas sin traversal, archivos regulares, sin enlaces simbólicos ni dispositivos.
3. Confirmar el esquema real de XML XCES mediante muestras y parseo estricto; no asumir rutas XML o nombres de campos a partir de una descripción.
4. Por cada documento, recuperar y validar título, autor/creador o publisher, URL original HTTPS, fecha/edición y licencia de origen. Si faltan URL o evidencia de licencia por obra, se excluye el documento.
5. Conservar traducción/autoría cuando aparezcan; registrar el original y la traducción como documentos separados con su procedencia exacta.
6. Examinar privacidad, PII, contenido sensible, idioma/script, calidad, duplicados, solapamiento con DATA-77 train/calibration/test y contenido malformado. Los descartes se reportan agregadamente.
7. Asignar solo la lengua base exacta del recurso. No derivar regionales como `pt-BR`, `zh-TW`, `en-US` o similares a partir de país, URL, medio o dialecto supuesto.
8. Admitir únicamente a `train`; nunca insertar en calibración ni test independiente. Conservar atribución CC BY 3.0 en registros privados y en los artefactos/modelos derivados.
9. Publicar solo reportes agregados y hashes de archivo; no publicar textos, URLs de documentos, autores individuales ni hashes de texto por documento.
10. Solo incrementar los contadores de adquisición/preparación/entrenamiento después de que el recibo demuestre cada etapa y que los ejemplos llegaran realmente al optimizador.

## Estado de este cambio

El candidato está en `data/external-training-sources/registry.json` bajo `candidateSources`, con bloqueo explícito de importación y entrenamiento. La política de fuentes activas no lo admite y las pruebas comprueban que las operaciones `text-import` y `training` fallan cerradas. No se incorporó texto, no se creó un feed de entrenamiento y los contadores de adquisición/aceptación/optimizador permanecen en cero.

## Fuentes públicas

- ILSP Parallel Global Voices: https://nlp.ilsp.gr/pgv/
- Prokopidis, Papavassiliou y Piperidis (2016), *Parallel Global Voices: a collection of multilingual corpora with citizen media stories*, LREC: https://aclanthology.org/L16-1144/ y https://www.lrec-conf.org/proceedings/lrec2016/pdf/778_Paper.pdf
- CLARIN resource family: https://www.clarin.eu/resource-families/parallel-global-voices
- Creative Commons Attribution 3.0: https://creativecommons.org/licenses/by/3.0/
- Creative Commons Attribution 4.0: https://creativecommons.org/licenses/by/4.0/


## Auditoría técnica de un archivo pequeño sin admisión (desde 2026-12-14)

Se incorporó `scripts/audit-global-voices-candidate.mjs`, un sondeo de solo lectura que inspecciona el archivo público hebreo (`heb.zip`) como candidato pequeño. Se activa en el entrenamiento externo completo cuando existe `COMPRENSION30_TATOEBA_PREPARED`, o manualmente con `DATA30_ENABLE_GLOBAL_VOICES_AUDIT=1`; puede desactivarse con `DATA30_DISABLE_GLOBAL_VOICES_AUDIT=1`.

El auditor:
- descarga solamente desde HTTPS en `nlp.ilsp.gr` y exige que el redirect final conserve el host/ruta oficiales;
- aplica límites al ZIP comprimido, bytes expandidos, número de entradas y tamaño de XML;
- rechaza ZIP multi-disco/ZIP64 no soportado, rutas absolutas o con traversal, nombres duplicados, symlinks, archivos especiales, cifrado, métodos de compresión desconocidos y CRC32/tamaños incorrectos;
- inspecciona XML en memoria, rechaza DTD/ENTITY, exige un único root balanceado y no evalúa ni conserva valores de texto/atribución;
- agrega presencia de nombres de campos de título, autor, URL de origen y metadatos de derechos por documento;
- devuelve solo hash SHA-256 del archivo, tamaño, conteos y nombres de tags/atributos agregados. No conserva el XML, nombres de miembros, IDs de documentos, URLs de artículos ni valores de autor.

El resultado del sondeo se agrega al recibo del modelo como `globalVoicesCandidateAudit`, junto con `globalVoicesCandidateAuditPolicy` que deja explícito que la fuente no está admitida, no entra en train/calibration/test y no bloquea otras fuentes autorizadas. **No agrega documentos a train, no modifica el registro de fuentes admitidas y mantiene en cero los contadores de importación/aceptación/optimizador.** Incluso si todos los campos aparecen, el siguiente paso sigue siendo la revisión de la licencia/atribución exacta por obra, deduplicación, privacidad y calidad. Un fallo de red o de archivo queda registrado como `blocked-or-unavailable` y no interrumpe otras fuentes activas.

Las pruebas `tests/audit-global-voices-candidate.test.mjs` usan archivos sintéticos para cubrir metadatos presentes, XML malformado/DTD, ZIP traversal, symlink, CRC incorrecto, fallo HTTP y el límite de código de idioma. No sustituyen la lectura del archivo real: el recibo CI debe confirmar que se descargó e inspeccionó `heb.zip`.
