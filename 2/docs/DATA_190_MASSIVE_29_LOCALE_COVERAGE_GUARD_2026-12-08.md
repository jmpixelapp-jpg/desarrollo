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

## Validación pendiente

El cambio de código dispara el workflow `DATA-30 — public MASSIVE 1.1 auxiliary acquisition`, que ejecuta pruebas, descarga el archivo oficial, prepara los 29 locales, entrena la cabeza neuronal auxiliar y verifica métricas por idioma base. Hasta que el workflow termine correctamente, no se declara una adquisición ni un entrenamiento completados.

## Próximo paso

Tras la ejecución, registrar en el manifiesto de fuentes la versión, checksum, recuentos reales por locale/base, tamaño de staging y métricas de validación/test; después evaluar la integración del conocimiento de intención/slots con el motor principal sin mezclar particiones ni atribuciones.
