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


## Control de datos y workflow
La revisión de procedencia confirmó que DATA-77 contiene escritos originales asistidos por IA; no son narraciones humanas auténticas ni gold. Conforme al protocolo vigente, no se admite para entrenar ni calibrar la comprensión narrativa. Se deshabilitó el job histórico de entrenamiento DATA-77 en `.github/workflows/comprension30-neural-training.yml`; sus fixtures solo pueden usarse en pruebas técnicas, y la suite debe pasar antes de cualquier otro paso. No se ejecutó entrenamiento DATA-77 en esta sesión: el job anterior quedó omitido al fallar la suite, y la nueva revisión deshabilita el job explícitamente.


## Incidencia de política de datos detectada durante CI
Una ejecución automática previa a la desactivación del job DATA-77 completó entrenamiento/calibración/evaluación sobre los 1.940 escritos asistidos por IA de DATA-77 (run `48972271589`, head `7cb3c74c91760caef2d94d79caf6634bfb02c1fa`). La procedencia del corpus confirma que es contenido asistido por IA, no escritura humana ni gold. Su uso para entrenamiento contradice el protocolo vigente que excluye datos sintéticos; por tanto, ese run se considera **no admisible como experimento de comprensión** y sus métricas/checkpoint no deben usarse como evidencia ni reutilizarse. La etapa de limpieza privada terminó SUCCESS y eliminó el checkpoint/informe de trabajo del runner. Sin embargo, el workflow publicó un artefacto agregado `comprension30-data77-neural-training-report` (artifact ID `16615472543`, retención hasta 2026-12-26); no hay una acción de eliminación de artefactos disponible en esta sesión. Debe eliminarse manualmente desde la página del run si se requiere retirada inmediata; mientras tanto no se incorpora a resultados del proyecto.

**Contención:** el job DATA-77 se deshabilitó explícitamente en el workflow para evitar nuevas ejecuciones. La ejecución posterior del workflow confirmó el job como `skipped`. Ningún checkpoint de esa ejecución se conserva o reutiliza.


**Contención ampliada:** también se deshabilitaron los dos pasos de entrenamiento del workflow externo que mezclaban DATA-77 con material externo (`.github/workflows/comprension30-external-narrative-training.yml`). Un entrenador externo-only debe implementarse y validarse por separado antes de volver a habilitar cualquier entrenamiento.


## Endurecimiento de la API directa del motor
La segunda revisión extendió el requisito de identidad a todas las rutas públicas que reanudan estado: `advanceMemory`, `predictWithMemory`, `predictAllForDocument` y `predictForDocument`. Si se proporciona `previousState`, debe proporcionarse también `continuityId`; el motor valida que coincida con el guardado en el estado. La prueba del motor ahora cubre continuidad válida, rechazo de identidad distinta y rechazo de reanudación sin identidad. CI Área 3 en HEAD `2c7b9f491e2adac40ed50db0955f8459f6b91ea4`: typecheck/build y 3.065/3.065 pruebas PASS.


## Aislamiento de continuidad de entrenamiento por edición e idioma/variante
**Problema observado:** `buildContinuityContexts` agrupaba ejemplos exclusivamente por `continuityId`. Como ese identificador coincide con `workId`, dos cadenas de evidencia con el mismo ID pero de distinta edición/fuente o de distintas variantes podían compartir contexto recurrente durante BPTT. En narraciones multilingües esto podía introducir capítulos de otra variante dentro del contexto del ejemplo, una contaminación silenciosa del aprendizaje.

**Hipótesis:** limitar cada cadena recurrente a la combinación exacta `sourceId + release + workId + language + variant + continuityId` impide mezclar evidencia entre ediciones y variantes, sin romper continuidad entre capítulos de una misma edición y variante.

**Cambio:** `3/src/narrative-neural-sequence-engine.ts` crea una clave compuesta estable para agrupar capítulos y recuperar contexto previo. Se añadió regresión en `3/tests/narrative-neural-sequence-engine.test.mjs` con el mismo workId y continuityId en `es-ES` y `es-MX`; deben producir dos grupos separados y profundidad máxima 8, no una cadena mezclada.

**Datos:** únicamente fixtures internos sintéticos de prueba, no entrenamiento de un checkpoint de producto ni evaluación de comprensión. No se accedió a la carpeta de cuarentena ni se adquirió corpus externo.

**Resultado de CI:** en el commit `b1ea3e7d330bd99d33ea3aef6b5bed2811b2b14a`, TypeScript/build SUCCESS y suite Área 3 **3.066/3.066 PASS**, incluido el nuevo caso de aislamiento regional (test 2394); run `48973298569`. El resultado demuestra aislamiento correcto del contexto entre variantes, no mejora de comprensión narrativa ni efecto de entrenamiento. La validación de integración interáreas sigue pendiente en el HEAD más reciente.
