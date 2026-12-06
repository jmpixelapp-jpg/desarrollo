# DATA-78 — archivo histórico de pipelines de corpus externos

<badge color="warning">SUPLANTADO — no ejecutar</badge>

**Estado actual:** esta ficha conserva una implementación histórica y no es un entrypoint operativo habilitado. La prohibición reference-only de sus secciones históricas quedó sustituida por DATA-159 y [PROJECT_PERMISSIONS.md](../../PROJECT_PERMISSIONS.md): DATA-30 puede adquirir/utilizar corpus externos para desarrollo, pruebas, evaluación y entrenamiento si cada fuente/release/operación supera revisión de derechos, licencia, términos, privacidad y procedencia. Los comandos de esta ficha siguen bloqueados hasta migrar guards y manifiestos; el bloqueo técnico no es una prohibición del propietario.

## Regla vigente

Las fuentes externas pueden adquirirse y utilizarse en DATA-30 cuando los derechos, licencias, términos, privacidad y procedencia cubran la operación concreta. La autorización no es automática ni global: verificar obra, edición, traducción, transcripción, compilación, release, jurisdicción, atribución, campos y uso previsto. Esta ficha no habilita por sí sola sus pipelines históricos ni la integración en RUNTIME-30 o el producto.

## Estado de este documento y sus comandos

La lista de fuentes, comandos de preparación, descarga y entrenamiento que aparecen en las versiones históricas de DATA-78 se conserva solo como registro de implementación y pruebas anteriores. **No ejecutar todavía** los comandos `prepare:external-training-corpus`, `train:external-language-profiles`, `download:tatoeba-cc0-training` ni `prepare:common-voice-30`: sus guards y manifiestos deben migrarse primero a DATA-159. Su desactivación es un bloqueo técnico de esta implementación histórica, no una prohibición general de adquisición DATA-30.

Los resultados anteriores, si los hubo, son históricos y no otorgan permiso para nuevas adquisiciones. Los fixtures sintéticos de CI solo prueban el código; no se contabilizan como corpus real ni como recursos propios integrados.

## Uso permitido como referencia

Desarrollar código, importadores, preparación, evaluación y entrenamiento propios. Los corpus externos autorizados pueden procesarse dentro del ámbito concedido y con trazabilidad; no se copian componentes de software, pesos/modelos ni materiales fuera de los permisos concedidos.

Para cualquier excepción de descarga/copia, transformación, entrenamiento, publicación o integración, detenerse hasta que exista autorización específica y documentada del titular y del propietario del proyecto, con revisión de derechos y condiciones.
