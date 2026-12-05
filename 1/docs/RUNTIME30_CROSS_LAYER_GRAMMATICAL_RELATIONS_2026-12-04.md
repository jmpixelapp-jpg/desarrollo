# RUNTIME-30 — reconciliación morfológica, sintáctica y compatibilidad de rasgos

**Fecha de actualización:** 2026-12-05  
**Código:** src/language-morphosyntax-relations.ts  
**API integrada:** processLanguageDocument().grammaticalRelationProfiles  
**Runtime:** schema 1.7.0, engine 0.6.26  
**Perfil cruzado:** schema 1.5.0, engine 0.6.0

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

La suite directa cubre 16 casos de reconciliación, entre ellos coincidencia y conflicto de UPOS, homografía, ambigüedad sintáctica, referencias inválidas, rasgos de número sujeto-verbo, rasgos de modificador-núcleo, abstención ante datos ausentes, spans de cláusula/conector exactos y solapamiento parcial de tokens con límites de cláusula. La prueba E2E de runtime también comprueba el cruce de una dependencia advcl desde cláusula subordinada a principal.

## Validación CI observada

- Commits de la capa morfosintáctica y su alineación cláusula-dependencia: 18745ea3b61febbf9785c15b5d8b4e540ad196bb, 6241c1c84690803a7eff88f0b0d6bc002c25bdf7, e73ef4b58bd3d4609dff2055132a863e1e449f98, faa1e7f75f5d965d08f73519be48241b85bc8af8 y 6331ccc7cbd627bd395b29f01b8ef6dc17326b28.
- Área 1 #47464052607: SUCCESS. Suite completa: 2.146/2.146 PASS, 0 fallos; build/typecheck, benchmark, auditoría de paquetes propios y verificación de muestras originales: PASS.
- Matriz Node.js 26 dentro de #47464052607: Ubuntu, macOS y Windows 3/3 SUCCESS, incluyendo pruebas multilingües, codificación y Unicode.
- La suite confirma tests 760–762 de relación entre cláusulas, rechazo de spans incorrectos y arcos parcialmente solapados; tests 769–771 de integración morfosintáctica en 30 idiomas base y preservación/alineación de cláusulas a través de processLanguageDocument: PASS.
- Guardas de política #47462867680: SUCCESS; no se invoca adquisición externa. Los pasos de corpus, descarga, evaluación y entrenamiento se omitieron conforme a la política vigente.
- La integración transversal #47462867501 seguía en ejecución: builds independientes de las áreas 1, 2 y 3, auditoría de recursos 30/30, verificación de muestras originales, ingesta local Área 2 e interpretación de borradores sintéticos en 30 idiomas: PASS; la suite final seguía en curso.
- Los pasos de adquisición, descarga, evaluación y entrenamiento de corpus externos quedaron omitidos por la política vigente. No hubo adquisición ni entrenamiento en estos workflows.

## Límites pendientes

- Los paquetes usados por tests son fixtures sintéticos propios y no corpus empírico ni gold.
- No hay aceptación lingüística independiente certificada: se mantiene 0/30 idiomas y 0/97 variantes gold hasta completar revisión por hablantes competentes y conjuntos de evaluación adjudicados.
- Esta capa no es un parser general; no generaliza a oraciones ausentes de los paquetes.
- No deduce causalidad ni significado de una relación de cláusula: conserva la etiqueta explícita del anotador. No resuelve por sí sola roles semánticos, causalidad, significado contextual, idiomatismos, pragmática, matices culturales ni comprensión narrativa profunda.
- Las reglas de rasgos son deliberadamente conservadoras: no presuponen que cada idioma marque número, género, caso o persona en las mismas formas.

## Próximas tareas técnicas

1. Ampliar alineación de cláusulas con relaciones entre múltiples cláusulas, subordinación anidada y fragmentos discontinuos, manteniendo spans UTF-16 y abstención ante solapamientos ambiguos.
2. Implementar diagnósticos de concordancia adicionales como capas separadas, con evidencia de rasgos por idioma y variante.
3. Incorporar recursos lingüísticos originales revisados por hablantes competentes; no promocionar borradores a recursos aprobados.
4. Desarrollar interpretación contextual, idiomatismos y pragmática con pruebas independientes y abstención calibrada.
5. Mantener la validación gold independiente como gate separado de compilación y cobertura técnica.

## Conectores alineados con tokens sintácticos — cambio pendiente de CI

