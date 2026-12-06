# Solicitud técnica de paquete de adquisición real — Área 1 → Área 3

> **REGISTRO HISTÓRICO — NO ES UNA AUTORIZACIÓN NI UNA ORDEN OPERATIVA:** esta solicitud se redactó bajo una interpretación anterior de permisos `reference-only` que ya no rige para COMPRENSIÓN-30. La autorización vigente del propietario y sus condiciones están en [POLITICA_USO_CORPUS_EXTERNOS_COMPRENSION_30.md](POLITICA_USO_CORPUS_EXTERNOS_COMPRENSION_30.md). Esta ficha conserva la petición técnica original a Área 1; no acredita que se haya recibido un paquete ni modifica la responsabilidad de adquisición de Área 2. Las reglas de `AGENTS.md` pertenecen al ámbito que ese archivo declara y no sustituyen la política específica de Área 3.


**Solicitante:** Área 3 (consumidor y evaluador de readiness)  
**Fecha:** 2026-11-30  
**Estado:** solicitud/propuesta de coordinación; no modifica contratos compartidos ni presupone que Área 1 ya pueda emitir el paquete.  
**Prioridad:** bloqueante para convertir las fuentes candidatas en adquisición verificable.

## 1. Motivo

Área 3 ha documentado fuentes candidatas para los 30 idiomas, pero no ha recibido archivos originales, manifiestos reales, snapshots, digests ni reportes de extracción. El evaluador readiness 0.5.0 solo puede valorar evidencia serializada y no descarga ni abre originales.

La siguiente fase material depende de que Área 1 confirme el mecanismo de entrega y produzca el paquete canónico. Esta solicitud respeta la propiedad de Área 1: Área 3 no implementa lectores, decodificadores, segmentadores ni cálculo de hashes del original.

## 2. Respuesta mínima solicitada a Área 1

1. Ruta o mecanismo autorizado para entregar los originales y snapshots; indicar si el almacenamiento es privado y cómo accede el revisor autorizado.
2. Versión exacta del esquema/manifiesto y comando/script propio de Área 1 para emitir el paquete.
3. Inventario por idioma de corpus auténticos ya disponibles fuera del repositorio público; distinguir no disponible de no inspeccionado.
4. Lista de formatos que el lector puede procesar realmente, con codificación y límites.
5. Un ejemplo de paquete real anonimizado/redactado que conserve estructura y campos, o un esquema JSON completo sin datos personales.
6. Campos/attestations que resuelven los bloqueos del puente:
   - original vs traducción/adaptación;
   - sourceOwnerId separado de proveedor;
   - disponibilidad y custodia del original;
   - adjudicación gold explícita y dos revisores independientes;
   - estado de extracción, conteos esperados/leídos/omitidos/ilegibles;
   - referencia estable de snapshot, revisión y digest.
7. Declaración de variantes objetivo por cada uno de los 30 idiomas (targetVariantTags) desde el manifiesto de productor, sin inferirlas desde lo observado.
8. Resultado de verificación SHA-256 del original y del texto canónico exacto, longitud de bytes y UTF-16, offsets reversibles y cobertura de bloques/segmentos.

## 3. Paquete mínimo por documento

- Identidad estable del documento fuente y revisión.
- URL/referencia de origen, autor/organismo, titular, proveedor, fecha de publicación y captura.
- Original recuperable bajo autorización; bytes, formato, tamaño y SHA-256.
- Texto canónico exacto, codificación, longitud UTF-8, longitud UTF-16 y SHA-256.
- Idioma base, variante BCP 47, script ISO 15924, dirección y estado de mezcla; revisión gold doble y adjudicación.
- Declaración original/traducido/adaptado/unknown.
- Género, partición por documento (development/validation/test) y fuente independiente.
- Derechos: base, licencia exacta, atribución, titular y referencia de revisión aprobada.
- Privacidad: clasificación, PII, disposición y referencia de revisión.
- Extracción: formato, versión del lector, cobertura esperada/observada, pérdidas, omisiones, duplicados e ilegibles.
- Snapshot serializado, versión de esquema y referencia estable.

## 4. Reglas de recepción del Área 3

- No aceptar synthetic, unknown, translated ni mixed-language como corpus monolingüe original para el idioma objetivo.
- No contar extractos de una misma obra como documentos independientes.
- No permitir el mismo documento/digest en más de una partición.
- No aceptar sourceDigestStatus/canonicalDigestStatus sin verificación del productor y posibilidad de auditoría autorizada.
- No aceptar candidate-ready sin mapa targetVariantTagsByLanguage explícito para los 30 idiomas.
- candidate-ready solo permite pasar a revisión independiente; no es certificación final.
- No rebajar los umbrales para compensar escasez de fuentes.
- Mantener cualquier idioma como PENDIENTE/PARCIAL/BLOQUEADO hasta cumplir su evidencia.

## 5. Plan de piloto propuesto

Cuando Área 1 confirme el mecanismo, empezar con es, zh y ar por diversidad de escritura/dirección, pero el piloto no reemplaza la obligación 30/30. Para cada uno se requiere el mínimo de documentos, fuentes, géneros, particiones y revisiones descrito en el plan de adquisición. Si falta cualquiera, registrar el bloqueo y no emitir readiness positivo.

## 6. Criterio de cierre de la dependencia

La dependencia se considera resuelta cuando Área 1 entrega:
- mecanismo documentado y reproducible;
- inventario por idioma de recursos existentes;
- paquete real autorizado y accesible para revisión;
- manifiestos/snapshots y reportes de integridad/extracción;
- mapa maestro de variantes;
- attestations de originalidad, derechos, privacidad y gold.

**Estado actual:** solicitud pendiente; no se recibió respuesta/paquete en esta tanda. No se descargó ni incorporó ningún dato. Corpus reales acreditados 0/30.
