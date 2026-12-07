# DATA-243 — auditoría de cobertura exacta de locales 30/97 en la allowlist neuronal

**Fecha:** 7 de diciembre de 2026  
**Área:** 2 — DATA-30  
**Rama:** \`area2/data242-runtime30-approved-corpus-bridge-20261207\`  
**Estado:** auditor, pruebas y ejecución CI aprobados.

## 1. Qué mide

\`scripts/audit-runtime30-allowlist-exact-locales.mjs\` compara:

- \`1/data/external-corpus/authorized-literature-sources-v1.json\`: la allowlist de las fuentes ya aprobadas para RUNTIME-30.
- \`2/data/source-corpus-intake/target-registry.json\`: el catálogo objetivo de 30 idiomas y 97 tags.

Para cada registro cuenta un locale solo cuando el campo \`locale\` coincide exactamente con uno de los 97 tags y el catálogo asigna ese tag al mismo \`languageBase\`. Un locale ausente o fuera del catálogo no se convierte en una variante por inferencia.

El auditor es de metadatos: no descarga textos, no crea etiquetas, no entrena modelos y no modifica DATA-30 propio ni el runtime del producto.

## 2. Resultado de ejecución real

**Workflow:** [#47923749509](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47923749509) — \`success\`  
**Commit:** \`ee3a486e800a55bf855056f158a79c95f8c818b5\`

| Indicador | Resultado |
|---|---:|
| Fuentes en la allowlist de Área 1 | **141** |
| Idiomas base con fuentes permitidas | **30/30** |
| Registros con locale exacto que coincide con el catálogo | **126** |
| Tags objetivo con al menos una fuente de locale exacto | **47/97** |
| Tags sin una fuente exacta en la allowlist actual | **50/97** |

La misma ejecución combinó esta auditoría con DATA-242 y volvió a verificar **102/102** libros MCM: 20.709.490 bytes, 16.781.355 puntos de código y 75.407 párrafos. Los libros se prepararon en staging privado temporal y se eliminaron al finalizar.

## 3. Los 50 tags sin evidencia de locale exacto

La lista se mantiene explícita para evitar que una fuente base se contabilice automáticamente como una variante:

- Árabe: \`ar-AE\`, \`ar-EG\`, \`ar-MA\`, \`ar-SA\`
- Bengalí: \`bn-BD\`, \`bn-IN\`
- Checo: \`cs-CZ\`
- Danés: \`da-DK\`
- Alemán: \`de-CH\`
- Griego: \`el-CY\`, \`el-GR\`
- Español: \`es-419\`, \`es-AR\`
- Persa: \`fa-AF\`, \`fa-IR\`
- Francés: \`fr-BE\`
- Hebreo: \`he-IL\`
- Hindi: \`hi-IN\`
- Indonesio: \`id-ID\`
- Italiano: \`it-CH\`, \`it-IT\`
- Japonés: \`ja-JP\`
- Coreano: \`ko-KP\`, \`ko-KR\`
- Noruego: \`nb\`, \`nn\`, \`no-NO\`
- Neerlandés: \`nl-BE\`, \`nl-NL\`
- Polaco: \`pl-PL\`
- Rumano: \`ro-MD\`, \`ro-RO\`
- Ruso: \`ru-RU\`, \`ru-UA\`
- Sueco: \`sv-FI\`
- Tamil: \`ta-IN\`, \`ta-LK\`, \`ta-SG\`
- Tailandés: \`th-TH\`
- Turco: \`tr-TR\`
- Ucraniano: \`uk-UA\`
- Urdu: \`ur-IN\`, \`ur-PK\`
- Vietnamita: \`vi-VN\`
- Chino: \`zh\`, \`zh-HK\`, \`zh-Hans-CN\`, \`zh-Hant-HK\`, \`zh-Hant-TW\`, \`zh-TW\`

## 4. Interpretación correcta junto al entrenamiento RUNTIME-30

El workflow canónico [RUNTIME-30 #47754018866](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47754018866) terminó con éxito y entrenó el motor neuronal propio en **30/30 idiomas base**, con 141 recursos de la allowlist. La allowlist de ese mismo commit contenía 102 obras MCM usadas por DATA-242.

Ese resultado no cambia la lectura de DATA-243:
- la ejecución de RUNTIME-30 asignó los documentos a perfiles de los 30 idiomas base;
- \`variantTrainingStatus=not-trained-separately\`;
- \`independentGoldValidation=false\`;
- la presencia de un locale en la allowlist no acredita por sí sola corpus suficiente, entrenamiento independiente, evaluación nativa ni aceptación de esa variante.

El entrenamiento real del motor está acreditado por el workflow de Área 1; DATA-243 mide disponibilidad declarada por locale, y DATA-242 adquiere/prepara una parte concreta de los datos. Son etapas distintas.

## 5. Privacidad, derechos y separación

- El informe solo publica contadores, tags y tipos de fuente; no publica texto, títulos, autores, IDs por obra, URLs por documento ni hashes individuales.
- La auditoría no amplía la allowlist ni sus derechos; respeta las decisiones fuente por fuente de Área 1.
- Los corpus externos no incrementan los originales propios DATA-30, no se etiquetan como gold y no se incorporan al runtime del producto por este cambio.
- La cobertura exacta de tags es evidencia de metadatos de origen, no una certificación lingüística.

## 6. Comandos y pruebas

\`\`\`bash
npm --prefix 2 run audit:runtime30-allowlist-locales
node --test 2/tests/audit-runtime30-allowlist-exact-locales.test.mjs
\`\`\`

El workflow [#47923749509](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47923749509) ejecuta las cinco pruebas DATA-243, contrasta las cifras 141 / 30 / 126 / 47 / 50 y, en el mismo job, vuelve a adquirir y verificar los 102 documentos DATA-242.

## 7. Próximas prioridades

1. Adquirir y preparar recursos adicionales con locale exacto para los 50 tags sin evidencia.
2. Priorizar las fuentes CC0/dominio público ya incluidas en la allowlist actual; el informe no las convierte automáticamente en recibos de adquisición.
3. Para tags regionales nuevos, exigir procedencia exacta, derechos, revisión lingüística humana cuando corresponda, particiones sin fuga y evaluación específica.
4. Entrenar y evaluar variantes por separado solo mediante el pipeline canónico de Área 1 y con conjuntos suficientes; mantener los resultados base y regionales separados.
5. Configurar retención privada y restauración comprobable de checkpoints antes de declarar aprendizaje continuo entre ejecuciones.
