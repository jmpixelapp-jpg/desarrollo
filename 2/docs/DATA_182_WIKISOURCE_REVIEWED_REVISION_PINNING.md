# DATA-182 — pin exacto de revisión y licencia en adquisición Wikisource

**Fecha:** 4 de diciembre de 2026 (America/Sao_Paulo)  
**Área:** 2 — DATA-30, vía externa licenciada auxiliar  
**Estado:** implementación y pruebas añadidas en `main`; validar CI sobre el commit resultante antes de declarar PASS.

## Problema operativo

DATA-148 consultaba metadatos de una página Wikisource y descargaba el HTML de la revisión que la API reportaba como última. El informe conservaba pageId, revisionId y licencia de transcripción, pero el manifiesto revisado por el operador no fijaba esos valores como condiciones de aceptación. Si la página cambiaba después de la revisión de derechos, el importador podía adoptar silenciosamente una revisión nueva bajo el expediente anterior.

## Cambio implementado

El extractor Wikisource pasa a versión **0.3.0**. Cada entrada del manifiesto debe declarar:

- `expectedPageId`: ID de página examinado durante la revisión;
- `expectedRevisionId`: revisión exacta examinada;
- `expectedTranscriptionLicenseId`: identificador normalizado de la licencia de transcripción comprobada en la API.

Tras consultar `/page/{title}/bare`, el programa compara los tres valores con los metadatos observados. Si cualquiera difiere, aborta **antes** de solicitar el HTML de la revisión. El JSONL privado conserva `reviewedSourcePin` con los valores esperados y estado `exact-match`, además de pageId, revisionId y licencia efectivamente observados.

El registro `external-training-sources/registry.json` explicita la obligación de fijar y contrastar dichos metadatos. DATA-148 y la ayuda del CLI muestran el nuevo contrato.

## Pruebas de regresión

Se agregaron pruebas para asegurar que:

1. el flujo registra el pin exacto en el documento preparado;
2. un pageId distinto del revisado bloquea la adquisición;
3. un revisionId distinto del revisado bloquea la adquisición;
4. un cambio de licencia de transcripción bloquea la adquisición;
5. las divergencias se detectan antes de pedir el HTML.

Las pruebas usan respuestas controladas de API: validan la lógica de seguridad, no equivalen a una descarga Wikisource real ni a una revisión jurídica humana. DATA-182 reincorpora `wikisource-training-corpus.test.mjs` a la suite estándar de Área 2. El test del auditor genérico de solapamiento sigue retenido hasta que se migre su hard-stop compartido de Área 1.

## Separación, privacidad y límites

- La salida sigue en `2/.private-training-corpus/wikimedia-wikisource/{datasetVersion}/prepared-training.jsonl`, fuera de Git.
- El recurso sigue siendo material externo atribuido; no pasa al inventario `original-written-*`, al intake de autoría humana propia ni a DATA-30 como corpus original.
- No cambia la cobertura 30/97 ni las puertas G-DATA-30/G-EXTRACT-30.
- No se inventa una revisión humana ni se certifica automáticamente la identidad o competencia del revisor.
- No se declara una adquisición Wikisource real hasta que exista un manifiesto por obra con referencias reales y se ejecute en un entorno conectado.

## Próximos pasos

1. Ejecutar la suite de Área 2 en CI sobre el commit que incorpora DATA-182 y confirmar especialmente `tests/wikisource-training-corpus.test.mjs`.
2. Preparar un primer manifiesto Wikisource solo con una obra concreta, edición, jurisdicción, revisor y revisión efectivamente examinados, más el pin de metadatos; si cambia cualquier dato, volver a revisar.
3. Extender cobertura de fuentes externas por idioma base con expedientes concretos; no asignar tags regionales sin revisión nativa humana.
4. Continuar recibiendo originales humanos propios por DATA-178/179/180, sin convertir material externo o sintético en autoría propia.

## Archivos

- `scripts/prepare-wikisource-training-corpus.mjs`
- `tests/wikisource-training-corpus.test.mjs`
- `data/external-training-sources/registry.json`
- `docs/DATA_148_WIKISOURCE_EXTERNAL_ACQUISITION.md`
- `INSTRUCCIONES_IA.md`
- `README.md`
