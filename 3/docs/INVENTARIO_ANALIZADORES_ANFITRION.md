# Inventario ampliado de analizadores anfitriones relevantes para Carpeta 3

**Fecha de inspección:** 2026-11-29  
**Rama inspeccionada:** `main`  
**Paquete anfitrión:** `base de datos/Motor-Literario/typescript/`  
**Regla de propiedad:** esta inspección es de solo lectura. No se modifica ningún archivo fuera de `3/`.

## 1. Propósito y criterio de certeza

Este inventario amplía la primera auditoría. Distingue tres niveles:

1. **Existencia comprobada:** el archivo fuente y/o su prueba aparecen en el árbol de GitHub.
2. **Comportamiento inspeccionado:** se leyó el código fuente y se describe solo lo que ese código permite afirmar.
3. **Cobertura no demostrada:** que exista un módulo o una prueba no demuestra exhaustividad, calidad lingüística, precisión general ni cobertura de todos los idiomas.

No se declara que todos los módulos listados hayan sido auditados línea por línea. Los módulos con comportamiento descrito abajo se inspeccionaron directamente; los demás quedan como inventario de rutas para revisión por tandas.

## 2. Módulos revisados directamente

| Archivo anfitrión | Función observada | Implicación para Carpeta 3 |
|---|---|---|
| `src/proofreading.ts` | Reglas deterministas de repetición, espacios, puntuación e inicio en minúscula; diagnósticos con offsets y reemplazo opcional. | No duplicar esas reglas como si fueran un corrector completo. La implementación local `text-quality` ya tiene contrato y límites propios; comparar diferencias y mantener alcance explícito. |
| `src/literary-analysis.ts` | Analizador descriptivo extenso: métricas, escenas explícitas, recurrencia léxica, diálogo, señales de voz, cadencia y vínculos con personajes, eventos, relaciones e ideas. | No reconstruir un segundo analizador general de métricas/grafo. Identificar brechas concretas y definir adaptador/fixtures independientes cuando corresponda. |
| `src/narrative-consistency.ts` | Compara afirmaciones de atributos de una entidad; distingue conflicto simultáneo, evolución temporal y referencias incomparables. Ignora evidencia obsoleta y aísla por proyecto. | Carpeta 3 debe consumir afirmaciones y emitir diagnóstico editorial con evidencias; no volver a extraer atributos ni decidir canon. |
| `src/narrative-open-thread-audit.ts` | Evalúa hilos previamente agrupados y clasifica apertura, desarrollo, resolución parcial, resolución o contradicción. | No descubre automáticamente promesas o hilos. El futuro auditor de Carpeta 3 deberá separar descubrimiento, asociación, evaluación y revisión humana. |
| `src/narrative-scene-continuity-assessment.ts` | Integra observaciones, enlaces de eventos, transiciones espaciales y referencias temporales ya extraídas, alineándolas con bloques. | Consumir las señales; no volver a extraer acciones, movimientos ni fechas. La falta de vínculo no equivale a ruptura narrativa. |
| `src/narrative-scene-transition-inference.ts` | Propone transiciones tentativas por separadores, expresiones temporales/espaciales y contraste de entidades resueltas. | No confirmar escenas ni reemplazar segmentación. La evidencia léxica y el contexto de entidades deben conservar su procedencia y carácter candidato. |
| `src/narrative-structure-inference.ts` | Propone separadores ornamentales, secuencias numeradas y encabezados aislados. | Consumir candidatos estructurales; no declarar capítulos/escenas confirmados por heurística. |

## 3. Inventario de dominios existentes en el anfitrión

Los siguientes grupos se identificaron en el árbol de fuentes y pruebas. La lista indica dominios ya representados en el anfitrión; no significa que cada caso esté validado para uso editorial final.

### 3.1 Extracción narrativa y evidencias — responsabilidad primaria de Carpeta 2

