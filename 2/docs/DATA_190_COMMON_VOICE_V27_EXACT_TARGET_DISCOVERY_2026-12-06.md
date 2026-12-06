# DATA-190 — descubrimiento exacto de locales Common Voice v27 para el catálogo 30/97 (2026-12-06)

**Área:** 2 — DATA-30  
**Estado:** herramienta metadata-only añadida; primera ejecución de CI del HEAD que la contiene pendiente.  
**Entrada:** catálogo oficial 30 idiomas / 97 tags y API pública de Mozilla Data Collective.  
**Salida:** informe de candidatos por locale exacto; no descarga ni importa texto.

## 1. Finalidad

Recorrer el catálogo público de Mozilla Data Collective para buscar datasets Common Voice Scripted Speech v27.0 que cumplan simultáneamente:
- búsqueda exacta por la familia/título de release;
- tarea ASR;
- licencia CC0-1.0;
- formato MP3;
- locale oficial que coincida literalmente con uno de los 97 tags de DATA-30.

No se convierte "en" en "en-US", "pt" en "pt-BR", "no" en "nn-NO" ni se asignan variantes por inferencia. Si no hay coincidencia exacta, el tag se informa como faltante para esa consulta.

## 2. API oficial y paginación

La herramienta usa GET https://mozilladatacollective.com/api/datasets con los filtros documentados:
- q=Common Voice Scripted Speech 27.0
- task=ASR
- license=CC0-1.0
- format=MP3
- limit=100 y page=N

Comprueba cada resultado por ID, nombre/descripción, locale, tarea, CC0, URL canónica, archivo TAR-GZ y tamaño. Deduplica por ID y detecta metadata contradictoria entre páginas. Si la paginación no alcanza el total informado, falla en lugar de emitir una cobertura parcial como completa.

## 3. Clasificación de la salida

Cada match tiene:
- metadataStatus=published-metadata-match;
- termsReviewRequired=true;
- accountAccessRequired=true;
- approvedForDownload=false;
- downloaded=false;
- imported=false;
- trainingRecords=0.

El estado "metadata match" no equivale a aceptación de términos, permiso de acceso, descarga, importación, entrenamiento, ni aprobación de una variante humana. Un tag con múltiples datasets candidatos se marca multiple-matches-require-review y no se elige automáticamente.

El informe contiene IDs, URLs, locales, tamaños y conteos de candidatos; no contiene texto fuente, muestras, IDs de frases, audio ni metadatos de participantes. No modifica DATA-30, los corpus propios ni los gates.

## 4. Ejecución

```bash
npm --prefix 2 run discover:common-voice-v27-targets -- --output ./common-voice-v27-target-discovery.json
```

El workflow Area 2-3 narrative integration ejecuta la misma consulta después del build independiente de Área 2 y publica el JSON metadata-only como artefacto con retención de 30 días. La consulta es pública y no necesita API key; no llama al endpoint de descarga.

## 5. Estado y límites al crear DATA-190

- El código y las regresiones de paginación/coincidencia exacta están añadidos.
- El primer ID individual confirmado manualmente continúa siendo nn-NO (cmu5ox9rt00ylmh073m7dl7ij); th también tiene ficha individual; nb-NO permanece pendiente de ID individual fijado.
- No se ha recibido aún el informe real producido por el workflow nuevo en el HEAD que contiene DATA-190; no se adelanta el número de tags que aparecerán.
- Los candidatos que salgan del descubrimiento pasan después por revisión de términos/condiciones, aceptación por el propietario en MDC, verificación de metadatos individuales y descarga autenticada DATA-189.

## 6. Próximo paso

Examinar el artefacto del primer CI de DATA-190; actualizar el registro solo con IDs individuales y locales comprobados, y priorizar los tags faltantes. Después, ejecutar adquisiciones autenticadas lote por lote y reconciliar recibos privados antes de contar frases importadas.
