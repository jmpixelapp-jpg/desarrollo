# DATA-117 — calidad de entrenamiento externo entre fuentes y cobertura exacta por tag

> **ACLARACIÓN DE POLÍTICA VIGENTE — 2026-12-06:** esta auditoría conserva resultados históricos obtenidos bajo una política anterior. DATA-30 puede adquirir y utilizar corpus externos para desarrollo/entrenamiento cuando se verifiquen licencia, términos, privacidad, atribución y derechos para cada recurso, release y operación concreta, según DATA-159 y PROJECT_PERMISSIONS.md. Las restricciones reference-only de esta ficha están supersedidas y no son política actual. Los resultados históricos no autorizan por sí solos reutilizar los archivos descritos ni acreditan cobertura 30/97; revisar cada recurso de nuevo antes de descargar/importar/entrenar.

**Área:** 2 — adquisición y preparación.  
**Estado:** intake real de Tatoeba validado en CI; validación final del HEAD de la PR en curso.  
**Alcance:** corpus externo auxiliar, privado y de entrenamiento únicamente. DATA-30 permanece separado.

## Brecha detectada

La importación eliminaba duplicados dentro de un lote/dataset, pero el entrenador volvía a identificar los ejemplos usando `documentId + textSha256`. La misma frase procedente de dos fuentes podía, por tanto, contarse dos veces. Además, una copia podía caer en train y otra en holdout, inflando el volumen y permitiendo una fuga de contenido entre particiones.

Los recibos de preparación exponían conteos por idioma base, pero no el recuento por cada tag exacto del catálogo. Esto impedía distinguir claramente un locale/regional tag realmente declarado de un código base asignado como fallback.

## Cambios implementados

### 1. Deduplificación entre fuentes antes del split

- El entrenador verifica el SHA-256 del texto fuente y después calcula una clave normalizada `baseLanguage + SHA-256(NFC + lowercase(text))`.
- Solo se conserva una instancia de cada superficie normalizada por idioma base, aunque aparezca en varios datasets o tags regionales.
- La partición determinista train/holdout usa esa misma clave, de modo que las copias no pueden cruzar entre particiones.
- La selección de la copia es reproducible: prioriza Public Domain, luego CC0, CC-BY y ODC-By; los empates se resuelven por dataset, versión e ID documental.
- El modelo informa `inputRecords`, `uniqueLanguageTextRecords` y `duplicateLanguageTextRecordsExcluded`, sin guardar textos, IDs ni hashes fuente en el modelo.

### 2. Cobertura de idioma y tag en los recibos

Cada preparación externa informa:
- conteos por idioma base y por tag exacto;
- número de tags objetivo representados y lista de tags faltantes;
- registros cuyo tag se declaró exactamente;
- variantes regionales exactas;
- registros asignados al tag base por fallback.

Una etiqueta ISO o un alias no se eleva a variante regional. Common Voice puede aportar tags regionales exactos solo cuando la etiqueta y la attestation del locale coinciden; Tatoeba y códigos sin variante siguen en el tag base.

## Pruebas añadidas

- Duplicación de la misma frase entre fuentes, con diferencias de mayúsculas/minúsculas: se conserva una sola copia antes del holdout.
- Reversión del orden de entrada: la selección y evaluación siguen siendo deterministas.
- Cobertura con una fila ISO fallback y dos locales regionales exactos: el informe separa base, variantes y tags ausentes.
- Se conserva la verificación del hash original antes de normalizar para deduplicación.

## Verificación

Desde la raíz del repositorio:

```bash
npm --prefix 2 run build
node --test 2/tests/external-training-corpus.test.mjs
npm --prefix 2 test
```

## Validación con datos reales — Tatoeba CC0

Workflow de intake [47170587517](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47170587517), sobre el commit de implementación `31d5c90f1d8aa5796430d0fe9340c52d090f7f07`: **success**.

- Export oficial CC0-1.0 del 3 de diciembre de 2026; 41.873.338 bytes y 86.952 frases aceptadas, 475.361 rechazadas.
- Idiomas base representados: 20/30. Tags objetivo representados: 20/97. Los 86.952 registros se asignaron al tag base; 0 locales regionales exactos y 77 tags objetivo ausentes. No se infieren variantes.
- Importación inicial: 0 duplicados exactos. Deduplificación de entrenamiento tras NFC/lowercase: **11 duplicados normalizados excluidos**, 86.941 superficies únicas.
- Partición resultante: 78.226 documentos train y 8.715 holdout.
- Holdout provisional: 8.651 evaluados, 8.509 correctos top-1 (**98,3586 %**), macro promedio **98,7847 %**. Solo bn, en, fr, ru y uk superaron el mínimo provisional.
- El receipt agregado [DATA-117 Tatoeba](../reports/data117-tatoeba-cross-source-dedup-ci.json) no contiene texto fuente, IDs de registros ni hashes de textos individuales; el corpus preparado/modelo completo permanecen como artefactos privados del workflow.

La mejora reduce duplicación y fuga entre particiones, pero no aumenta la cobertura de origen: quince idiomas representados siguen bajo el umbral; diez idiomas base no aparecen; y no hay evidencia de variantes regionales en este export.

## Límites

- Esto mejora el uso de corpus externos autorizados como señal auxiliar de superficie; no los convierte en escritos literarios DATA-30 ni en corpus humano/gold.
- No crea variantes regionales cuando la fuente no las declara.
- No certifica naturalidad, morfología, semántica ni comprensión narrativa.
- No activa gates ni runtime de producto. G-DATA-30/G-EXTRACT-30 no cambian y la interpretación sigue bloqueada.
- Los ficheros de texto y registros de fuente continúan en `2/.private-training-corpus/`, nunca en Git.
