# DATA-78 — archivo histórico de pipelines de corpus externos

<badge color="warning">SUPLANTADO — no ejecutar</badge>

**Estado actual:** esta ficha describe una implementación histórica de importación y entrenamiento con corpus externos. La prohibición general `reference-only` que se incorporó después quedó supersedida el 2026-12-06 por la autorización transversal de [PROJECT_PERMISSIONS.md](../../PROJECT_PERMISSIONS.md) y la política operativa de [DATA-159](DATA_159_EXTERNAL_LINGUISTIC_MATERIALS_DEVELOPMENT_AUTHORIZATION.md).

## Regla vigente

La autorización transversal permite utilizar datos lingüísticos externos para desarrollar componentes propios, siempre que los derechos y términos de cada fuente/release cubran la operación. Esta ficha no habilita automáticamente los antiguos comandos DATA-78: sus entrypoints permanecen desactivados como control técnico hasta que se revisen y adapten sus manifiestos, licencias, privacidad, procedencia y particiones. No ejecutar esos comandos heredados sin esa validación.

## Estado de este documento y sus comandos

La lista de fuentes, comandos de preparación, descarga y entrenamiento que aparecen en las versiones históricas de DATA-78 se conserva solo como registro de implementación y pruebas anteriores. **No ejecutar** los comandos `prepare:external-training-corpus`, `train:external-language-profiles`, `download:tatoeba-cc0-training` ni `prepare:common-voice-30` para procesar material real de terceros. El CLI del importador está desactivado por la política vigente.

Los resultados anteriores, si los hubo, son históricos y no otorgan permiso para nuevas adquisiciones. Los fixtures sintéticos de CI solo prueban el código; no se contabilizan como corpus real ni como recursos propios integrados.

## Uso permitido y alcance de los datos externos

Los datos externos admitidos pueden utilizarse para análisis, procesamiento, desarrollo, entrenamiento/ajuste, calibración, pruebas y evaluación de componentes propios, dentro de los derechos concretos de cada fuente. Mantener los datos separados de los originales humanos propios y del código/implementación funcional del proyecto.

Para cada fuente/release, documentar la licencia o permiso aplicable a la operación prevista. Si los derechos no cubren la descarga, transformación, entrenamiento, publicación o integración concreta, bloquear esa operación y buscar una fuente alternativa.
