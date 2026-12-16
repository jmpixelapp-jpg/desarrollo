# DATA-30 — intake nativo de Wikisource al motor de Área 2

**Fecha:** 2026-12-15  
**Ámbito de cambios:** exclusivamente `2/`  
**Rama:** `data30/audit-native-training-boundary-20261215`  
**Pull request:** [#875](https://github.com/jmpixelapp-jpg/desarrollo/pull/875)

## Qué se implementó

1. `scripts/wikisource-native-training-intake.mjs` valida el JSONL privado de Wikisource contra el manifiesto de Área 2 sin construir ni utilizar un paquete de Área 3.
2. La admisión comprueba dataset/version, página y revisión fijadas, idioma/tag/edición, título, URL HTTPS, dominio público de la obra, licencia exacta de transcripción, revisión de derechos, longitud y SHA-256.
3. Los documentos admitidos se etiquetan como `wikimedia-wikisource`, `train` y se entregan al feed de entrenamiento de Área 2.
4. El trainer excluye duplicados frente al train existente y cualquier texto que coincida con calibration/held-out.
5. El reporte registra preparados, admitidos, idiomas, tags, duplicados y solapamientos; no publica texto.
6. `tests/wikisource-native-training-intake.test.mjs` cubre admisión correcta, pins/hash inválidos, licencias/derechos y deduplicación.

## Ejecución nativa multifuente

El nuevo orquestador intenta adquirir Tatoeba CC0 y Wikisource de forma independiente; si una fuente falla, continúa con la otra. Solo inicia el optimizador cuando al menos una fuente autorizada produjo un corpus preparado:

```sh
npm --prefix 2 run train:wikisource-native
```

La adquisición preparada no se cuenta como entrenamiento. El recibo privado del optimizador debe confirmar el consumo real por fuente. Para ejecutar únicamente el trainer con un staging ya preparado, se puede fijar `DATA30_WIKISOURCE_PREPARED` y ejecutar `node 2/scripts/train-neural-character-language-model.mjs`.

El manifiesto por defecto es `2/data/source-corpus-intake/wikisource-ai-review-manifest-2026-12-08.json`; puede fijarse otro manifiesto dentro del repositorio mediante `DATA30_WIKISOURCE_MANIFEST`.

## Reglas de evidencia

- Preparado no significa admitido.
- Admitido no significa consumido por el optimizador.
- El consumo se acredita únicamente mediante `trainingSamplesBySource.wikimedia-wikisource > 0`.
- La mejora se acredita comparando el mismo holdout, no mediante cantidad de documentos.
- La revisión de derechos del manifiesto es `assistant-ai-evidence-review`; no se presenta como revisión humana independiente ni certificación jurídica.
- El intake actual cubre únicamente los tags declarados en el manifiesto. No convierte las 50 páginas en cobertura 97/97; las variantes regionales necesitan su revisión específica por obra y tag.

## Auditoría cuantitativa de variantes

Se comparó el manifiesto Wikisource con el registro oficial de objetivos DATA-30 de esta misma rama:

- Objetivo del registro: **30 idiomas y 97 variantes**.
- Manifiesto Wikisource: **50 páginas, 30 idiomas y 30 tags distintos**.
- Tags objetivo aún ausentes en este manifiesto: **67 de 97**.
- El manifiesto actual aporta una cobertura de tags base; no demuestra todavía cobertura regional 97/97.

Variantes pendientes por idioma:

- **en:** en-US, en-GB, en-CA, en-AU
- **zh:** zh-Hans, zh-Hant, zh-Hans-CN, zh-Hant-TW, zh-Hant-HK, zh-CN, zh-TW, zh-HK
- **es:** es-ES, es-MX, es-AR, es-419
- **fr:** fr-FR, fr-CA, fr-BE
- **de:** de-DE, de-AT, de-CH
- **ru:** ru-RU, ru-UA
- **ja:** ja-JP
- **pt:** pt-BR, pt-PT
- **it:** it-IT, it-CH
- **ar:** ar-EG, ar-SA, ar-MA, ar-AE
- **ko:** ko-KR, ko-KP
- **nl:** nl-NL, nl-BE
- **hi:** hi-IN
- **bn:** bn-BD, bn-IN
- **ur:** ur-PK, ur-IN
- **tr:** tr-TR
- **pl:** pl-PL
- **sv:** sv-SE, sv-FI
- **fa:** fa-IR, fa-AF
- **id:** id-ID
- **vi:** vi-VN
- **el:** el-GR, el-CY
- **he:** he-IL
- **uk:** uk-UA
- **ro:** ro-RO, ro-MD
- **cs:** cs-CZ
- **th:** th-TH
- **da:** da-DK
- **no:** no-NO, nb, nb-NO, nn, nn-NO
- **ta:** ta-IN, ta-LK, ta-SG

No se deben etiquetar textos de un idioma base como variante regional sin evidencia lingüística y procedencia específica. La ampliación debe incorporar fuentes con locale explícito y licencia validada por lote/tag, y reflejarse en el recibo real de entrenamiento.

## Corrección adicional de trazabilidad de rutas

Se corrigió en `scripts/run-wikisource-pinned-public-seed.mjs` el campo de retorno `privateTextPath`: ahora devuelve la ruta absoluta bajo `2/.private-training-corpus/`, coherente con el directorio privado que utiliza el preparador. El orquestador ya construía la ruta esperada bajo `2/`; este cambio corrige la ruta informada por la función de adquisición para sus consumidores y diagnósticos.

## Endurecimiento de resiliencia multifuente

- El orquestador ahora valida el manifiesto y el JSONL Wikisource dentro del bloque aislado de esa fuente.
- Comprueba de antemano la admisión nativa completa y los tags contra el registro 30/97.
- Un manifiesto ausente/malformado, un staging corrupto o un registro no admitido se contabiliza como fallo de Wikisource y no impide continuar con Tatoeba CC0 si este produjo datos válidos.
- La función de adquisición devuelve ahora la ruta privada canónica bajo `2/.private-training-corpus/`; la prueba existente comprueba ese contrato.

## Hallazgo de CI y corrección de fixture

La ejecución de integración encontró un test antiguo del entrenador BPE que solicitaba menos muestras que el mínimo operativo de 100. El test pretendía comprobar únicamente la política de admisión por familias de fuentes, pero fallaba antes de llegar a esa condición por insuficiencia de muestras. Se ajustaron sus límites de muestreo para que la prueba alcance el comportamiento que pretende verificar; no se redujo el umbral real del modelo. La nueva revisión está en CI y su resultado aún está pendiente.

## Estado de validación de esta rama

PR #875 se abrió para ejecutar la validación de CI. En el momento de redactar este informe, el job transversal había iniciado pero no había finalizado. Por ello, las nuevas pruebas están escritas e integradas al recolector automático, pero aún no se declara su ejecución satisfactoria.

## Próximo paso obligatorio

Una vez que CI apruebe, ejecutar adquisición + trainer con `DATA30_WIKISOURCE_PREPARED`, verificar consumo real en el optimizador y comparar métricas del modelo antes/después en el mismo holdout de 30 idiomas y 97 tags. Si el workflow actual no proporciona el JSONL al trainer, adaptar el punto de orquestación en una intervención separada y autorizada; no reactivar el puente DATA-30 → COMPRENSIÓN-30.
