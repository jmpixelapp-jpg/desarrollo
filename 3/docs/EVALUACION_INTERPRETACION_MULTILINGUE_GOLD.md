# Evaluación de interpretación multilingüe contra gold adjudicado

**Implementación:** `src/multilingual-interpretation-evaluation.ts`  
**Pruebas:** `tests/multilingual-interpretation-evaluation.test.mjs`  
**Versión:** 0.3.3  
**Estado:** infraestructura de evaluación implementada; corpus y métricas lingüísticas reales aún no disponibles.

## Propósito

Medir por separado cada idioma y fenómeno si las salidas de interpretación del motor coinciden con anotaciones gold revisadas. Está diseñada para pronombres/correferencia, morfología, sintaxis, roles semánticos, entidades, diálogo, temporalidad u otros fenómenos, pero no presupone que esos analizadores estén implementados.

## Condiciones de entrada

- Solo documentos de partición `test`, no usados para desarrollo ni ajuste.
- Documento original confirmado, con SHA-256 original y canónico verificados.
- Derechos y privacidad aprobados.
- Cada gold debe tener idioma, fenómeno, etiqueta, offsets UTF-16 absolutos, dos revisores distintos y adjudicación.
- Cada predicción debe referirse al mismo documento, idioma, fenómeno y rango UTF-16.
- Cada unidad documento/fenómeno debe declarar `analyzed` o `abstained`; toda abstención necesita motivo.
- No se permiten documentos duplicados en test ni predicciones para unidades abstendidas.

## Métricas

El emparejamiento es exacto por documento, idioma, fenómeno, etiqueta y span UTF-16:
- TP: predicción `supported` o `candidate` con coincidencia gold exacta.
- FP: predicción positiva sin coincidencia exacta.
- FN: anotación gold sin predicción positiva exacta.
- Precision, recall y F1 se calculan por idioma/fenómeno; se devuelven null cuando no hay denominador.
- `candidate` se cuenta como positivo pero se informa separado de `supported`.
- `ambiguous` e `insufficient-evidence` se informan separadamente y no cuentan como predicciones positivas.
- Coverage mide unidades analizadas respecto de unidades declaradas; las abstenciones no se ocultan dentro de precisión/recall.

No hay alineación aproximada de spans ni tolerancia implícita: cualquier normalización o desplazamiento de offsets requiere un contrato y prueba independiente.

## Estados

- `complete`: hay gold y cobertura 100 % para todos los grupos informados.
- `partial`: hay gold, pero algún grupo tiene cobertura parcial o carece de gold.
- `not-evaluated`: no existen grupos o no hay anotaciones gold.

Ningún estado se extrapola a otros idiomas, variantes, géneros, fuentes o fenómenos. Un idioma con 1 fenómeno medido no se declara comprendido globalmente.

## Límites

El evaluador no lee documentos ni autentica hashes, licencias, privacidad, procedencia o revisores. Depende de la verificación previa de Área 1 y de los revisores gold. No entrena ni modifica analizadores. No se ha cargado ningún corpus real en esta entrega; las pruebas usan fixtures sintéticos y solo demuestran el cálculo y el rechazo de entradas inválidas.

## Criterio de uso real

Primero se debe completar el puente de evidencia de `docs/PUENTE_EVIDENCIA_CORPUS_AREA1_A_AREA3.md`, recibir documentos originales autorizados en test y gold adjudicado por fenómeno. Publicar siempre métricas por idioma, variante, fenómeno y género; no agregar los 30 idiomas en un único promedio que oculte ausencia de cobertura.


## Cobertura explícita de los 30 idiomas — evaluación 0.2.0

Cada informe incluye `languageCoverage` con exactamente 30 entradas, aunque solo se hayan recibido unidades para uno o ninguno. Por idioma informa documentos test recibidos, documentos evaluados, fenómenos presentes, cantidad gold, unidades analizadas/abstenidas, cobertura y estado:

- `not-evaluated`: no existe gold adjudicado para los grupos presentes; no se computan métricas de calidad.
- `partial`: existe gold, pero falta cobertura completa o algún grupo no tiene gold.
- `measured`: los grupos presentes tienen gold y cobertura completa. No significa que el idioma esté globalmente validado ni que cubra todos sus fenómenos, variantes o géneros.

El resumen evita que un idioma ausente desaparezca del informe. El estado global sigue limitado a los grupos realmente incluidos. La salida no crea gold ni añade corpus.


## Cobertura explícita de los 30 idiomas — evaluación 0.2.0

Cada informe incluye `languageCoverage` con exactamente 30 entradas, aunque solo se hayan recibido unidades para uno o ninguno. Por idioma informa documentos test recibidos, documentos evaluados, fenómenos presentes, cantidad gold, unidades analizadas/abstenidas, cobertura y estado:

- `not-evaluated`: no existe gold adjudicado para los grupos presentes; no se computan métricas de calidad.
- `partial`: existe gold, pero falta cobertura completa o algún grupo no tiene gold.
- `measured`: los grupos presentes tienen gold y cobertura completa. No significa que el idioma esté globalmente validado ni que cubra todos sus fenómenos, variantes o géneros.

El resumen evita que un idioma ausente desaparezca del informe. El estado global sigue limitado a los grupos realmente incluidos. La salida no crea gold ni añade corpus.


## Declaración de alcance gold por unidad — v0.3.0 (2026-12-01)

Cada unidad documento/fenómeno debe declarar `goldReviewStatus` (`adjudicated` o `pending`), dos referencias distintas de revisores y `goldAdjudicated` coherente. Así se diferencia un negativo exhaustivamente revisado (cero anotaciones positivas, pero gold adjudicado) de un grupo sin revisión. El reporte informa `goldReviewedUnitCount` y `goldPendingUnitCount` por fenómeno e idioma. Las métricas de precisión/recall siguen siendo null cuando sus denominadores son cero; una unidad gold negativa no inventa positivos. El estado `measured` solo indica alcance gold adjudicado y ejecución completa de las unidades incluidas, no cobertura total del idioma.
undefined

## Consistencia entre adjudicación y alcance de unidad — v0.3.1

Una anotación gold adjudicada no puede pertenecer a una unidad cuyo estado de revisión siga siendo `pending`. El evaluador rechaza esa contradicción en lugar de contarla como gold positivo y alterar precisión/recall mientras el resumen declara que el alcance sigue pendiente. Para incluir anotaciones gold en las métricas, la unidad completa debe declarar `goldReviewStatus: "adjudicated"` y `goldAdjudicated: true`.


## Claves compuestas y unicidad de anotaciones fuente — v0.3.2

Las claves internas de unidades y predicciones se serializan como tuplas JSON, no mediante concatenación con separadores que puedan aparecer en identificadores o etiquetas. Así se evita que valores con caracteres separadores colisionen y se mezclen métricas de documentos/fenómenos distintos. En la adjudicación gold, los IDs de anotaciones fuente duplicados se rechazan explícitamente; no se permite que un mapa sobrescriba silenciosamente una de las filas y cambie qué juicio independiente se utiliza.


## Referencias de revisores estrictas — v0.3.3

Las listas de revisores en unidades y anotaciones gold deben contener únicamente referencias no vacías y sin duplicados, con al menos dos revisores distintos. El evaluador ya no descarta entradas inválidas con un filtro y acepta el resto: una lista contaminada o repetida invalida la unidad/anotación completa.