**Implementación publicada en la rama principal; la CI correspondiente a este cambio aún no se ha aceptado.**

La evidencia de conector ahora incorpora:
- connectorTokenIds: IDs de los tokens de la anotación sintáctica que quedan cubiertos por el span.
- connectorTokenAlignmentStatus: not-present, exact-token, multi-token-span, partial-token-overlap u outside-token-spans.
- La ubicación respecto de las cláusulas se conserva en connectorClauseIndexes y connectorAlignmentStatus.
- Un conector que corta un token hace parcial el candidato y emite una advertencia. Una frase multi-token se acepta cuando el conector coincide exactamente con los límites de sus tokens extremos y cubre íntegramente los tokens internos.
- No se normaliza, acorta ni reescribe el conector; se mantienen texto y offsets UTF-16 originales.

La última línea base completamente verificada antes de este cambio fue Área 1 #47464052607: 2.146/2.146 PASS y matriz Node.js 26 Ubuntu/macOS/Windows 3/3. Ese resultado no valida los nuevos estados de alineación de tokens; su CI está pendiente.


## Alineación de conectores coordinantes entre cláusulas

La alineación geométrica ahora distingue cinco resultados: `not-present`, `within-clause`, `between-clauses`, `partial-clause-overlap` y `outside-annotated-clauses`.

Cuando el span de un conector no pertenece a ningún span de cláusula y queda completamente dentro del espacio entre dos cláusulas anotadas, el runtime registra los índices de la cláusula precedente más cercana y de la siguiente más cercana. No inventa una relación sintáctica: conserva la etiqueta `relation`, el conector y los spans de origen ya anotados. Los conectores incluidos en una cláusula siguen asignándose al span contenedor más interno; los solapamientos parciales permanecen como tales y las posiciones sin dos cláusulas vecinas siguen fuera de spans.

- Ejemplo cubierto: «Mara sings and Elias dances», con «and» entre los spans [0,10) y [15,27); se esperan los índices [0,1].
- Perfil morfosintáctico actualizado a schema 1.5.0 / engine 0.6.0; runtime documental a engine 0.6.26.
- Nueva regresión sintética propia en `tests/language-morphosyntax-relations.test.mjs`.
- **Commit de implementación:** `e94d2fb02a547814a8ad73f3cdd8fe459cc009e0`; **ajuste de expectativas de versión:** `77fc30e1183a033f83a48ee925ea2c8b3d010032`.
- **Área 1 #47465467247:** SUCCESS; build, suite **2.149/2.149 PASS**, benchmark, auditoría de paquetes propios y verificación de muestras originales PASS.
- **Matriz Node.js 26:** Ubuntu/macOS/Windows **3/3 SUCCESS**.
- **Regresiones sintéticas #47465467225:** **151/151 PASS**; controles de política/licencia **16/16 PASS**. **Reference-only #47465467218:** suite Área 1 **2.149/2.149 PASS**, política **16/16 PASS** y adquisición externa no invocada.
- **Integración global #47465467257:** SUCCESS; builds independientes 1/2/3, auditoría de recursos 30 idiomas/97 variantes, ingesta local y pruebas sintéticas de borradores: PASS. Suites: Área 1 **2.149/2.149**, Área 2 **1.292/1.292**, Área 3 **2.718/2.718** y pruebas de integración cruzada **31/31**, cero fallos.
- La nueva regresión `coordinating connector in the gap is aligned to both adjacent clause spans` pasó como test **764**.
- No se adquirió ni entrenó con corpus externo; los pasos externos se mantuvieron omitidos por `OWNER-COPYRIGHT-REFERENCE-ONLY-2026-12-03`.
- **Límite:** los resultados son validación técnica automatizada con recursos propios/sintéticos; no son evaluación gold ni certificación por hablantes competentes para 30 idiomas/97 variantes.

## Actualización 2026-12-05: FEATS íntegros en cada extremo

El motor morfosintáctico 1.6.0 / 0.7.0 añade `morphologyAnalyses` al dependiente y a la cabeza. Conserva todas las lecturas UPOS y todos los rasgos FEATS del resultado morfológico revisado, incluidos rasgos nominales y verbales/específicos de la variante. No amplía las reglas de concordancia; los cruces siguen limitados a las comparaciones conservadoras documentadas. La reconciliación documental verifica que este mapa completo coincida con la salida morfológica fuente y marca la relación en conflicto ante cualquier pérdida o alteración.
