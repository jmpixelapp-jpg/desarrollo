# DATA-03 — Unidades ortográficas y candidatos léxicos propios 0.2.0

**ID:** `2-SOURCE-TEXT-UNITS-30-001`  
**Área:** 2 — Adquisición y preparación de escritos  
**Prioridad:** P0 — obtención de datos antes de interpretación  
**Código:** `src/source-text-units.ts`  
**API:** `observeNarrativeTextUnits(snapshot, options?)`  
**Integración:** `observeNarrativeSourceSurface(snapshot, options?)` incluye `textUnits`.  
**Base anterior:** [0.1.0](SOURCE_TEXT_UNITS-0.1.0.md)

## Cambio de 0.2.0

Se corrigen dos separaciones que fragmentaban unidades del texto fuente:

1. **Japonés (`ja`):** U+30FB `・` se conserva dentro de una secuencia contigua cuando tiene contenido ortográfico a ambos lados. `マリー・キュリー` queda como un solo `unresolved-script-run`, en lugar de dividirse por un falso límite. Esto no reconoce el nombre ni confirma que el tramo sea una palabra.
2. **Tailandés (`th`):** U+0E46 `ๆ` (marca de repetición) y U+0E2F `ฯ` (marca de abreviación) se adjuntan al tramo precedente. Puede ser un candidato del léxico interno provisional o un tramo no resuelto. No se interpreta el marcador.

Las reglas se activan solo para el idioma declarado `ja` o `th`; no se extrapolan a otros 28 idiomas.

## Contrato y límites

Se mantiene la API pública de 0.1.0. Cada unidad conserva el fragmento literal, offsets UTF-16, ordinal, tipo, base observacional y estado de candidato. Se conserva la salida parcial y el rango omitido por presupuesto. No se añade dependencia ni servicio.

Esta capa sigue siendo adquisición superficial. No hace lematización, POS, morfología, sintaxis, reconocimiento de nombres, resolución de identidad ni interpretación narrativa. El léxico zh/ja/th sigue siendo pequeño y provisional.

## Regresiones

- Japonés: secuencia con punto medio conservada como span único.
- Japonés: misma comprobación mediante `observeNarrativeSourceSurface`, demostrando ejecución en la ruta integrada.
- Tailandés: `ๆ` permanece junto a un candidato provisional.
- Tailandés: `ฯ` permanece junto a un tramo no resuelto.
- Se mantiene la suite previa de 30 códigos, offsets UTF-16, presupuestos y entradas inválidas.

Las regresiones nuevas son fixtures técnicas creadas para el proyecto; no son corpus humano, gold ni una evaluación lingüística revisada.

## Estado y validación CI

La cobertura nominal continúa en 30 códigos, pero esta versión solo corrige reglas de superficie específicas de ja/th. No se incrementan RUNTIME-30, G-DATA-30 ni G-EXTRACT-30. La revisión por hablantes competentes y la evaluación por variante siguen pendientes.

En el commit `d4a99aa400d8609d8577915706bbdb499ed23db3`, GitHub Actions verificó:
- typecheck y build independientes de Carpeta 2: success;
- suite de Carpeta 2: **959/959 aprobadas, 0 fallidas**;
- auditoría técnica original sintética de 30 idiomas / 97 variantes: success.

El workflow terminó globalmente en failure porque el typecheck/build de Carpeta 3 falló en archivos dentro de `3/src/`; no se modificó Carpeta 3. La integración real 2→3 no se ejecutó en ese workflow por ese bloqueo. Registro: [workflow 46798960228](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46798960228). Los resultados de QA siguen siendo sintéticos: no son corpus humano, gold ni validación lingüística empírica.

## Siguiente prioridad

Continuar con conectores y marcas de escritura que fragmenten spans de origen, priorizando reglas explícitas por idioma/variante y manteniendo las secuencias desconocidas como no resueltas.