- Acontecimientos y cadenas de eventos: `narrative-event-chain-discovery.ts`, `narrative-action-link-discovery.ts`, `narrative-action-state-link-discovery.ts`.
- Observaciones y sujetos elípticos: `narrative-observation-discovery.ts`, `narrative-elliptical-subject-discovery.ts`.
- Referencias temporales y trayectorias: `narrative-temporal-reference-discovery.ts`, `narrative-location-trajectory.ts`, `narrative-location-transition-discovery.ts`.
- Personajes, estados y conocimiento: `narrative-character-state-discovery.ts`, `narrative-character-state-transition-discovery.ts`, `narrative-character-knowledge-discovery.ts`, `narrative-character-knowledge-timeline.ts`.
- Relaciones: `narrative-relationship-discovery.ts`, `narrative-relationship-transition-discovery.ts`.
- Objetos: `narrative-object-identity-candidate-discovery.ts`, `narrative-object-attribute-discovery.ts`, `narrative-object-state-discovery.ts`, `narrative-object-trajectory.ts`, `narrative-object-mention-audit.ts`.
- Preguntas, respuestas e información: `narrative-question-response-discovery.ts`, `narrative-question-response-association.ts`, `narrative-information-exposure-discovery.ts`, `narrative-information-concealment-discovery.ts`, `narrative-information-asymmetry.ts`.
- Ideas y compromisos: `narrative-idea-discovery.ts`, `narrative-commitment-discovery.ts`.
- Pronombres y referencias: `narrative-pronoun-antecedent-discovery.ts`, `narrative-pronoun-reference-discovery.ts`, `narrative-pronoun-grammatical-compatibility.ts`, `narrative-pronoun-syntactic-context.ts`.

**Límite de responsabilidad:** estos descubridores pertenecen al dominio de inteligencia narrativa. Carpeta 3 no debe copiarlos ni presentarlos como lógica propia. Debe evaluar su cobertura, conflictos, incertidumbre y utilidad editorial a partir de las salidas y evidencias que reciba.

### 3.2 Evaluación, síntesis y continuidad — zona de consumo/diagnóstico de Carpeta 3

- `narrative-consistency.ts`: comparación de afirmaciones explícitas.
- `narrative-open-thread-audit.ts`: evaluación de hilos previamente asociados.
- `narrative-scene-continuity-assessment.ts`: síntesis de señales entre bloques.
- `narrative-scene-transition-inference.ts`: candidatos de transición.
- `narrative-structure-inference.ts`: candidatos de estructura.
- `literary-analysis.ts`: análisis descriptivo y perfiles sobre escenas, estilo superficial y relaciones con el grafo.

Estas capacidades anfitrionas no sustituyen el producto editorial que falta: auditorías solicitadas por el usuario, explicaciones legibles, priorización, evidencias cruzadas, distinción entre error y elección deliberada, ni informes que expliciten datos ausentes y límites de extracción.

### 3.3 Revisión textual

- `proofreading.ts`: capa determinista pequeña de corrección superficial.
- La implementación autónoma `3/src/text-quality.ts` amplía parte de ese enfoque, pero su vocabulario gramatical es experimental y limitado a español/portugués.
- `3/src/style-metrics.ts` calcula métricas descriptivas básicas; no reemplaza los perfiles más ricos de `literary-analysis.ts` ni evalúa calidad estética.

## 4. Pruebas anfitrionas localizadas

Se comprobaron por ruta pruebas dedicadas, entre otras, para:

- `tests/narrative-consistency.test.mjs`
- `tests/narrative-open-thread-audit.test.mjs`
- `tests/narrative-scene-continuity-assessment.test.mjs`
- `tests/narrative-scene-transition-inference.test.mjs`
- `tests/narrative-structure-inference.test.mjs`
- `tests/literary-analysis.test.mjs`
- `tests/narrative-pronoun-syntactic-context.test.mjs`
- `tests/narrative-question-response-discovery.test.mjs`
- `tests/narrative-event-chain-discovery.test.mjs`
- `tests/narrative-character-state-transition-discovery.test.mjs`

Las pruebas localizadas demuestran que hay suites específicas asociadas a esos módulos; no se ejecutaron durante esta inspección. Sus nombres y fixtures no constituyen certificación de cobertura completa ni precisión en 30 idiomas.

## 5. Brechas que siguen siendo responsabilidad de Carpeta 3

