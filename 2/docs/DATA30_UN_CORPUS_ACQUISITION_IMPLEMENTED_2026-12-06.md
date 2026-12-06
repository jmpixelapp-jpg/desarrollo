# DATA-30 — adquisición ejecutable del corpus paralelo ONU (2026-12-06)

## Cambio implementado
Se añade el script `2/scripts/acquire-un-parallel-corpus.mjs` y el workflow `.github/workflows/data30-acquire-un-corpus.yml`.

El script consulta la página oficial, descubre los cuatro fragmentos del archivo UNv1.0.6way y el archivo oficial de evaluación, descarga los bytes originales, calcula SHA-256 por fragmento y archivo concatenado, valida las rutas del tar antes de extraer y conserva el material en directorios separados. Escribe `ACQUISITION-MANIFEST.json` con URL, tamaño, hash, derechos, atribución y limitaciones.

## Alcance real
La ONU declara que sus documentos oficiales/parlamentarios están en dominio público y que el material contiene traducciones manuales alineadas en seis idiomas oficiales: árabe, chino, inglés, francés, ruso y español. Se conserva la atribución a Naciones Unidas y la referencia Ziemski, Junczys-Dowmunt y Pouliquen (LREC 2016).

El archivo oficial test/dev se conserva separado en `official-test-dev/` y queda marcado como evaluación; no se mezcla con entrenamiento.

## Lo que no resuelve
- No aporta supervisión verificada para las nueve tareas.
- No cubre por sí solo los 97 tags exactos DATA-30.
- No se crean etiquetas semánticas, sintácticas, de contexto, comprensión o variante regional por inferencia.
- Adquirir y conservar fuentes no equivale a entrenar ni demuestra competencia lingüística.

## Ejecución
El workflow se dispara al añadir/modificar el script o manualmente. En local con Node 22 y acceso HTTPS: `node 2/scripts/acquire-un-parallel-corpus.mjs`.

Salida privada predeterminada: `2/.private-training-corpus/sources/un-parallel-corpus-v1/`. Puede cambiarse con `DATA30_ACQUISITION_DIR`.

## Próximas verificaciones
1. Confirmar el run de Actions y el artefacto descargable.
2. Inspeccionar el contenido extraído y las convenciones de alineación.
3. Construir pares bilingües preservando IDs; solo esos pares son supervisión de traducción.
4. Adquirir fuentes específicas con anotación auténtica para las otras tareas y tags regionales.
5. Auditar cada treebank UD 2.19 individualmente por licencia antes de incluirlo.

## Fuentes oficiales
- Descargas: https://www.un.org/dgacm/content/uncorpus/Download
- Descripción, estadísticas, dominio público y atribución: https://www.un.org/dgacm/content/uncorpus
- Artículo LREC 2016: https://aclanthology.org/L16-1561/
