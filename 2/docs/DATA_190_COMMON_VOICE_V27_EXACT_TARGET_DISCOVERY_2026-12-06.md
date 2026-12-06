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

## 5. Evidencia de ejecución y límites

**Primera ejecución real de la consulta general, run 47624137052, commit `bd2c4d9291a457e983a16b35bbf4cf0d3dea9f0f`:** la API pública devolvió 165 resultados en dos páginas; tras filtrar metadatos exactos, la consulta general encontró 18 tags objetivo y 16 idiomas base, con 79 tags sin coincidencia y 14 idiomas base sin coincidencia en esa búsqueda. Esto es el resultado de los filtros de catálogo utilizados, no una cobertura completa de Common Voice.

La revisión reveló que el buscador general no devolvía dos fichas individuales previamente identificadas (`nn-NO` y `th`). DATA-190 se amplió para consultar directamente el detalle público y metadata Croissant de cada ID del registro con `evidenceKind=dataset-detail`. Una ficha solo se suma si la API confirma ID, URL canónica, locale exacto, release v27.0, CC0-1.0, task y archivo, y Croissant confirma `inLanguage`, licencia y URL exactos. Un locale diferente se rechaza, aunque el idioma base coincida. El workflow del HEAD actualizado debe volver a generar el artefacto para obtener el conteo revisado.

Estado de autorización por ficha individual: `nn-NO` (cmu5ox9rt00ylmh073m7dl7ij) y `th` (cmu5x5tj000f2nq0755h8qcy5) tienen IDs y locales en el registro; `nb-NO` aparece solo en una ficha de catálogo y sigue sin ID individual. Ninguna ficha de metadata está aprobada para descarga automáticamente.

No se han descargado paquetes ni importado frases en estas ejecuciones de descubrimiento. Los contadores de descarga/importación/entrenamiento continúan en cero. La descarga real exige aceptación humana de términos y credencial API del propietario, según DATA-189.

## 6. Próximos pasos

1. Examinar el artefacto del primer CI que incluya el cruce directo por ID, y confirmar que `nn-NO` y `th` coinciden en la API oficial.
2. Actualizar el registro solo con IDs individuales, locales exactos y metadatos verificables; investigar los tags restantes.
3. Ejecutar adquisiciones autenticadas lote por lote y reconciliar los recibos privados antes de contar frases importadas.


## Verificación directa: regla de precedencia y rechazo (2026-12-06)

La primera consulta general de MDC encontró 18/97 tags objetivo bajo sus filtros, pero omitió fichas que ya figuraban individualmente en el registro. La comprobación directa fue añadida y ejecutada en un primer intento; las dos fichas no pasaron el chequeo combinado ID/locale/release/licencia/Croissant, por lo que permanecen sin aprobación de descarga. El código posterior ahora informa exactamente qué nombres de campo discrepan y retira el match general para el mismo ID cuando la comprobación individual falla. Esta última mejora todavía requiere una ejecución CI nueva.

La página pública oficial confirma que la ficha Thai corresponde al locale `th`, CC0-1.0, dataset ID `cmu5x5tj000f2nq0755h8qcy5`, release 27.0; la ficha Norwegian Nynorsk de catálogo identifica `nn-NO`, CC0-1.0, ID `cmu5ox9rt00ylmh073m7dl7ij`. Esa evidencia pública no sustituye la respuesta API/Croissant usada por el gate automático. No contar esos tags como adquisiciones ni afirmar que la importación esté desbloqueada hasta que la comprobación directa pase.
