# Adaptador de hallazgos de claridad referencial pronominal

**Módulo:** `src/narrative-pronoun-finding-adapter.ts`  
**Versión:** 0.1.0  
**Entrada:** salida de `adaptNarrativePronounAntecedents` de Carpeta 3, que conserva candidatos de Carpeta 2.  
**Salida:** `EngineFinding<EditorialFindingValue>[]` del contrato editorial común.

## Política de conversión

- `ambiguous`: genera un hallazgo candidato de ambigüedad con la evidencia del pronombre y todas las menciones candidatas.
- `unresolved`: genera un hallazgo candidato de referencia no resuelta con la evidencia del pronombre.
- `single-candidate`: no genera un hallazgo de defecto; se contabiliza como omitido del informe de problemas.
- Todas las salidas se mantienen en `candidate/unreviewed`. Ninguna confirma correferencia ni se promueve automáticamente a `supported`.

## Validación

- Identidad del snapshot, proyecto, documento y revisión.
- Extractos y offsets UTF-16 exactos para pronombre y candidatos.
- Distancia entre mención y pronombre, con antecedente estrictamente anterior.
- Consistencia entre `candidateStatus`, cantidad de candidatos y contadores upstream.
- Identificador de hallazgo único y procedencia/versionado del extractor de Carpeta 2.

## Límites editoriales

- La ambigüedad puede ser deliberada y no siempre requiere corrección.
- La falta de candidato puede deberse al alcance del extractor o a contexto fuera del documento/fragmento.
- No se infiere un referente por cercanía, género gramatical ni ausencia de otras entidades.
- El adaptador no vuelve a detectar pronombres, no modifica el manuscrito y no ejecuta análisis adicionales.

## Pruebas

Diez pruebas cubren conversión de ambigüedad/no resuelto, exclusión de candidato único, evidencia, distancia, revisión, procedencia, contadores, determinismo e inmutabilidad.
