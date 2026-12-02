# OWN-BASE-SIMILE-METAPHOR-60

**Fecha:** 2026-12-02  
**Archivo:** `data/own-language-packs/drafts/own-original-simile-metaphor-60-v0.1.0.jsonl`  
**Cobertura:** 30 idiomas base; un símil y una metáfora por idioma.

## Contenido creado

- **30 símiles** (`simile`): la oración compara explícitamente el silencio que cubre un archivo con nieve reciente, mediante un marcador comparativo propio de cada idioma.
- **30 metáforas** (`metaphor`): la oración presenta figurativamente el archivo como un puerto para cartas que han perdido su destino.

Cada fila anota la oración completa, el segmento figurativo, el tema (`tenorSpan`) y la imagen de comparación (`vehicleSpan`). Los símiles incluyen además `comparisonMarkerSpan`; las metáforas no exigen un marcador comparativo explícito.

## Criterio interpretativo y cautela

Las muestras son ejercicios originales de lenguaje figurado, no reglas universales sobre cómo se expresa la comparación en cada lengua. Los marcadores elegidos reflejan una construcción concreta de cada borrador; dialecto, registro, naturalidad, frecuencia y convenciones literarias requieren revisión por hablantes competentes.

Los ejemplos se redactaron directamente en cada lengua objetivo. No se tradujeron desde una oración pivote ni se copiaron, importaron o adaptaron textos o corpus de terceros. La anotación figurativa es candidata y no afirma una lectura literal ni una interpretación literaria única.

## Anotación e integridad

Cada registro contiene código/tag base, escritura, dirección, autoría/procedencia, estados de revisión, oración y offsets UTF-16. Prevalidación:
- 60 filas JSONL, 30/30 idiomas y dos figuras por idioma.
- 30 símiles y 30 metáforas.
- 60 IDs y 60 oraciones únicas.
- 270 spans UTF-16 exactos: cinco por símil y cuatro por metáfora.
- Cero errores de offset y marcadores comparativos dentro del segmento figurativo.

## Verificación automatizada

- Verificador: `scripts/verify-own-simile-metaphor-60.mjs`.
- Pruebas: `tests/own-simile-metaphor-60.test.mjs`.
- Comando: `npm run verify:simile-metaphor`.

Las pruebas validan cobertura, tipos de figura, metadatos de idioma, unicidad, spans y marcadores comparativos. La verificación estructural no certifica naturalidad, idiomaticidad ni interpretación semántica humana.

## Estado y límites

Borradores originales asistidos por IA (`candidate`). Revisión por hablantes competentes, derechos y privacidad pendientes. No son corpus empírico humano, gold, material aprobado ni paquetes integrados. No modificar manifiestos activos ni aumentar DATA-30/RUNTIME-30/COMPRENSIÓN-30 por la creación de este lote.


## CI — ejecución #46824464418

Workflow [#46824464418](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46824464418), commit `fba7d3cb9ecf70489febb9caebbae91c4df469cd`: Carpeta 1 type-check/build y suite unitaria **PASS**; Carpeta 2 type-check/build y suite **PASS**; auditoría de QA lingüística 30 idiomas/97 variantes **PASS**. El workflow global terminó `failure` por type-check/build de Carpeta 3. La suite de Carpeta 3 y la integración cruzada quedaron omitidas. No se modificaron otras áreas. La CI estructural no reemplaza revisión lingüística, derechos ni privacidad.
