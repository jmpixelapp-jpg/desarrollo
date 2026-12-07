# DATA-242 — puente privado de literatura ya aprobada por RUNTIME-30

**Fecha:** 7 de diciembre de 2026  
**Área:** 2 — DATA-30  
**Rama:** \`area2/data242-runtime30-approved-corpus-bridge-20261207\`  
**Estado:** adquisición completa 102/102 validada en CI; preparación privada y trazable completada para el subconjunto MCM aprobado por Área 1.

## 1. Decisión y alcance

DATA-242 reutiliza exclusivamente las obras MCM que ya aparecen individualmente en la allowlist de entrenamiento neuronal de Área 1:

- Registro propietario: \`1/data/external-corpus/authorized-literature-sources-v1.json\`
- Registry ID: \`RUNTIME-30-LITERATURE-TRAINING-2026-12-05\`
- Policy ID: \`OWNER-CC0-PD-TRAINING-2026-12-05\`
- Repositorio fuente: \`tideswellgroup/multilingual-classics-markdown\`
- Commit fijado: \`9b46e42725b2a7409d057eed93498682a3801099\`
- Git tree SHA: \`6247b3fae4607aeadf2a13d43e0cd4e90c230ba4\`
- Obras MCM de la allowlist: **102**
- Volumen comprobado desde Git tree: **20.709.490 bytes**.

No se usa todo el repositorio de 144 libros. Se seleccionan exactamente las 102 entradas que Área 1 aprobó por obra, licencia y procedencia. Si cambia el recuento de MCM aprobado, el importador se detiene para exigir una revisión explícita.

## 2. Derechos preservados

La licencia fijada \`LICENSE-CONTENT.md\` distingue dos capas:

1. Las obras subyacentes se declaran de dominio público en Estados Unidos.
2. La selección, organización, frontmatter y representación Markdown aportada por el repositorio se dedica a CC0 1.0.

La allowlist de Área 1 contiene estas obras como fuentes aprobadas para entrenamiento privado de RUNTIME-30. DATA-242 no amplía esa allowlist, no convierte PD-Estados-Unidos en PD mundial y conserva la jurisdicción declarada (Estados Unidos cuando no hay un campo más específico). Las ediciones y capas editoriales modernas protegidas no se incorporan por inferencia.

Los recursos siguen siendo corpus externo: no se contabilizan como escritos originales propios DATA-30, autoría humana del proyecto ni gold.

## 3. Implementación

\`scripts/prepare-runtime30-approved-mcm-corpus.mjs\`:

- Comprueba la estructura y política vigente de la allowlist neuronal de Área 1.
- Valida los 30 idiomas base del alcance DATA-30 y los 97 tags del catálogo.
- Selecciona únicamente registros MCM con el commit aprobado, CC0 1.0 de la contribución Markdown y declaración de dominio público de la obra incluida en la allowlist.
- Comprueba commit/tree SHA y evidencia README/licencias en el repositorio de origen.
- Descarga solo los 102 paths aprobados, mediante HTTPS al host raw oficial.
- Verifica tamaño y Git blob SHA-1 por archivo, además de UTF-8, frontmatter y coincidencia de título/autor/idioma/licencia.
- Excluye frontmatter, normaliza Unicode NFC y elimina de forma conservadora formato/enlaces Markdown, preservando texto, puntuación y separación de párrafos.
- Calcula SHA-256 de archivo y texto preparado.
- Conserva \`languageBase\`, locale original y tag objetivo exacto como campos distintos. Un locale no presente en los 97 tags queda sin asignación regional; nunca se copia su tag base a una variante.
- Escribe JSONL solo en staging privado \`.private-training-corpus/runtime30-approved-mcm/\`; se niega a sobrescribir una salida existente.

Comando:

\`\`\`bash
npm --prefix 2 run prepare:runtime30-approved-mcm
\`\`\`

La CI utiliza staging temporal del runner, no artefactos públicos, y borra los textos y reportes al finalizar.

## 4. Cobertura que ofrece este subconjunto (catálogo, no aceptación lingüística)

El catálogo MCM aprobado en Área 1 tiene 102 obras distribuidas en **27 idiomas base**. Los tres idiomas que no aparecen en esta fuente son:

- Indonesio \`id\`
- Rumano \`ro\`
- Danés \`da\`

Los otros recursos de la allowlist RUNTIME-30 son los que deben cubrir esos idiomas; DATA-242 no los inventa ni los completa con traducciones.

Los otros recursos de la allowlist RUNTIME-30 ya incluyen candidatos específicos para estos tres idiomas (no adquiridos por esta ejecución DATA-242):
- `id`: `common-voice-sentence-collector-id` (CC0-1.0) y `commons-id-si-djamin-dan-si-djohan-1918` (dominio público en Indonesia; escaneo).
- `ro`: `common-voice-sentence-collector-ro` (CC0-1.0) y `project-gutenberg-ro-nuvele-64597` (`Nuvele`, dominio público EE. UU.).
- `da`: `common-voice-sentence-collector-da` (CC0-1.0) y `project-gutenberg-da-hans-raaskov-41956` (`Hans Råskov`, dominio público EE. UU.).

Estos son candidatos aprobados en el registro RUNTIME-30, no recibos de adquisición de esta tanda. La siguiente tarea es verificar/ejecutar su flujo canónico de Área 1 y contrastar sus recibos, sin hacer que el subconjunto MCM parezca cubrirlos.

El subconjunto tiene 40 locales de origen; **95 de los 102 documentos** se asignan a **35 tags exactos** del catálogo 30/97. Los otros siete conservan su locale de origen, pero no cuentan como variantes objetivo. Esta cifra es cobertura de procedencia/catalogación, no entrenamiento separado de 35 variantes ni aceptación lingüística.

## 5. Relación con el motor neuronal

El motor propio y el entrenador canónico pertenecen a Área 1. El workflow de Área 1 \`area-1-runtime30-licensed-literature-training.yml\` es responsable de adquirir su allowlist, entrenar los motores estadístico, neuronal y especialista, validar consumo por runtime y limpiar temporales. DATA-242 prepara un lote privado de datos con la misma lista aprobada; **no ejecuta entrenamiento neuronal** y no modifica pesos/checkpoints ni la política de Área 1.

La ejecución del motor debe documentarse aparte con commit, fuentes, métricas, idiomas entrenados, variantes entrenadas, validación y estado de retención privada. No convertir el éxito de esta adquisición en una afirmación de entrenamiento o comprensión.

## 6. Pruebas incorporadas

\`tests/runtime30-approved-mcm-corpus.test.mjs\` cubre Git blob SHA-1, frontmatter Unicode, selección exclusiva de la allowlist, rechazo de licencias fuera de alcance, descarga privada, locale exacto/no inferido, rechazo de contenido cuyo hash no coincide y protección contra sobrescritura.

Workflow: \`.github/workflows/area2-data242-runtime30-approved-mcm.yml\`.

## 7. Límites

- El registro de obras MCM cubre 27/30 idiomas base; falta complementar \`id\`, \`ro\` y \`da\` con otros recursos aprobados.
- El subconjunto MCM no cubre 97 variantes; solo se contabilizan tags exactos.
- Dominio público de la obra se registra como Estados Unidos, no como afirmación mundial.
- Los textos fuente permanecen fuera de Git y se limpian del runner después del job.
- No hay gold humano ni evaluación semántica independiente derivada de estos libros.
- El importador no afirma por sí solo entrenamiento ni mejora del modelo neuronal.

## 8. Resultado de la adquisición real (7 de diciembre de 2026)

**Workflow:** https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47921941870  
**Commit ejecutado:** `e17496fa4aa1ea38e2697307fe32af0f43dcf843`  
**Resultado:** éxito; 8/8 pruebas adversariales, adquisición completa, recibo agregado y limpieza temporal terminaron correctamente.

- Documentos adquiridos y preparados: **102/102**.
- Bytes fuente verificados: **20.709.490**.
- Puntos de código extraídos: **16.781.355**.
- Párrafos preparados: **75.407**.
- Idiomas base representados en este subconjunto: **27/30**.
- Tags exactos del catálogo 30/97 representados: **35**.
- Idiomas ausentes en esta fuente concreta: `da`, `id` y `ro`.
- Los siete documentos de locales no objetivo conservan su locale de origen y no se adjudican a una variante del proyecto.
- Staging privado: **eliminado** al finalizar el job; no hay retención persistente procedente de esta ejecución.
- Entrenamiento neuronal realizado por DATA-242: **no**. La adquisición no actualiza pesos ni checkpoint.
- Validación gold independiente: **no**.

El recibo se obtuvo sin publicar texto, JSONL, hashes individuales ni artefactos privados. El workflow verificó el manifiesto de 102 paths, los tres documentos de licencia, los Git blob SHA-1 y tamaños por archivo, UTF-8 y frontmatter contra la allowlist exacta de Área 1.

## 9. Evidencia de entrenamiento neuronal real en el workflow canónico de Área 1

**Ejecución:** [RUNTIME-30 #47754018866](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47754018866)  
**Commit entrenado:** `3c19f3cd89b81a1d8811cbf53f0cc58a9ee9b6b0`  
**Resultado:** éxito. La allowlist que existía en ese commit contiene **141 recursos de 30 idiomas**, incluidos los mismos **102 registros MCM** fijados por DATA-242.

Indicadores registrados por el workflow:

- `neuralModelTrained=true`; idiomas base entrenados: **30/30**.
- Recursos adquiridos/procesados por el modo neuronal: **141**.
- Puntos de código de entrenamiento muestreados: **1.432.486**.
- Ejemplos de entrenamiento neuronal: **1.430.846**, una época.
- Holdout interno: **3.057.068** ejemplos; NLL reportada: **3,40818**.
- Vocabulario neuronal: **6.295** (límite 8.192).
- Checkpoint temporal: **2.213.216 bytes**, SHA-256 `74456e342b5c20565117cb1f55efda200fe5442257bc87efe2e95be496bc74f9`.
- `rawTextPersisted=false`; el checkpoint se produjo en `/tmp` y el job limpió el directorio al terminar.

La allowlist de ese mismo commit se contrastó por separado: contenía 102 entradas MCM con el commit exacto usado por DATA-242. Por tanto, el entrenamiento acreditado del motor se realizó bajo una allowlist que incluía este subconjunto, junto con los otros recursos autorizados. **No** se atribuye el entrenamiento a la CI de DATA-242: esa CI solo prepara y audita datos.

Límites del entrenamiento:
- `variantTrainingStatus=not-trained-separately`: las 97 variantes no se entrenaron independientemente.
- `independentGoldValidation=false`: el holdout interno no es gold ni evaluación humana independiente.
- El motor neuronal es un predictor contextual local de caracteres; esta ejecución no demuestra comprensión semántica profunda ni razonamiento general.
- La retención persistente de pesos/checkpoints y la restauración incremental no quedaron acreditadas.

## 10. Próximos pasos

- [x] Completar CI y corregir discrepancias de source/hash/frontmatter.
- [x] Registrar bytes, documentos, puntos de código, párrafos, idiomas base y tags exactos de la adquisición real.
- [ ] Comparar la distribución MCM por idioma con el registro completo de 141 fuentes sin duplicar ni mezclar el inventario externo con los originales propios.
- [ ] Mantener el entrenamiento canónico de RUNTIME-30 como vía única de actualización de pesos; acreditar su run por separado.
- [ ] Ejecutar/verificar los seis recursos complementarios ya allowlisted para `id`, `ro`, `da` mediante el flujo canónico de Área 1 y reconciliar recibos por fuente/tag.
- [ ] Completar fuentes CC0/PD verificadas para las variantes aún sin evidencia exacta.

## Verificación de integración cruzada 1–2–3 y bloqueo ajeno al Área 2 (2026-12-07)

**Workflow:** [#47924074081](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47924074081)  
**Commit probado:** `e2776d7b8caa0a1c04e0c4e04229002381f83a75`  
**Resultado global:** `failure`, con el resto de la integración completada correctamente.

- Builds/type-check independientes de Áreas 1, 2 y 3: **success**.
- Auditoría de paquetes lingüísticos y muestras originales de 30 idiomas: **success**.
- Ingesta de recursos originales de Área 1 hacia Área 2: **success**.
- Interpretación de borradores originales: **success**.
- Suite de Área 1: **2.442/2.445**; **3 fallos**, todos en `1/tests/runtime30-language-specialist-engine.test.mjs`.
- Suite de Área 2: **1.328/1.328**, 0 fallos.
- Auditoría QA 30 idiomas/97 tags: **success**.
- Suite de Área 3: **success**.
- Integración real cruzada 1→2→3: **success**.

### Causa precisa de los tres fallos de Área 1

Las pruebas de la suite A1 filtran las evidencias por `sourceKind === "authorized-statistical-profile"`:
- `consumes private corpus pretraining as provisional distributional evidence only` (línea 246; espera 9 evidencias, obtiene 0).
- `regional variants use an exact base-language profile, never a sibling regional profile` (línea 264; no encuentra la evidencia esperada).
- `resolves Norwegian Bokmål and Nynorsk aliases to the catalogued Norwegian base profile` (línea 279; no encuentra las dos evidencias esperadas).

La implementación vigente de `1/src/runtime30-language-specialist-engine.ts` emite esas observaciones con `sourceKind: "runtime-observation"` (en `#buildDistributionalEvidence`). Por tanto, los filtros de pruebas siguen usando un identificador distinto del que emite el motor. Los tres fallos se agrupan en ese desajuste de contrato; no provienen de los importadores de Área 2 ni de la preparación de corpus DATA-242.

**Tratamiento:** Área 2 no modifica los archivos de Área 1 ni cambia el código de motor/pruebas de otro colaborador. Debe reconciliarse el identificador contractual entre el emisor de A1 y las pruebas especialistas de A1; después ejecutar de nuevo la suite de Área 1 y la integración cruzada. Hasta entonces no se declara verde la validación 1–2–3.

