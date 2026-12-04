# Puerta CI del extractor Common Voice — 3 de diciembre de 2026

> **HISTÓRICO / SUPLANTADO — NO EJECUTAR:** esta ficha describe un pipeline, adquisición, auditoría o importación anterior de material lingüístico externo. La política vigente `OWNER-COPYRIGHT-REFERENCE-ONLY-2026-12-03` permite solo consulta lícita como referencia para desarrollo independiente; no autoriza copiar/descargar, importar, procesar, probar con texto externo, entrenar, redistribuir ni integrar esos materiales. No reutilizar corpus, perfiles o resultados históricos. Consultar [PROJECT_PERMISSIONS.md](../../PROJECT_PERMISSIONS.md) y [AGENTS.md](../../AGENTS.md).


El flujo de ingreso Common Voice 27.0 debe validar el extractor TAR.GZ junto al importador TSV existente. La puerta dedicada `npm run verify:common-voice-archive` ejecuta las pruebas del extractor ordinario y de rutas PAX extendidas; `npm run verify:common-voice-import` incorpora ambas además de las regresiones de importación por lote, procedencia y lector externo.

## Casos exigidos

- Selecciona exclusivamente el miembro regular `train.tsv`; los archivos de audio y todas las demás particiones se saltan sin extraerse.
- Rechaza `train.tsv` duplicado, ausente, enlazado, truncado o con ruta TAR insegura.
- Resuelve correctamente rutas de miembro extendidas por PAX.
- Verifica SHA-256 del archivo TAR.GZ completo y del TSV de entrenamiento extraído.
- Borra el TSV temporal después de importar y en todas las rutas de error.
- No persiste audio, IDs de hablante, rutas de clips ni metadatos demográficos.

La prueba automática usa archivos TAR.GZ sintéticos. No descarga datos de Mozilla ni cuenta como adquisición de Tamil o Urdu. La adquisición real requiere que el titular de acceso complete los pasos de Mozilla Data Collective y aporte el paquete oficial CC0 correspondiente.

## DATA-176 — contrato del recibo y regresión de hash — 2026-12-03

El recibo de ingreso expone el bloque `importedTraining`, incluido `outputFileSha256`. Se corrigió una aserción de prueba heredada que consultaba el campo inexistente `imported`; el extractor y el formato del recibo no cambiaron.

CI Área 1 Common Voice [#47243281401](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47243281401): `success`. `verify:common-voice-import`: **46/46 PASS**; lector externo: **9/9 PASS**; cero fallos. La prueba verifica el SHA del archivo importado contra el recibo y mantiene las comprobaciones de procedencia, extracción exclusiva de `train.tsv`, eliminación del TSV temporal y descarte de audio/IDs de hablante/demografía.

Esto valida el adaptador con archivos TAR.GZ sintéticos. No acredita descarga real de paquetes Common Voice ni cambia el contador de corpus Common Voice adquirido: esa descarga sigue requiriendo al titular del acceso en Mozilla Data Collective.
