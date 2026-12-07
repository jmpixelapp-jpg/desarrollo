# DATA-242 — puente privado de literatura ya aprobada por RUNTIME-30

**Fecha:** 7 de diciembre de 2026  
**Área:** 2 — DATA-30  
**Rama:** \`area2/data242-runtime30-approved-corpus-bridge-20261207\`  
**Estado:** importador, pruebas y workflow dedicados incorporados; la adquisición integral está en CI.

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

## 8. Próximos pasos

- [ ] Completar CI y corregir cualquier discrepancia real de source/hash/frontmatter.
- [ ] Registrar bytes, documentos, puntos de código, párrafos, idiomas base y tags exactos de la adquisición real.
- [ ] Comparar la distribución MCM por idioma con el registro completo de 141 fuentes sin duplicar ni mezclar el inventario externo con los originales propios.
- [ ] Mantener el entrenamiento canónico de RUNTIME-30 como vía única de actualización de pesos; acreditar su run por separado.
- [ ] Incorporar otras fuentes CC0/PD verificadas para los tres idiomas ausentes y las variantes aún sin evidencia exacta.
