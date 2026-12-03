# Auditoría de coocurrencia entre negación y modalidad — 0.1.0

Fecha: 2026-12-02. Ámbito: exclusivamente `3/`, COMPRENSIÓN-30.

## API
`auditMultilingualPropositionOperators({ snapshot, scopes })` recibe segmentos proposicionales anotados explícitamente y enlaza los candidatos léxicos de negación y modalidad. Para cada segmento que contiene ambas clases, genera parejas auditables.

## Qué registra
- Identificadores de proposición y de ambos candidatos.
- Evidencia textual exacta de negación y modalidad.
- Orden lineal: negación antes, modalidad antes o mismo inicio.
- Conserva alternativas modales de categorías distintas cuando comparten exactamente el mismo tramo superficial (por ejemplo, portugués `pode` como posibilidad y permiso); no selecciona una categoría por orden de enumeración.
- Estado fijo `co-occurrence-only-not-semantic-scope`.
- `semanticScope: unresolved`.

## Qué no concluye
No interpreta la diferencia semántica entre “no puede” y “puede no”, ni decide alcance sintáctico, polaridad, verdad, intención, atribución o causalidad. El orden de caracteres no es una relación de alcance.

## Pruebas
Las pruebas incluyen evidencia exacta, separación por proposición, límites de alcance, varios candidatos, exclusión de marcadores discursivos y alternativas de categoría sobre el mismo tramo. Los fixtures son sintéticos (`synthetic_test`); la ejecución remota de CI queda registrada por separado.

## Procedencia
No incorpora corpus ni textos de terceros. Los segmentos se aportan explícitamente en la entrada.

## Ambigüedad construccional en el detector de negación

El detector conserva como candidatos léxicos, sin elevarlos a negación proposicional confirmada, al menos estos patrones que requieren análisis de construcción y contexto:

- Español: `No solo estudia, también trabaja.` — `no` forma parte de una construcción correlativa y no debe convertirse automáticamente en una lectura de negación simple.
- Árabe: `ما هذا؟` — `ما` puede tener funciones interrogativas u otras; la coincidencia superficial no fija polaridad ni alcance.
- Francés: `Je crains qu'il ne vienne.` — `ne` puede ser expletivo.
- Francés: `Il ne fait que parler.` — `ne...que` expresa una construcción restrictiva y no se reduce sin más a negación proposicional ordinaria.

Estas pruebas verifican la conservación del estado `lexical-candidate` y de la advertencia de contexto no resuelto. No constituyen un analizador de construcciones ni una validación de corpus real.

- Francés: `n'importe` / `n’importe` — la secuencia elidida no es el clítico negativo `ne`; el detector excluye formas indefinidas reconocibles (`n'importe quoi`, `n’importe lequel`, `n'importe où`) para reducir falsos positivos, pero conserva `n'` en usos verbales como `Il n'importe pas`.

La exclusión de `n'importe` depende de una lista acotada de continuaciones indefinidas; no equivale a un análisis morfológico general del francés ni resuelve otros homógrafos.


## Integridad del contexto oracional

Los detectores de negación y modalidad conservan en `contextEvidence` la oración delimitada por la puntuación anterior y posterior al candidato, no solo el fragmento desde el propio candidato. Esto permite distinguir una forma integrada en una cláusula (por ejemplo, `y no obstante`) de una forma al inicio de oración. La señal discursiva sigue siendo heurística y no decide función semántica. Las pruebas de regresión comprueban que los offsets de contexto reconstruyen exactamente el texto original.

## Marcadores concesivos que contienen una forma negativa

El detector marca como posible uso discursivo, sin cambiar el estado `lexical-candidate`, los conectores iniciales españoles `No obstante` y portugueses `Não obstante`. Esta señal es una heurística acotada de inicio de segmento; no identifica automáticamente todos los conectores, no determina relaciones discursivas y no prueba que cada `no/não` sea no negativo en cualquier posición.


### Límites de la segmentación superficial

La delimitación actual reconoce terminadores ASCII (`., !, ?`), signos árabes (`؟`), terminadores CJK/de ancho completo (`。！？`), punto y coma árabe (`؛`) y saltos de línea. Las pruebas de regresión incluyen candidatos rodeados por terminadores CJK y de ancho completo, además de varios candidatos en oraciones consecutivas. Esta regla es una segmentación determinista por caracteres, no un segmentador lingüístico: abreviaturas, decimales, comillas anidadas, puntos suspensivos y convenciones tipográficas específicas pueden requerir revisión o un segmentador dedicado. Los offsets siguen refiriéndose al texto original en unidades UTF-16.


### Coherencia de terminadores Unicode en candidatos de operadores

Los detectores de candidatos de negación y modalidad comparten ahora el conjunto de terminadores de contexto del segmentador ortográfico para los signos de punto árabe (`۔`), danda/devanagari (`।` y `॥`) y puntos suspensivos (`…`), además de los terminadores ya cubiertos. Esto solo alinea el recorte del fragmento contextual; no transforma una unidad ortográfica en proposición ni determina alcance semántico. Las pruebas comprueban que los offsets recuperan exactamente la unidad entre ambos signos.


