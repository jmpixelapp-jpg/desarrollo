# Relaciones entre sujeto implícito principal y subordinado (0.11.4)

## Alcance de esta entrega

Esta versión añade dos capas de información al extractor experimental de sujetos implícitos:

1. Segmentación conservadora del tramo subordinado y, para subordinadas antepuestas con coma, del tramo de la oración principal.
2. Comparación de los rasgos morfológicos de primera persona entre un predicado principal reconocido y otro subordinado reconocido.

No se determina que dos predicados pertenezcan al mismo personaje. La igualdad de persona y número es únicamente compatibilidad gramatical; una diferencia de número tampoco demuestra por sí sola que los referentes sean distintos.

## Segmentación de cláusulas

Cada candidato subordinado puede incluir:

- `subordinateClauseFunction`: clase orientativa basada en el marcador (`temporal`, `causal`, `concessive`, `conditional`, `purpose`, `locative` o `ambiguous`).
- `subordinateClausePosition`: `sentence-initial` o `sentence-medial`.
- `subordinateClauseEvidence`: tramo desde el marcador hasta la primera coma posterior al verbo reconocido, o hasta el final del segmento si no hay coma.
- `subordinateClauseBoundaryEvidence`: coma usada como límite, cuando existe.
- `subordinateBoundaryMethod`: `first-comma-heuristic` cuando se encontró esa coma o `sentence-end-fallback` cuando el segmento termina en el límite de oración sin coma.
- `principalClauseSegmentEvidence`: tramo posterior a la coma solo cuando la subordinada aparece al inicio del segmento.

La clasificación es léxica, no un árbol sintáctico. Marcadores como `que`, `como`, `si` y `se` pueden desempeñar varias funciones; se conservan como `ambiguous` cuando no hay una clasificación segura. En particular, `si` y `se` también pueden introducir interrogativas indirectas y no se etiquetan automáticamente como condicionales. En portugués, `quando` se clasifica como temporal.

## Comparación morfológica entre predicados

El resultado añade `clauseRelations`. Cada elemento es un `EngineFinding` de tipo `implicit-subject-clause-relation` y puede describir:

- Predicado de la principal y predicado subordinado, ambos con evidencia literal.
- Número gramatical de cada predicado.
- `grammaticalFeatureRelation: "compatible-first-person-number"` cuando ambos son primera persona del mismo número.
- `grammaticalFeatureRelation: "number-differs"` cuando sus números gramaticales difieren.
- `referentResolution: "unresolved"` y estado `candidate`.

Ejemplos:

- `Volví porque llegué.`: comparación compatible de primera persona singular.
- `Volví cuando llegamos.`: comparación con diferencia singular/plural.
- `Cuando llegué, volví a casa.`: detecta la forma de la principal inmediatamente después de la coma y la compara con la forma subordinada.

La relación no se etiqueta como sujeto compartido, correferencia o cambio confirmado de personaje. Esa decisión exige información sintáctica y discursiva adicional. La comparación se emite solo cuando se encuentra un candidato principal anterior a la subordinada o, en una subordinada inicial, cuando el primer token léxico de la principal tras la coma pertenece al inventario de primera persona.

## Límites y abstenciones

- La frontera se estima mediante la primera coma posterior al predicado subordinado; comas internas, incisos o puntuación editorial pueden alterar esa segmentación. El método se expone en cada candidato para que el consumidor pueda diferenciar la heurística del límite de oración.
- Para una subordinada en posición medial, no se fabrica una evidencia de principal completa: el extractor solo compara un candidato principal previo que ya haya detectado.
- Para una subordinada inicial, solo se compara un predicado principal si la primera palabra léxica después de la coma pertenece al inventario finito de primera persona.
- Si la principal comienza por un nombre, pronombre, adverbio u otra forma no incluida, no se crea una relación.
- Las formas no incluidas en los inventarios no se analizan.
- No se resuelve control sintáctico, voz narrativa, discurso referido, cita, focalización ni identidad de participantes.
- La primera persona plural puede incluir al hablante; una diferencia singular/plural no permite concluir que haya personajes distintos.

## Rendimiento y determinismo

Los patrones de coordinación y subordinación se compilan una sola vez por documento, no por oración. Los marcadores acentuados se preparan en variantes Unicode NFC y NFD; la evidencia conserva la secuencia original y sus offsets UTF-16. Los candidatos de cada oración se aíslan por rango de inserción y las anclas principales se recorren en orden, evitando filtrar repetidamente todos los hallazgos previos. Las pruebas verifican salida determinista, ausencia de mutaciones y encadenamiento de varias relaciones en una misma oración.

## Ampliación morfológica

Se agregan `quedé` (primera persona singular) y `quedamos` (primera persona plural) al inventario español. La adición también proporciona un caso de regresión importante: el marcador `que` va seguido por `quedé`, que comienza con las mismas letras. Los offsets del marcador deben seguir apuntando al primer `que`, no al prefijo del verbo.

## Pruebas

Se añaden diecinueve pruebas que cubren:
1. Clasificación temporal y segmento delimitado por coma.
2. Compatibilidad de primera persona singular entre principal y subordinada.
3. Diferencia de número sin declarar cambio de personaje.
4. Comparación cuando la subordinada aparece al inicio.
5. Abstención cuando la principal comienza con un sujeto nominal.
6. Clasificación léxica causal.
7. Offsets UTF-16 de los tramos y límites.
8. Resultado vacío de relaciones para idioma no soportado.
9. Clasificación temporal portuguesa con `quando`.
10. Marcador completivo ambiguo `que`.
11. Abstención cuando el predicado principal no se detecta de forma segura.
12. Abstención cuando el sujeto subordinado aparece explícito mediante pronombre.
13. Separación correcta de offsets cuando el verbo comienza con el mismo texto que el marcador (`que quedé`).
14. Reconocimiento de las formas españolas `quedé` y `quedamos`.
15. Determinismo de las relaciones y ausencia de mutaciones en la instantánea.
16. Abstención semántica ante los usos ambiguos de `si` y `se`.
17. Orden de varias relaciones principal-subordinada en una oración coordinada.
18. Aislamiento de candidatos entre límites de oración.
19. Reconocimiento de marcadores NFD y conservación de offsets originales.

La prueba del adaptador comprueba la capacidad `implicit-subject-candidates.principal-subordinate-feature-relations`.

## Verificación

Los archivos están escritos en la rama de trabajo. No se ha podido ejecutar `npm test`, `npm run typecheck` ni `npm run build` desde este entorno. Tampoco hay resultados de CI asociados a los commits revisados; no se declara la compilación ni las pruebas como aprobadas.

## Versiones

- Paquete y adaptador: `0.11.4`.
- Extractor de sujetos implícitos: `0.1.6`.

## Archivos

- `src/implicit-subject-candidates.ts`: segmentación subordinada y relaciones morfológicas prudentes.
- `src/adapter.ts`: capacidad anunciada y versión.
- `package.json`: versión del paquete.
- `tests/implicit-subject-candidates.test.mjs`: pruebas de segmentación, relaciones y abstención.
