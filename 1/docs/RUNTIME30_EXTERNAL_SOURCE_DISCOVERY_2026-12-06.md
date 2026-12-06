# RUNTIME-30 — descubrimiento y auditoría inicial de fuentes externas

**Fecha de revisión:** 2026-12-06  
**Repositorio:** `jmpixelapp-jpg/desarrollo`, rama `main`, área `1/`  
**Objetivo:** ampliar la adquisición auténtica para los 30 idiomas sin incorporar material protegido ni asumir que “acceso gratuito” equivale a permiso de entrenamiento.

## 1. Regla de admisión

Una obra/recurso solo puede pasar a `authorized` si existe evidencia comprobable para el contenido concreto:
- CC0 1.0 aplicada al contenido, o dominio público verificable para la obra en una jurisdicción identificada.
- Identidad de obra, autoría, idioma/variante, edición/transcripción, URL estable, fecha/versión y SHA-256.
- Evidencia de derechos que cubra el texto y no solo el índice, empaquetado, metadatos o código del dataset.
- Revisión de privacidad y de datos personales; excluir conversaciones privadas, datos sensibles y material cuya publicación no pruebe permiso de reutilización.
- Registro en `data/external-corpus/authorized-literature-sources-v1.json` y adaptador seguro antes de descargar o entrenar.

No admitir CC BY, CC BY-SA, CC BY-NC, CC BY-ND, licencias desconocidas, material “free to access” sin licencia, ni obras con derechos de traducción/edición moderna no resueltos. No copiar código de terceros.

## 2. Inventario existente

El registro canónico consultado contiene **78 entradas distribuidas en los 30 idiomas objetivo**:
- 75 entradas de archivos de obras del repositorio `tideswellgroup/multilingual-classics-markdown`, fijado al commit `9b46e42725b2a7409d057eed93498682a3801099`, con declaración CC0 de la colección y evidencia de dominio público de cada obra en Estados Unidos.
- 2 obras de Project Gutenberg con fichas de derechos en Estados Unidos.
- 1 escaneo indonesio de 1918 con evidencia de dominio público en Indonesia; su OCR debe seguir marcado como no revisado.

Este conteo describe entradas registradas, no garantiza que todas hayan sido adquiridas correctamente en la ejecución más reciente ni que representen dialectos, géneros o registros suficientes. La allowlist puede crecer sin límite de cantidad, pero cada obra requiere revisión individual.

## 3. Fuentes encontradas durante la búsqueda

### 3.1 HPLT 2.0 / HPLT 3.0 — NO ADMITIR como corpus de entrenamiento con la evidencia actual

- Página del conjunto: https://hplt-project.org/datasets/v2.0
- Dataset card: https://huggingface.co/datasets/HPLT/HPLT3.0
- La página declara que el equipo **no posee los textos** y que la licencia CC0 cubre únicamente el **empaquetado** de los datos.
- Por tanto, CC0 del empaquetado no demuestra que cada texto subyacente esté libre de derechos ni concede por sí sola autorización para entrenar con esos textos.
- El corpus es multilingüe y voluminoso, pero el volumen/cobertura no corrige la falta de autorización sobre el contenido.
- Estado: `rejected-pending-per-work-rights`. No descargar, entrenar ni incorporar mientras no se pueda verificar la situación jurídica de cada documento fuente.

### 3.2 BYOB Public-Domain Book Corpus — CANDIDATO para auditoría por obra, no aprobado todavía

- Dataset: https://huggingface.co/datasets/disco-jack-basement/byob-pd-book-corpus
- La ficha declara curación “public domain only” y distribución CC0; indica que agrega materiales de Project Gutenberg, Standard Ebooks, Internet Archive y Wikisource.
- La propia ficha advierte que el aparato editorial de Wikisource puede estar bajo CC-BY-SA.
- Antes de usar cualquier elemento hay que inspeccionar su manifiesto por autor/obra, rastrear el archivo original y confirmar que tanto la obra como la transcripción/edición concreta son CC0 o dominio público. No reutilizar anotaciones, aparato editorial ni archivos derivados con licencia incompatible.
- Estado: `candidate-needs-per-work-audit`. No admitir el corpus completo ni inferir licencia de todos sus documentos a partir de la licencia del dataset.

