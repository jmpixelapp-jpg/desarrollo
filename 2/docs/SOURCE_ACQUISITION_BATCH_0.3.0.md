# DATA-41 — recibos de lote con contraste de perfil 0.3.0

**Módulo:** `src/source-acquisition-batch.ts`  
**API:** `observeSourceAcquisitionBatch(input, options?)`  
**Versión:** `SOURCE_ACQUISITION_BATCH_VERSION = 0.3.0`  
**Paquete:** 0.12.92  
**Perfil lingüístico:** 0.1.0  
**Observador de superficie:** 0.6.0

## Cambio funcional

Cada recibo de documento incluye `languageFit`, el resultado que el observador de superficie calculó a partir de las letras y direcciones fuertes presentes en el texto fuente. Se conservan el perfil aplicado, escritura(s) observadas, escrituras inesperadas, direcciones observadas y estado del contraste.

La cobertura de variante agrega `profileFitStatusCounts` para `consistent`, `mixed`, `mismatch`, `unverifiable` y `partial`.

## Efecto sobre la preparación

- Solo `consistent` permite que el perfil pase esta comprobación preliminar.
- `mixed`, `mismatch`, `unverifiable` y `partial` agregan un requisito explícito de revisión a la variante y bloquean `readyForGoldAnnotation`.
- Una mezcla se conserva como posible cambio de escritura/código; no se convierte en error fatal ni se traduce a otra etiqueta.
- Una discrepancia no descarta el documento ni modifica el manuscrito; el recibo conserva el texto indirectamente por su hash y los metadatos de ajuste.

## Estado del lote

El lote cambia a `partial` si algún documento no es consistente con el perfil declarado. Esto no equivale a extracción parcial por presupuesto: `extractionStatus` sigue informando si se observó la fuente completa, mientras `languageFit` informa compatibilidad de escritura/dirección.

## Pruebas

Las pruebas nuevas ejercitan mismatch (hindi declarado con texto árabe), mezcla árabe/latina y coincidencia española. Son fixtures originales de software, no corpus humano ni gold.

## Límites

El perfil compara escritura y dirección aproximada; no identifica el idioma con certeza, no valida dialectos ni decide si una mezcla es cita, préstamo o cambio de idioma. La revisión lingüística/empírica permanece independiente.

No se incorporan dependencias, contenido ni programas de terceros; todos los cambios permanecen en `2/`.
