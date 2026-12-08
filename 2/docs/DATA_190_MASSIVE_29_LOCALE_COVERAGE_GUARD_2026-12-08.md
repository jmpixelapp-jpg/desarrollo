# DATA-190 — control de cobertura efectiva para MASSIVE 1.1

**Fecha:** 2026-12-08  
**Área:** 2 — DATA-30  
**Fuente:** Amazon MASSIVE 1.1  
**Licencia:** CC BY 4.0

## Objetivo

Activar una adquisición pública y sin claves del corpus MASSIVE 1.1 y evitar que la mera presencia de archivos se confunda con cobertura lingüística real. El mapa aprobado contiene 29 tags exactos y 28 idiomas base; incluye `id-ID` y `tr-TR`, además de `nb-NO` y dos tags chinos (`zh-CN`, `zh-TW`). No inventa locales para checo ni ucraniano.

## Cambios implementados

1. Añadida `validateMassiveCoverage`, que exige al menos un registro válido en cada uno de los 29 locales y en cada uno de los 28 idiomas base. Rechaza locales extraños, tags ausentes y conteos vacíos.
2. La adquisición calcula y conserva conteos por locale y por idioma base en el informe agregado, sin publicar texto.
3. El procesamiento JSONL respeta backpressure del stream de escritura; evita acumular el corpus completo en memoria al preparar el staging privado.
4. Añadida prueba unitaria para cobertura completa, locale ausente y locale fuera del alcance.
5. El workflow exige la cobertura efectiva de 29 locales y 28 idiomas base antes de aceptar la adquisición y el modelo.

## Flujo de datos y entrenamiento

- Descarga desde el S3 público oficial de Amazon, con HTTPS, límite de tamaño, comprobación del origen y SHA-256.
- Verificación de la licencia CC BY 4.0 y conservación de la atribución de FitzGerald et al. (ACL 2023) y Amazon.
- Conserva los splits originales `train`, `dev` y `test`; `dev` se convierte en validación y `test` permanece separado y no se utiliza para optimización.
- Preserva etiquetas reales de intent, scenario y slot; excluye worker IDs, juicios de anotadores y metadatos demográficos.
- Los textos preparados permanecen en staging privado del runner. El artefacto publicado contiene informes agregados y el modelo auxiliar, no el corpus de texto.

## Alcance y límites

MASSIVE aporta supervisión real para clasificación de intención, slots y escenarios. No constituye evidencia de comprensión narrativa, memoria, causalidad, diálogo literario ni generación abierta. El modelo MASSIVE es una cabeza neuronal auxiliar; no debe presentarse como sustituto ni como prueba de que el motor narrativo principal ya domina esas capacidades.

El registro mantiene `data30InventoryEffect: none` y `productRuntimeIntake: false`: el corpus no se mezcla con los escritos originales ni se incorpora al runtime del producto sin una integración y evaluación separadas.

## Resultado de la primera ejecución real

<details>
<summary>Execution record</summary>

- Workflow: [48055246953](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48055246953)
- Estado: **success**
- Archivo oficial: 40,251,390 bytes; SHA-256 `4cba5faa11c71437928e17cb1b9b3d8b8e727e7ea363a3a9a8045e19c0491577`
- Registros aceptados: **479,109**
- Recuento: 16,521 por cada uno de los 29 locales exactos; chino suma dos locales y 33,042 ejemplos base.
- Particiones: 333,906 train; 58,957 validation; 86,246 test.
- Staging privado preparado: 355,117,899 bytes.
- Modelo: `data30-massive-intent-mlp-4`, 4,068,505 bytes, 60 clases de intención, 10 épocas.
- Validación: accuracy 42.58%; macro-F1 39.05%.
- Test separado: accuracy **43.44%**; macro-F1 **39.30%**.
- Test por locale: 2,974 ejemplos por locale; accuracy entre 37.49% (ar-SA) y 52.08% (da-DK); macro-F1 entre 31.27% (ta-IN) y 48.00% (da-DK).
- La validación no contiene soporte para `audio_volume_other`; el test no contiene soporte para `cooking_query`. No se reescribieron los splits originales para ocultar esa limitación.
- El test no se usó para optimización. El modelo no almacena utterances y no usa worker IDs.
- Artefacto agregado: ID `16165851596`, incluye informe de adquisición, informe de entrenamiento y modelo, sin publicar el corpus de texto.

</details>

La primera ejecución demuestra adquisición y entrenamiento reales de una cabeza auxiliar de clasificación de intenciones. El resultado es un baseline experimental, no una capacidad de comprensión general: 43.44% de accuracy y 39.30% de macro-F1 en 60 clases sigue siendo modesto. No se entrenó una cabeza de slots en esta ejecución.

La segunda ejecución, que incorpora la nueva prueba unitaria de cobertura y la aserción final de los 29 locales, también terminó correctamente. Confirmó los mismos recuentos y métricas, y produjo el artefacto canónico indicado arriba.

## Próximo paso

Registrar el recibo de ejecución en el manifiesto de fuentes después de la segunda validación; después mejorar el modelo con supervisión de slots y análisis de errores por clase/idioma, sin tocar los splits ni mezclar atribuciones.
