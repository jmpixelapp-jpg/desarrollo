# OWN-BASE-PERSONIFICATION-HYPERBOLE-60

**Fecha:** 2026-12-02  
**Archivo:** `data/own-language-packs/drafts/own-original-personification-hyperbole-60-v0.1.0.jsonl`  
**Cobertura:** 30 idiomas base; un ejemplo de personificación y uno de hipérbole por idioma.

## Contenido creado

- **30 personificaciones** (`personification`): atribuyen una acción o estado humano a una entidad no humana, natural o inanimada. Se anotan el sujeto no humano y la acción humana atribuida.
- **30 hipérboles** (`hyperbole`): intensifican deliberadamente una proposición mediante una magnitud imposible o muy exagerada. Se anotan la expresión hiperbólica y el predicado asociado.

Los ejemplos se redactaron en cada lengua objetivo y no se generaron traduciendo una oración pivote. Se eligieron situaciones originales sencillas —objetos, clima, espera, lectura y paisaje— para hacer visible la figura sin convertir la anotación en una afirmación sobre el sentido literal.

La presencia de una palabra como «cantar», «quejarse» o «mil» no demuestra por sí sola una figura retórica en texto libre. Estos casos son fixtures candidatos, construidos para revisar atribución no literal, intención e interpretación contextual; no implementan por sí mismos un detector general de figuras literarias.

No se copiaron, importaron ni tradujeron textos o corpus de terceros.

## Anotación e integridad

Cada registro conserva:
- código base, tag, escritura, dirección y offsets UTF-16;
- texto completo y span de oración;
- para personificación: `nonHumanSubjectSpan` y `humanActionSpan`;
- para hipérbole: `exaggeratedExpressionSpan` y `predicateSpan`;
- autoría original asistida por IA, política de no uso de datasets de terceros y estados de revisión independientes.

Prevalidación del lote:
- 60 filas JSONL;
- 30/30 idiomas, dos registros por idioma;
- 30 personificaciones y 30 hipérboles;
- 60 IDs y 60 oraciones únicas;
- 180 spans UTF-16 comprobados (tres por fila).

## Verificación automatizada

- Verificador: `scripts/verify-own-personification-hyperbole-60.mjs`.
- Pruebas: `tests/own-personification-hyperbole-60.test.mjs`.
- Comando: `npm run verify:personification-hyperbole`.

Las pruebas comprueban cobertura, clases, procedencia, metadatos de script/dirección, spans UTF-16 y rechazo de IDs duplicados. Validan integridad estructural; no validan naturalidad, adecuación cultural, interpretación literaria ni aceptación humana.

## Estado y límites

Borradores originales asistidos por IA (`candidate`). Revisión por hablantes competentes, derechos y privacidad pendientes. No son corpus empírico humano, gold, recurso aprobado ni paquete integrado. No modificar manifiestos activos ni aumentar DATA-30/RUNTIME-30/COMPRENSIÓN-30 por la creación de este lote.
