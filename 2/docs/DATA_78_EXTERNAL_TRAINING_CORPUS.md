# DATA-78 — archivo histórico de pipelines de corpus externos

<badge color="warning">SUPLANTADO — no ejecutar</badge>

**Estado actual:** esta ficha describe una implementación histórica de importación y entrenamiento con corpus externos. La autorización del 2 de diciembre de 2026 que aparece en su historial quedó sustituida por la aclaración vigente de [PROJECT_PERMISSIONS.md](../../PROJECT_PERMISSIONS.md) y [AGENTS.md](../../AGENTS.md).

## Regla vigente

Textos, corpus, diccionarios, traducciones, transcripciones, anotaciones, modelos/pesos preentrenados, recursos derivados y perfiles de terceros se pueden consultar lícitamente como referencia para nuestro desarrollo original e independiente. No se permite, bajo la autorización general actual, descargar/copiar materiales para formar corpus del proyecto, transformarlos, entrenar/ajustar modelos, redistribuirlos ni incorporarlos a DATA-30, al runtime o al producto.

## Estado de este documento y sus comandos

La lista de fuentes, comandos de preparación, descarga y entrenamiento que aparecen en las versiones históricas de DATA-78 se conserva solo como registro de implementación y pruebas anteriores. **No ejecutar** los comandos `prepare:external-training-corpus`, `train:external-language-profiles`, `download:tatoeba-cc0-training` ni `prepare:common-voice-30` para procesar material real de terceros. El CLI del importador está desactivado por la política vigente.

Los resultados anteriores, si los hubo, son históricos y no otorgan permiso para nuevas adquisiciones. Los fixtures sintéticos de CI solo prueban el código; no se contabilizan como corpus real ni como recursos propios integrados.

## Uso permitido como referencia

Se pueden leer fuentes a las que se tenga acceso lícito para comprender fenómenos lingüísticos, comparar descripciones y especificar requisitos. Desarrollar nuestros propios textos, diccionarios, algoritmos, perfiles y modelos desde cero. Mantener referencias y notas propias sin copiar pasajes, entradas, traducciones, transcripciones, pesos o colecciones de terceros.

Para cualquier excepción de descarga/copia, transformación, entrenamiento, publicación o integración, detenerse hasta que exista autorización específica y documentada del titular y del propietario del proyecto, con revisión de derechos y condiciones.