1. **Orquestación editorial explícita:** catálogo de operaciones invocables, dependencias por operación, límites, cancelación y resultado parcial. Nunca ejecutar todo automáticamente.
2. **Taxonomía común de hallazgos:** tipo, severidad, estado probatorio, confianza solo calibrada, recurrencia, alcance, evidencia, explicación, limitaciones y acción opcional.
3. **Auditoría de trama:** objetivos, conflictos, obstáculos, promesas, preparación, consecuencias y resoluciones; separar extracción de eventos de evaluación dramática.
4. **Cabos sueltos:** detectar candidatos y evaluar evidencia posterior sin convertir ausencia de mención en abandono probado.
5. **Continuidad editorial:** comparar estados de personajes, objetos, lugares, tiempo y conocimiento; distinguir contradicción, evolución legítima, incertidumbre y extracción incompleta.
6. **Calidad textual multilingüe:** perfiles por idioma/variante, reglas justificadas, abstención ante ambigüedad y corpus positivo/negativo/limítrofe.
7. **Estilo y voz:** diferenciar métricas, patrones observables e interpretación editorial; no confundir frecuencia con calidad.
8. **Informes navegables:** evidencia exacta UTF-16, revisión y procedencia; los hallazgos entre documentos deben conservar cada fuente.
9. **Escritura asistida y traducción:** artefactos derivados, solo bajo petición, QA separado y preservación absoluta del original; 30 idiomas/870 pares son meta, no cobertura implementada.
10. **Pruebas de integración:** fixtures serializables del contrato común 1.0.0, sin imports privados entre carpetas.

## 6. Duplicaciones que deben evitarse

- No reimplementar el grafo/canon, descubrimiento de personajes, acciones, objetos, relaciones, pronombres, cronología ni extracción de ideas: pertenecen a Carpeta 2.
- No reimplementar ingesta binaria, OCR, reconstrucción de páginas ni segmentación primaria: pertenecen a Carpeta 1.
- No copiar en Carpeta 3 el motor anfitrión completo de análisis literario como una segunda fuente de verdad.
- No tratar métricas descriptivas, señales léxicas o ausencia de evidencia como dictámenes editoriales.
- No aplicar sugerencias al manuscrito ni confirmar automáticamente el canon.

## 7. Siguiente secuencia de trabajo

1. Resolver primero la validación real del paquete autónomo de Carpeta 3: `npm install`, `npm run typecheck`, `npm run build`, `npm test` con Node 22.13+.
2. Continuar auditoría línea por línea de las pruebas y módulos anfitriones de continuidad, estructura y análisis descriptivo.
3. Definir taxonomía de hallazgos y catálogo de operaciones explícitas dentro de Carpeta 3.
4. Diseñar adaptadores de entrada para snapshots, evidencias y candidatos narrativos del contrato 1.0.0; usar fixtures propios, sin dependencia de implementación externa.
5. Construir auditorías editoriales en capas pequeñas, cada una con pruebas positivas, negativas, ambiguas, evidencia obsoleta, límites y aislamiento de proyecto.

## 8. Validación de esta tanda

- Inspección de árbol GitHub: completada para identificar archivos de fuentes y pruebas relevantes.
- Lectura directa de siete módulos fuente: completada para los módulos descritos en la sección 2.
- Lectura directa de pruebas representativas: parcial; se inspeccionaron pruebas de consistencia, hilos abiertos y análisis literario.
- Typecheck/build/tests del paquete 3: no ejecutados.
- Pruebas del anfitrión: no ejecutadas.
- Cambios en el anfitrión: ninguno.


## Interfaz de consumo de menciones desde Carpeta 2

La interfaz de Carpeta 2 inspeccionada en `2/src/entity-mentions.ts` entrega hallazgos `supported` o `ambiguous`, candidatos `entityId/entityKind` y evidencia del documento. Carpeta 3 incorpora `src/narrative-context.ts` para consumir esa información mediante DTO serializable, sin importar implementación de Carpeta 2 ni volver a descubrir nombres/alias.

Esta integración solo agrupa recurrencias de menciones respaldadas. Excluye menciones ambiguas, valida revisión y offsets, y no convierte recurrencia en redundancia editorial. La detección de repetición semántica requiere que Carpeta 2 exponga afirmaciones/eventos/ideas con identidad y procedencia verificables.
