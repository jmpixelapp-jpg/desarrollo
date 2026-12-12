# COMPRENSIÓN-30 — aislamiento de memoria por proyecto

Fecha: 2026-12-12

## Problema
El adaptador de inferencia documental continuaba el estado recurrente entre capítulos, pero no exigía que la identidad de continuidad fuese explícita ni la delimitaba al proyecto. Reutilizar un identificador de obra entre proyectos podía intentar reutilizar estado ajeno.

## Hipótesis
Construir una clave de continuidad mediante la tupla JSON `[projectId, continuityId]` hace inequívoca la identidad y evita colisiones por separadores. Exigir `continuityId` al reanudar un estado impide continuaciones implícitas.

## Cambio implementado
- `3/src/narrative-neural-sequence-evidence-adapter.ts`: añade `scopeNarrativeContinuityToProject`, valida los identificadores, expone `continuityId` en el adaptador y pasa la clave delimitada al motor.
- `3/tests/narrative-neural-sequence-document-inference.test.mjs`: cubre colisiones, entradas vacías, continuidad de la misma obra y rechazo al reanudar el estado desde otro proyecto.
- Se preserva la API para inferencia de un único documento: si no hay estado previo ni continuidad explícita, se usa un identificador local del documento.

## Datos y condiciones
No se leen ni adquieren corpus. No se crean narraciones de entrenamiento/evaluación. Los fixtures sintéticos existentes se usan únicamente en pruebas de software. No se entrena, calibra ni modifica ningún peso/checkpoint. Semillas y particiones de datos no aplican.

## Verificación
Los cambios están guardados en una rama nueva creada desde el `main` vigente para evitar importar la rama experimental divergida. Las pruebas aún requieren ejecución de CI sobre el commit de esta rama.

## Limitaciones y decisión
La corrección protege la identidad y el aislamiento del estado recurrente; no aumenta capacidad aprendida ni demuestra retención semántica de personajes, hechos o relaciones. Conservar provisionalmente hasta que CI pase. No integrar a producción ni declarar mejora neuronal por esta corrección de contrato.
