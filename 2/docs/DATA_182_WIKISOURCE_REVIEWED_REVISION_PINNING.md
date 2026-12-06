> **ACLARACIÓN NORMATIVA DATA-189 — 2026-12-06:** la evaluación lingüística de una obra y la asignación de idioma/variante se realizan mediante el protocolo IA DATA-189, con confianza, abstención y evidencia por tag; no se exige revisión nativa humana. La revisión por obra/revisión de Wikisource sigue siendo necesaria para derechos, edición, jurisdicción, atribución, licencia y pin exacto de la fuente. La frase «no asignar tags regionales sin revisión nativa humana» queda sustituida por «no asignar un tag regional sin evidencia suficiente de DATA-189; si el evaluador no alcanza confianza, registrar abstención y no asignar el tag». No confundir evaluación lingüística con revisión jurídica.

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
5. la ausencia de cualquiera de los tres pins bloquea antes de cualquier petición de red;
6. el identificador User-Agent enviado a metadatos y HTML coincide con el extractor `0.3.0`.

Las pruebas usan respuestas controladas de API: validan la lógica de seguridad, no equivalen a una descarga Wikisource real ni a una revisión jurídica humana. DATA-182 reincorpora `wikisource-training-corpus.test.mjs` a la suite estándar de Área 2. El test del auditor genérico de solapamiento sigue retenido hasta que se migre su hard-stop compartido de Área 1.

## Validación CI observada

- Área 2→3, run [47454971947](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47454971947), commit `4b7efb771fe88e159cd2af4761e75f05f417b964`: **success**. La suite de Área 2 ejecutó 1.269 pruebas, 1.269 pass, 0 fail; el log incluye DATA-181, DATA-148 y los casos de deriva DATA-182. Área 3 terminó con 2.708/2.708 pruebas y la integración real 2→3 con 16/16.
- Después se añadieron dos endurecimientos: User-Agent versionado en `bcb87246203712e2f7c1e6298006a1a24e498c3b` y prueba de rechazo de pins ausentes en `8fd054dbace6bbc2679301c397ca0cccb0d264c5`.
- Los workflows activados para esos últimos commits fueron cancelados antes de completar la suite; no se consideran PASS ni fallo del código. La validación de CI de esos dos cambios queda pendiente de una ejecución no cancelada.

## Separación, privacidad y límites

- La salida sigue en `2/.private-training-corpus/wikimedia-wikisource/{datasetVersion}/prepared-training.jsonl`, fuera de Git.
- El recurso sigue siendo material externo atribuido; no pasa al inventario `original-written-*`, al intake de autoría humana propia ni a DATA-30 como corpus original.
- No cambia la cobertura 30/97 ni las puertas G-DATA-30/G-EXTRACT-30.
- No se inventa una revisión humana ni se certifica automáticamente la identidad o competencia del revisor.
- No se declara una adquisición Wikisource real hasta que exista un manifiesto por obra con referencias reales y se ejecute en un entorno conectado.

## Próximos pasos

1. Obtener una ejecución CI no cancelada del estado actual y confirmar los nuevos casos de pins ausentes y el User-Agent `0.3.0`; el run 47454971947 valida el endurecimiento anterior, no esos dos cambios posteriores.
2. Preparar un primer manifiesto Wikisource solo con una obra concreta, edición, jurisdicción, revisor y revisión efectivamente examinados, más el pin de metadatos; si cambia cualquier dato, volver a revisar.
3. Extender cobertura de fuentes externas por idioma base con expedientes concretos; no asignar tags regionales sin evidencia suficiente de DATA-189; registrar abstención cuando no alcance la confianza requerida.
4. Continuar recibiendo originales humanos propios por DATA-178/179/180, sin convertir material externo o sintético en autoría propia.

## Archivos

- `scripts/prepare-wikisource-training-corpus.mjs`
- `tests/wikisource-training-corpus.test.mjs`
- `data/external-training-sources/registry.json`
- `docs/DATA_148_WIKISOURCE_EXTERNAL_ACQUISITION.md`
- `INSTRUCCIONES_IA.md`
- `README.md`
