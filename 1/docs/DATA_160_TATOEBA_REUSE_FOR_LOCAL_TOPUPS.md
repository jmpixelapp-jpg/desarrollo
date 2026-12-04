# DATA-160 — reutilización auditada de Tatoeba para top-ups locales

> **HISTÓRICO / SUPLANTADO — NO EJECUTAR:** esta ficha registra una operación, adquisición, auditoría, métrica o procedimiento anterior para material externo. La política vigente `OWNER-COPYRIGHT-REFERENCE-ONLY-2026-12-03` permite únicamente consulta lícita como referencia para desarrollo independiente; no autoriza copias/descargas, importaciones, procesamiento, pruebas con texto externo, entrenamiento, redistribución ni integración al producto. Los archivos y cifras históricas no son corpus activo ni recursos reutilizables. Consultar [PROJECT_PERMISSIONS.md](../../PROJECT_PERMISSIONS.md) y [AGENTS.md](../../AGENTS.md).


> **HISTÓRICO / SUPLANTADO — NO EJECUTAR:** este documento describe una adquisición, importación o entrenamiento externo anterior. La política vigente permite únicamente consulta lícita como referencia para desarrollo independiente; no autoriza descarga/copia, importación, entrenamiento, redistribución ni incorporación al producto. Consultar [PROJECT_PERMISSIONS.md](../../PROJECT_PERMISSIONS.md) y [AGENTS.md](../../AGENTS.md).


**Área:** Carpeta 1  
**Rama:** `main`  
**Estado:** implementación y pruebas end-to-end en CI.

## Objetivo

Una vez adquiridos los 30 idiomas de Tatoeba en el ordenador, no volver a descargar 115.414 (u otro volumen ya adquirido) solo para añadir filas Common Voice. El modo reusa exactamente el lote local completo, lo re-audita y vuelve a generar el manifiesto/perfil combinado.

## Uso

Después de ejecutar DATA-153 y conservar el mismo `-OutputRoot`, descargar Common Voice 27.0 CC0 de Tamil/Urdu, extraer solo los TSV train y ejecutar:

```powershell
powershell -ExecutionPolicy Bypass -File .\1\scripts\prepare-private-training-data.ps1 -ReuseExistingTatoeba -CommonVoiceTamilTrainTsv "D:\CV27\ta\train.tsv" -CommonVoiceUrduTrainTsv "D:\CV27\ur\train.tsv"
```

Si la importación Common Voice ya existe, añadir `-Overwrite` para reemplazar sus archivos; también permite reemplazar el manifiesto y perfil del mismo día. El corpus Tatoeba reutilizado no se elimina ni se vuelve a adquirir.

## Puertas de reutilización

El módulo `prepare-private-external-training-data.mjs`:
1. Ejecuta el auditor Tatoeba sobre el resumen y archivos locales.
2. Requiere `status=pass`, cero incidencias, schema/sourceRegistry correctos, `train-only`, 30/30 idiomas, cero errores/checkpoints parciales.
3. Compara los conteos por idioma entre resumen, auditor y lista de archivos.
4. Compara por idioma nombre, número de filas y SHA-256 del archivo.
5. Solo si coincide todo, pasa el resumen existente a la preparación normal; el manifiesto combinado vuelve a auditar Tatoeba y Common Voice, DATA-147 lee todas las filas y el entrenador vuelve a calcular el perfil.

Si falta el resumen, la cobertura no es 30/30, hay archivos parciales o cualquier hash/conteo no coincide, la reutilización falla cerrada. No realiza llamadas HTTP a Tatoeba.

## Opciones incompatibles

- `-Resume` no se combina con `-ReuseExistingTatoeba`: reanudar es para un checkpoint incompleto, reutilizar es solo para un lote ya completo.
- `-Cc0Only` tampoco se combina: no puede filtrarse retroactivamente una adquisición ya existente. La licencia por fila permanece exactamente como quedó auditada en el corpus local.
- `-DryRun` no se combina porque el modo de reutilización ejecuta auditorías de archivos privados.
- Si se usó un `-OutputRoot` diferente al adquirir Tatoeba, hay que repetir exactamente esa ruta.

## Privacidad y contabilidad

El modo no copia archivos Tatoeba ni imprime oraciones. El manifiesto solo registra metadatos/hashes; el perfil sigue almacenando claves hash y contadores. El corpus de entrada permanece en el almacenamiento privado local. La importación Common Voice sigue siendo local y solo admite `train.tsv`/ `train.tsv.gz`, release 27.0, CC0-1.0 y locale exacto. Dev/test/audio/IDs de hablante/demografía quedan excluidos.

## Evidencia

La prueba de integración en `prepare-and-train-external-corpus-profiles.test.mjs` crea 30 filas Tatoeba sintéticas, realiza una primera preparación, importa dos filas Common Voice sintéticas y luego ejecuta el perfil combinado con `reuse-existing-tatoeba`. Verifica que no se vuelve a llamar a la adquisición, que el manifiesto/lector/DATA-147/modelo contienen 32 registros y que el perfil conserva ambos orígenes en Tamil/Urdu sin almacenar las frases.

## Preauditoría obligatoria antes de importar Common Voice — 2026-12-03

El lanzador PowerShell ya no importa TSV Common Voice primero y verifica Tatoeba después. Cuando se usa -ReuseExistingTatoeba, ejecuta una fase previa mediante --reuse-existing-tatoeba --preflight-reuse-only --output-root=RUTA antes de cualquier importación Common Voice.

La fase de preflight:
- vuelve a auditar el corpus Tatoeba existente;
- exige estado completo 30/30, cero incidencias, resumen íntegro, conteos por idioma/archivo y SHA-256 coincidentes;
- valida físicamente la raíz privada;
- no crea carpetas de salida, manifiestos ni perfiles y no modifica los archivos Tatoeba;
- devuelve un resultado de solo lectura y código de salida distinto de cero si el corpus no es reutilizable.

Solo después de que el preflight termine correctamente el lanzador permite ejecutar el importador Common Voice. Si la preauditoría falla, se detiene y no importa TSV ni crea un top-up parcial.

La prueba Windows [#47078528684](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47078528684) terminó success: comprobó el orden preflight → importación batch → pipeline, y simuló una preauditoría fallida para confirmar que Common Voice no se inicia. El npm de esa regresión fue un stub; no descargó corpus ni sustituyó la validación real del Tatoeba del propietario. La prueba Node del CLI real y del código de salida queda cubierta en la suite de Área 1.
