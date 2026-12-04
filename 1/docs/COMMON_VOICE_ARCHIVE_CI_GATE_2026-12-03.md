# Puerta CI del extractor Common Voice — 3 de diciembre de 2026

El flujo de ingreso Common Voice 27.0 debe validar el extractor TAR.GZ junto al importador TSV existente. La puerta dedicada `npm run verify:common-voice-archive` ejecuta las pruebas del extractor ordinario y de rutas PAX extendidas; `npm run verify:common-voice-import` incorpora ambas además de las regresiones de importación por lote, procedencia y lector externo.

## Casos exigidos

- Selecciona exclusivamente el miembro regular `train.tsv`; los archivos de audio y todas las demás particiones se saltan sin extraerse.
- Rechaza `train.tsv` duplicado, ausente, enlazado, truncado o con ruta TAR insegura.
- Resuelve correctamente rutas de miembro extendidas por PAX.
- Verifica SHA-256 del archivo TAR.GZ completo y del TSV de entrenamiento extraído.
- Borra el TSV temporal después de importar y en todas las rutas de error.
- No persiste audio, IDs de hablante, rutas de clips ni metadatos demográficos.

La prueba automática usa archivos TAR.GZ sintéticos. No descarga datos de Mozilla ni cuenta como adquisición de Tamil o Urdu. La adquisición real requiere que el titular de acceso complete los pasos de Mozilla Data Collective y aporte el paquete oficial CC0 correspondiente.