### Correcciones del inventario superficial de conectores (COMPRENSIÓN-30)

Se sustituyó en el inventario chino la plantilla literal `在…之后` por formas observables independientes (`之后`, `以后`), porque el escáner busca cadenas literales y no expande puntos suspensivos como comodines. En japonés se retiró una forma árabe accidental del grupo concesivo y se incorporaron formas japonesas (`けれど`, `にもかかわらず`). Las pruebas verifican coincidencias exactas y la categoría de candidato. Estas correcciones mejoran dos entradas concretas; no validan el inventario completo ni asignan relaciones semánticas.


### Revisión de categorías y límites morfológicos del inventario

Se reclasificó el conector inglés `so that` como candidato de propósito, en lugar de asignarlo por defecto a causalidad. En determinados contextos puede expresar resultado; la etiqueta sigue siendo una hipótesis léxica y no una decisión semántica. También se retiraron del escáner superficial los sufijos coreanos y turcos escritos con guion (`-면`, `-지만`, `-se`, `-sa`, entre otros): al estar normalmente ligados a la palabra, el patrón de límites léxicos no los detecta correctamente como formas independientes. Su análisis requiere segmentación morfológica y permanece fuera del alcance de este escáner. Se añadieron pruebas para fijar estos límites.


### Pruebas no vacuas para límites morfológicos

Se reforzaron las pruebas coreanas y turcas: ya no basta con comprobar que ningún lexema comienza por guion (condición que siempre sería cierta para las formas actualmente almacenadas). Ahora se verifica que ejemplos con sufijos ligados no produzcan candidatos independientes. Se añadió además una aserción de unicidad para una aparición causal inglesa sin ambigüedad de categoría. Esto comprueba el comportamiento del escáner actual, no la cobertura de morfología aglutinante.


### Conservación de homógrafos ingleses y ambigüedad entre categorías

Se retiró una heurística local que asignaba la forma inglesa `that` a relativa o complementante según una lista pequeña de verbos cercanos. Esa ventana no basta para analizar estructura sintáctica y podía ocultar una lectura válida. Ahora se conservan ambas categorías candidatas en cada aparición, con estado léxico no resuelto. Se añadieron regresiones para `that`, español `que`, portugués `se` y francés `donc`, cuyas funciones pueden solaparse según construcción y contexto. El escáner no escoge una lectura ni afirma relación entre cláusulas.


### Formas con funciones discursivas dependientes del contexto

Se ampliaron las etiquetas paralelas de cuatro formas con usos temporales y contrastivos/concesivos posibles: inglés `since` y `while`, francés `alors que`, y portugués `enquanto`. Se añadió también `mientras` como candidato concesivo en español. Las entradas duplicadas entre categorías son intencionales: el mismo tramo puede tener funciones distintas según construcción, prosodia y contexto. Las pruebas verifican que el inventario conserva ambas hipótesis en vez de resolverlas mediante una etiqueta fija. La detección sigue siendo superficial y puede producir candidatos que luego deban descartarse.


### Límite de expansión de candidatos

Además del límite de 2.000.000 unidades UTF-16 de entrada, el escáner corta el procesamiento al alcanzar 100.000 candidatos. Esta protección evita que textos repetitivos con conectores de una sola palabra generen informes desproporcionados en memoria. El límite es explícito y produce un error, no un informe parcial que pudiera confundirse con un análisis completo. La prueba usa una entrada repetitiva para verificar el corte.


### Partículas japonesas y conectores de condición temporal

Se incorporaron categorías candidatas paralelas para japonés `から` (temporal/causal) y `と` (coordinación/condición), sin intentar decidir su función por el carácter aislado. También se añadió una regresión de `siempre que` en español y `desde que` en portugués para fijar sus usos condicionales registrados. Estas pruebas verifican la conservación de etiquetas, no el análisis de partículas ni la relación entre cláusulas.

## Conservación de pistas individuales

El informe también expone `cueLinks`, la lista completa de pistas léxicas enlazadas a alcances explícitos, incluso cuando no existe una combinación negación-modalidad. Así, una proposición con modalidad pero sin negación no pierde la evidencia modal. Las categorías ambiguas permanecen separadas (por ejemplo, `pode` como posibilidad y permiso). La integración de marcos predicativos resume estas pistas mediante `operatorCueStatus`, sin interpretarlas; las parejas siguen siendo coocurrencias y `semanticScope` permanece `unresolved`.

## Protección ante expansión combinatoria

La auditoría limita a 100.000 las combinaciones de coocurrencia negación-modalidad por informe. Si el producto cartesiano supera el límite, lanza `RangeError` y no devuelve un resultado parcial que pueda confundirse con un análisis completo. El límite protege el recurso de ejecución; no constituye un límite lingüístico ni reduce las ambigüedades registradas.
