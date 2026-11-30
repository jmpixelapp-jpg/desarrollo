# Detección experimental de sujetos implícitos en subordinadas (0.11.3)

## Objetivo

Extender el extractor de sujetos gramaticales implícitos para localizar formas finitas enumeradas de primera persona inmediatamente después de marcadores subordinantes en español y portugués.

La detección incluye subordinadas antepuestas a la principal, como `Cuando llegué a casa, Ana ya dormía`, y subordinadas pospuestas, como `Ana dijo que volví tarde`.

## Marcadores contemplados

- Español: `antes de que`, `después de que`, `hasta que`, `para que`, `cuando`, `aunque`, `porque`, `mientras`, `donde`, `como`, `si`, `que`.
- Portugués: `depois que`, `antes que`, `até que`, `para que`, `quando`, `embora`, `porque`, `enquanto`, `onde`, `como`, `se`, `que`.

El marcador debe ir seguido inmediatamente por una forma verbal presente en el inventario finito de primera persona del idioma. No se generan formas por reglas de sufijos.

## Evidencia y salida

Los hallazgos subordinados exponen:

- `subjectPosition: "unexpressed-after-subordinator"`.
- Perfil `es-first-person-subordination-v1` o `pt-first-person-subordination-v1`.
- `clauseMarkerSurface` y `clauseMarkerEvidence` con el texto literal del marcador.
- `predicateEvidence` con el verbo literal.
- Evidencia de marcador y predicado en `finding.evidence`.
- Offsets UTF-16 absolutos preservados mediante `createTextEvidence`.
- Estado `candidate`; `referentEntityIds: []` y `referentResolution: "unresolved"`.

El marcador subordinante puede aparecer al inicio de una oración, ya que una subordinada antepuesta también es una estructura válida. A diferencia del detector coordinado, no se exige contenido previo antes del marcador.

## Abstención y límites

- Si hay un pronombre explícito entre el marcador y el verbo (`cuando yo llegué`, `quando eu cheguei`), no se genera este candidato.
- Si hay un adverbio u otro material entre el marcador y el verbo, no se genera este candidato.
- El detector no construye un árbol sintáctico, no determina el alcance de la subordinada ni resuelve correferencia.
- Los marcadores como `que`, `si`, `como` y `quando` pueden tener funciones distintas según el contexto. La salida sigue siendo una hipótesis revisable, no un análisis sintáctico confirmado.
- No se identifica narrador, focalización, personaje ni composición del grupo de primera persona plural.
- El inventario morfológico es experimental y limitado a formas enumeradas.

## Pruebas añadidas

Ocho pruebas nuevas cubren:
1. Subordinada española antepuesta al inicio de oración.
2. Subordinada completiva española introducida por `que`.
3. Subordinada portuguesa antepuesta.
4. Abstención cuando aparece un pronombre explícito.
5. Abstención cuando hay un adverbio entre marcador y verbo.
6. Conservación de offsets UTF-16 tras un carácter suplementario.
7. Reconocimiento de marcador subordinante español de varias palabras (`hasta que`).
8. Reconocimiento de marcador subordinante portugués de varias palabras (`depois que`).

La prueba del adaptador también verifica la capacidad `implicit-subject-candidates.subordinate-first-person`.

## Verificación

Los cambios de código, adaptador, paquete, pruebas y documentación se han escrito en la rama de trabajo. No se ha ejecutado `npm test`, `npm run typecheck` ni `npm run build` en un entorno Node durante esta entrega; no se declara la suite aprobada.

## Versiones

- Paquete y adaptador: `0.11.3`.
- Extractor de sujetos implícitos: `0.1.5`.

## Archivos

- `src/implicit-subject-candidates.ts`: detección subordinada y evidencia del marcador.
- `src/adapter.ts`: capacidad anunciada y versión.
- `package.json`: versión del paquete.
- `tests/implicit-subject-candidates.test.mjs`: pruebas positivas y negativas.