### 3.3 CLARIN / CLARIN.SI — CANDIDATO selectivo, con revisión de privacidad y derechos

- Directorio de recursos: https://www.clarin.eu/resource-families/computer-mediated-communication-corpora
- La ficha de algunos recursos declara CC0, pero la página agrupa colecciones distintas y también muestra materiales con licencias restrictivas.
- Algunos recursos son conversaciones/chats; aunque un registro muestre CC0, se requiere revisar consentimiento, anonimización, datos personales y licencia del recurso exacto antes de cualquier entrenamiento.
- Estado: `candidate-needs-resource-specific-audit`; excluir conversaciones privadas o datos personales no necesarios.

### 3.4 Project Gutenberg — FUENTE DE DESCUBRIMIENTO, no licencia global automática

- Términos y catálogo: https://www.gutenberg.org/
- La condición de dominio público depende de la obra y de la jurisdicción; la declaración estadounidense no equivale automáticamente a dominio público mundial.
- Para cada nuevo libro comprobar autoría/fecha de fallecimiento, fecha de publicación, traducción, edición y aviso de derechos de la ficha individual. Preferir originales y transcripciones sin aportes editoriales protegidos.
- Estado: `candidate-per-work-review`.

## 4. Resultado de cobertura y brechas

- El inventario ya contiene al menos una fuente registrada para cada uno de los 30 idiomas objetivo.
- No se debe afirmar que existe corpus suficiente o equilibrado por idioma solo por tener una entrada.
- Prioridad de adquisición adicional: idiomas con pocas obras, variantes regionales, registros contemporáneos no privados, prosa narrativa y no narrativa, diálogo, textos informativos y muestras de distintos periodos.
- El siguiente paso no es descargar masivamente HPLT ni otra colección: es construir un proceso de descubrimiento y verificación por obra, y añadir únicamente registros aprobados.

## 5. Restricción de implementación detectada

La autorización documental vigente permite una cantidad ilimitada de fuentes CC0/dominio público verificadas, pero el validador `scripts/external-corpus-policy.mjs` todavía contiene comprobaciones codificadas para tres familias concretas: el repositorio MCM fijado a un commit, dos libros concretos de Gutenberg y el escaneo indonesio concreto. Por ello, **la autorización permite ampliar la allowlist, pero el código actual aún no admite automáticamente nuevas familias**.

Antes de incorporar nuevas fuentes, hay que ampliar el validador con tipos explícitos y seguros (por ejemplo, `cc0-work`, `public-domain-work`, `public-domain-scan`), cada uno con esquema de pruebas de derechos y adaptador dedicado. No relajar la validación a una URL arbitraria ni confiar en el campo `workLicense` sin evidencia.

## 6. Fuentes de referencia revisadas

1. HPLT Terms of Use: https://hplt-project.org/datasets/v2.0
2. HPLT dataset card: https://huggingface.co/datasets/HPLT/HPLT3.0
3. BYOB Public-Domain Book Corpus: https://huggingface.co/datasets/disco-jack-basement/byob-pd-book-corpus
4. CLARIN resource families: https://www.clarin.eu/resource-families/computer-mediated-communication-corpora
5. Project Gutenberg: https://www.gutenberg.org/

**Conclusión:** se identificaron candidatos adicionales, pero no se añadió ninguno al registro autorizado porque la evidencia pública revisada no basta para certificar, obra por obra, que el texto subyacente está libre de derechos y apto para entrenamiento. Es preferible una adquisición más lenta y jurídicamente trazable que contaminar el corpus con textos protegidos.
