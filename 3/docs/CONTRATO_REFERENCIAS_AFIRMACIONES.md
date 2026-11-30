# Contrato de referencias a afirmaciones narrativas

**Versión:** 0.1.0  
**Estado:** consumidor de referencias tipadas implementado en Carpeta 3; fuente productora de afirmaciones todavía no disponible en la interfaz pública actual de Carpeta 2.

## Objetivo

Permitir que Carpeta 3 agrupe pasajes que Carpeta 2 ya vinculó a una misma identidad narrativa estable. La unidad puede representar un hecho, acontecimiento, idea, pregunta, promesa u objetivo.

El módulo `analyzeNarrativeAssertionRecurrence` no extrae afirmaciones del texto, no calcula similitud semántica y no asigna identidades. Consume un DTO explícito, serializable y con evidencia documental.

## Contrato de entrada

Cada `NarrativeAssertionReferenceInput` contiene:
- `assertionId`: identidad estable proporcionada por la fuente narrativa.
- `assertionKind`: `fact | event | idea | question | promise | goal | other`.
- `status`: `supported | ambiguous`.
- `relation`: `initial | repetition | recap | development | contradiction | resolution | unknown`.
- `relatedAssertionId`: referencia opcional a otra identidad narrativa.
- `evidence`: proyecto, documento, revisión, offsets UTF-16 y extracto literal.

La fuente debe emitir `unknown` si no dispone de evidencia suficiente para clasificar la relación. Carpeta 3 no infiere el tipo de relación.

## Salida

Se devuelven solo identidades con al menos dos referencias respaldadas (umbral configurable). Cada grupo conserva las ocurrencias ordenadas por posición y un recuento independiente por relación. Las referencias ambiguas se excluyen y se contabilizan aparte.

## Validaciones y seguridad

- Snapshot y requestId obligatorios.
- Límite de 10.000 referencias por llamada.
- Umbral entre 2 y 10.000.
- Identificadores no vacíos, de hasta 256 unidades.
- Tipos y relaciones enumerados; no se aceptan etiquetas arbitrarias.
- Si existe `relatedAssertionId`, su identificador se valida incluso cuando la referencia está marcada como ambigua; la ambigüedad excluye el enlace del análisis, pero no oculta errores estructurales.
- Proyecto, documento y revisión deben coincidir exactamente con el snapshot.
- Offsets UTF-16 y extracto literal deben coincidir.
- No se admiten rangos repetidos para la misma assertionId ni cambios de tipo dentro de una identidad.
- La salida y sus colecciones quedan congeladas.

## Interpretación editorial

Las etiquetas se conservan separadas. Una repetición puede ser deliberada; una recapitulación puede orientar al lector; un desarrollo añade información; una contradicción puede ser evolución temporal o inconsistencia; una resolución puede cerrar una promesa. Este módulo no decide si alguna de ellas es un defecto.

La evaluación de coherencia, cronología, causalidad, promesas y cierre debe consumir relaciones y contexto narrativo de origen, y emitir diagnósticos propios con evidencias completas. La recurrencia por sí sola no equivale a redundancia.

## Integración pendiente con Carpeta 2

La interfaz pública inspeccionada en `2/src/index.ts` exporta menciones nominales, descripciones candidatas y otros candidatos gramaticales, pero no una API de afirmaciones/eventos/ideas con identidad estable. Por tanto, este DTO establece el límite de integración futuro; no se declara conectividad de extremo a extremo ni se añade una capability al adaptador. El productor upstream deberá demostrar cómo crea, revisa, versiona y relaciona cada `assertionId`.
