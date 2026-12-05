# RUNTIME-30 — reconciliación morfológica, sintáctica y compatibilidad de rasgos

**Fecha de actualización:** 2026-12-05  
**Código:** src/language-morphosyntax-relations.ts  
**API integrada:** processLanguageDocument().grammaticalRelationProfiles  
**Runtime:** schema 1.4.0, engine 0.6.22  
**Perfil cruzado:** schema 1.1.0, engine 0.2.0

## Funcionamiento implementado

La capa reconcileLanguageMorphosyntax cruza evidencia de paquetes morfológicos y sintácticos cargados mediante los verificadores aprobados del proyecto.

1. La anotación sintáctica aporta tokens, UPOS, arcos de dependencia y, cuando existen, anotaciones explícitas de constituyentes y cláusulas.
2. La morfología aporta forma superficial, lema, UPOS y rasgos FEATS de cada lectura aprobada.
3. La alineación requiere igualdad de texto, locale exacto y spans UTF-16 absolutos coincidentes.
4. El perfil documental publica las comprobaciones en grammaticalRelationProfiles; la etiqueta original de dependencia no se reescribe.
5. Si la anotación sintáctica incluye relación entre cláusulas, spans de cláusula o conector, el perfil preserva relación, construcción, roles, texto, offsets UTF-16 absolutos y procedencia del recurso.
6. Los spans se validan de nuevo contra la oración fuente. Se permiten spans anidados, pero se rechazan spans cruzados, conectores sin relación/cláusulas, y procedencia o hashes malformados.

## Comparaciones de rasgos que ya ejecuta

La compatibilidad de FEATS es diagnóstica y acotada a relaciones donde tiene sentido comparar los rasgos:

- nsubj: número; además persona cuando el dependiente es un pronombre.
- amod: número, género y caso entre modificador y núcleo.
- det: número, género y caso entre determinante y núcleo.

Cada rasgo conserva sus valores observados y uno de estos estados:

- consistent: las lecturas comparables coinciden.
- conflict: las lecturas explícitas comparables se contradicen.
- ambiguous: hay lecturas alternativas compatibles e incompatibles, sin resolver por mayoría.
- unverified: no se dispone de análisis morfológico válido de uno de los extremos.
- not-applicable: existe análisis morfológico, pero esa forma/variante no anota el rasgo; no se penaliza por una categoría no marcada.

Un conflicto o una ambigüedad reduce el perfil a parcial. Una característica no aplicable no crea por sí sola una falsa contradicción. La ausencia completa de recurso no se interpreta como concordancia.

## Integración y pruebas reproducibles

La API está conectada de extremo a extremo. El test "verified morphology-syntax integration traverses all 30 base locales" crea paquetes sintéticos por cada idioma base, carga ambos recursos a través de sus validadores y procesa el documento con ambos recursos aprobados para la prueba. Comprueba hashes, locale exacto, offsets y salida de relaciones. Esto prueba la ruta técnica para 30 idiomas; **no** acredita corrección lingüística humana.

La suite directa incluye 14 casos de reconciliación, entre ellos coincidencia y conflicto de UPOS, homografía, ambigüedad sintáctica, referencias inválidas, rasgos de número sujeto-verbo, rasgos de modificador-núcleo, abstención ante datos ausentes y spans de cláusula/conector exactos.

## Validación CI observada

- Commit funcional y de corrección: 6241c1c84690803a7eff88f0b0d6bc002c25bdf7.
- Área 1 #47461955295: SUCCESS. Suite completa: 2.142/2.142 PASS, 0 fallos; build/typecheck, benchmark, auditoría de paquetes propios y verificación de muestras originales: PASS.
- Matriz Node.js 26 dentro de #47461955295: Ubuntu, macOS y Windows 3/3 SUCCESS, incluyendo pruebas multilingües, codificación y Unicode.
- Regresiones sintéticas y guardas de política #47461955347: SUCCESS; type-check/build, 151/151 regresiones RUNTIME-30 y 16/16 verificaciones de política.
- El commit 42928eef3a64eee2602ee541c4b16a6f1e7c96a7 corrige el auto-chequeo YAML del workflow reference-only. CI del guard #47462197063: SUCCESS.
- Los pasos de adquisición, descarga, evaluación y entrenamiento de corpus externos quedaron omitidos por la política vigente. No hubo adquisición ni entrenamiento en estos workflows.

## Límites pendientes

- Los paquetes usados por tests son fixtures sintéticos propios y no corpus empírico ni gold.
- No hay aceptación lingüística independiente certificada: se mantiene 0/30 idiomas y 0/97 variantes gold hasta completar revisión por hablantes competentes y conjuntos de evaluación adjudicados.
- Esta capa no es un parser general; no generaliza a oraciones ausentes de los paquetes.
- No deduce causalidad ni significado de una relación de cláusula: conserva la etiqueta explícita del anotador. No resuelve por sí sola roles semánticos, causalidad, significado contextual, idiomatismos, pragmática, matices culturales ni comprensión narrativa profunda.
- Las reglas de rasgos son deliberadamente conservadoras: no presuponen que cada idioma marque número, género, caso o persona en las mismas formas.

## Próximas tareas técnicas

1. Preservar y exponer las relaciones explícitas entre cláusulas y conectores de los paquetes sintácticos.
2. Implementar diagnósticos de concordancia adicionales como capas separadas, con evidencia de rasgos por idioma y variante.
3. Incorporar recursos lingüísticos originales revisados por hablantes competentes; no promocionar borradores a recursos aprobados.
4. Desarrollar interpretación contextual, idiomatismos y pragmática con pruebas independientes y abstención calibrada.
5. Mantener la validación gold independiente como gate separado de compilación y cobertura técnica.
