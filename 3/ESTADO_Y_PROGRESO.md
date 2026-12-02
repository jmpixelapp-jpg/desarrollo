# Verificación CI — primer motor de señales narrativas (2026-12-01)

- Area 3 Literary Analysis Quality: **SUCCESS**, workflow [46778793681](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46778793681), commit `6f0a120547c6f356c53a235b26f99195cb1eb36d`.
- Type-check, build y suite completa: aprobados.
- El primer intento detectó una aserción de prueba que esperaba conservar mayúsculas originales; se corrigió para que el valor de cada señal copie el fragmento literal del documento. El commit correctivo superó la suite.
- Integraciones Área 2→3 y transversal estaban todavía en ejecución al registrar esta nota; no se declaran aprobadas.



# COMPRENSIÓN-30 — candidatos estructurados de acontecimientos (2026-12-02)

- Se amplió `3/src/narrative-signal-analysis.ts` con `NarrativeEventCandidate` y `eventCandidates` en el informe.
- Cada candidato agrupa evidencia literal de predicados (acción/habla), marcadores temporales, negación, pronombres y diálogo; conserva la oración fuente, índices y estado candidato/ambiguo.
- No se asignan personajes ni se afirma que los acontecimientos sean hechos confirmados. Las referencias pronominales quedan como indicios sin resolver.
- Prueba original añadida en `3/tests/narrative-signal-analysis.test.mjs` para candidatos de habla y acción, negación, diálogo y evidencia UTF-16.
- Commits: motor `02eec92221c2d5aee8f64bef067e547031d9a0ec`; pruebas `ff969c44dededbc96d8216b4a9f162cd037247d7`.
- CI disparado para el commit de pruebas: workflow Área 3 e integraciones en cola al registrar esta nota; pendiente de resultado. Las muestras son sintéticas y no validan comprensión humana ni cobertura lingüística real.


## 2026-12-02 — enlace prudente entre entidades y acontecimientos

- Nuevo módulo `3/src/narrative-event-entity-linking.ts`: asocia menciones de entidad previamente identificadas con candidatos de acontecimiento cuando su evidencia cae dentro de la misma oración.
- Conserva identificadores, clase de entidad y evidencia literal. La relación se etiqueta únicamente `co-occurs-in-sentence`; el rol semántico queda `not-assessed`.
- Las menciones upstream ambiguas permanecen ambiguas. El módulo no descubre entidades, no resuelve correferencia y no atribuye agente, paciente ni hablante.
- Exportado desde `3/src/index.ts`. Pruebas sintéticas en `3/tests/narrative-event-entity-linking.test.mjs` cubren enlace por oración, ambigüedad, evidencia de otro documento y eventos sin mención asociada.
- Commits: módulo `cf314984202eff8f1851950c280cd0f8d942af7c`; validación y export `bf46f807857764a2b77448e7c9266bf122fb404b`, `adf830f3c6858ca6b20a81666372769116930fac`; pruebas `859b754bbc0b9a7af1d950bd8814b916a1bc32a4`, `5bb358ccbe89db4283dcf64a4e6177c27b22dbaa`.
- CI remoto pendiente tras estos cambios. Fixtures originales sintéticos: no constituyen datos humanos reales ni certifican cobertura lingüística de 30 idiomas.
