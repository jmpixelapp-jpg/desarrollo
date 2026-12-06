# Política histórica de datos originales — sustituida para uso de corpus externos

<badge color="warning">SUSTITUIDA PARCIALMENTE — consultar política vigente</badge>

**Ámbito histórico:** Área 3 / COMPRENSIÓN-30  
**Fecha de la política original:** 2026-12-01  
**Estado actual:** sus prohibiciones generales de adquirir, procesar, entrenar o evaluar con datos externos ya no están vigentes.

## 1. Corrección de la decisión

La regla original de este documento prohibía cualquier uso de textos o corpus de terceros. Esa prohibición general fue modificada por la autorización expresa del propietario del 2026-12-02 y reafirmada el 2026-12-06.

La política vigente es [POLITICA_USO_CORPUS_EXTERNOS_COMPRENSION_30.md](POLITICA_USO_CORPUS_EXTERNOS_COMPRENSION_30.md). COMPRENSIÓN-30 puede utilizar corpus externos como datos de desarrollo, entrenamiento, calibración, regresión y evaluación cuando la licencia, los derechos, la privacidad y los términos de la fuente cubran la operación concreta.

## 2. Qué partes siguen vigentes

Se mantienen los controles de integridad que no contradicen la autorización:
- no fabricar autores, titulares, contratos, permisos, revisores, firmas, hashes verificados ni aprobaciones;
- no etiquetar como nativo o validado un texto sin evidencia;
- no presentar traducciones o textos sintéticos como originales humanos independientes;
- no elevar automáticamente textos sintéticos o asistidos a corpus empírico;
- no copiar código, modelos, pesos ni implementaciones de terceros;
- mantener procedencia, derechos, privacidad, custodia y particiones verificables.

## 3. Originales propios y datos externos: carriles distintos

1. **Pruebas sintéticas:** creadas para probar software; se identifican como sintéticas y no cuentan como corpus auténtico ni gold humano.
2. **Obras originales del proyecto:** se identifican según autoría y revisión real; no se presentan como contribuciones humanas independientes si fueron generadas por IA.
3. **Documentos humanos encargados:** requieren autoría, derechos, privacidad y revisión según el protocolo correspondiente.
4. **Corpus externos:** se rigen por la autorización vigente y la auditoría por fuente, release y finalidad. No sustituyen automáticamente originales propios ni gold independiente.

## 4. Puertas de admisión y evaluación

Cada fuente externa debe superar la revisión de derechos, licencia, procedencia, privacidad, condiciones de acceso y finalidad prevista antes de procesarse. Los corpus y anotaciones se separan de las obras propias y de los fixtures sintéticos. Una fuente externa no se considera gold por el mero hecho de estar anotada o publicada.

Los documentos humanos originales y la evaluación gold mantienen sus propios requisitos de autoría, revisores y adjudicación cuando se utilicen para certificación independiente del proyecto.

## 5. Ruta de trabajo vigente

1. Mantener el software de intake, validación, trazabilidad y evaluación.
2. Solicitar a Área 2 los paquetes externos que se hayan aprobado para una finalidad concreta.
3. Recibir manifiesto, derechos, versión, checksum, idioma/variante y restricciones.
4. Consumir únicamente los paquetes cuya evidencia cubra el uso previsto.
5. Informar por separado datos sintéticos, originales propios, documentos humanos y corpus externos.

## 6. Estado histórico

Los recuentos de esta política (157 textos propios, 0 documentos humanos recibidos, 0 corpus externos admitidos) describían el estado a la fecha de su redacción. No son una prohibición ni una declaración del estado actual. Actualizar las cifras solo con evidencia verificable.

Las instrucciones de este documento que decían que no se debía avanzar en la descarga o uso de corpus externos quedan sustituidas. Para el detalle normativo, consultar la política vigente enlazada en la sección 1.
