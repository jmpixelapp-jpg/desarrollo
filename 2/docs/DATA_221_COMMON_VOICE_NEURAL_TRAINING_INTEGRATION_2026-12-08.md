# DATA-221 — integración Common Voice CC0 al generador neuronal autoregresivo

**Fecha:** 2026-12-08  
**Estado:** adaptador y workflow implementados en rama; adquisición real aún requiere ejecución manual y el secreto MDC_API_KEY.

## Qué cambia

Common Voice v27.0 ya no queda limitado al perfil auxiliar de n-gramas. El workflow privado, tras descargar exclusivamente `validated_sentences.tsv`, prepara los registros y los entrega al generador neuronal autoregresivo v0.3.0 junto con DATA-77 original.

El adaptador nuevo valida:

- Recibo agregado v27.0, selección de máximo siete tags y dataset IDs oficiales.
- Licencia exacta CC0-1.0, release, URL oficial, tamaño y SHA-256 del archivo de origen.
- Locale explícito por frase y pertenencia al catálogo exacto de 97 tags.
- SHA-256 de cada frase, IDs únicos y conteos por tag contra el recibo.
- Ausencia de audio, identificadores de hablante y metadatos demográficos.
- Partición train-only; no mezcla Common Voice en calibration ni test.

Los registros se transforman a documentos de entrenamiento con `sourceId=mozilla-common-voice`, `split=train` y límite de dos muestras por documento. El modelo sigue seleccionando hiperparámetros con DATA-77 validation y evaluando únicamente en DATA-77 test.

## Seguridad y privacidad

- Los archivos preparados se copian a un directorio temporal fuera del repositorio con permisos 0700/0600 antes de llamar al entrenador.
- Los informes contienen solo conteos, tags, licencias, hashes y métricas; nunca el texto de las frases.
- El workflow publica únicamente el recibo derivado, el perfil auxiliar y el modelo/reporte neuronal si pasan las verificaciones.
- Una etapa `always()` elimina el texto privado, los preparados y los artefactos temporales.
- El `run_id` se valida antes de construir rutas y vuelve a validarse antes de limpiar.

## Selección lingüística

El lote por defecto usa siete tags exactos y pequeños: `nn-NO`, `nb-NO`, `he`, `ko`, `da`, `vi`, `hi`. Los tags noruegos permanecen diferenciados; no se infieren variantes regionales a partir de `no`.

## Ejecución pendiente

El workflow `.github/workflows/area2-common-voice-v27-private-acquisition.yml` es manual y necesita el secreto `MDC_API_KEY`. El descubrimiento del catálogo público ya pasó 5 pruebas, pero no descargó texto ni ejecutó esta integración. Hasta que el workflow privado termine correctamente, los contadores de frases Common Voice entrenadas siguen en cero.

## Validación automatizada

Se añade una suite específica para el adaptador, con casos positivos y rechazos de tags implícitos, licencia/recibo incorrectos, audio, hashes alterados y tags no registrados.
