# DATA-233 — auditoría de solapamiento desacoplada de RUNTIME-30

**Fecha:** 7 de diciembre de 2026  
**Área:** 2 — DATA-30  
**Estado:** implementación en rama; validación CI pendiente.  
**Base:** HEAD de DATA-231, PR #435.  
**Finalidad:** restaurar una auditoría de calidad local y privacy-safe, no habilitar importadores genéricos.

## Problema confirmado

`2/scripts/audit-cross-source-owned-overlap.mjs` importaba `assertExternalCorpusOperationDisabled` desde `1/scripts/external-corpus-policy.mjs` y lo llamaba al inicio de cada ejecución. Esa función pertenece a la política específica de los pipelines de RUNTIME-30 y rechaza expresamente operaciones externas genéricas de esa área.

Como consecuencia, DATA-30 no podía ejecutar su propio auditor de solapamiento entre originales y registros externos privados, aunque:
- la autorización transversal vigente de `PROJECT_PERMISSIONS.md` permite desarrollo externo en las tres áreas bajo derechos y condiciones de cada fuente;
- DATA-30 tiene un registro independiente `2/data/external-training-sources/registry.json`;
- el auditor ya valida la admisión de cada registro por el estado de la fuente, licencia, atribución, idioma/tag exacto, hash, integridad Unicode y privacidad.

Era un acoplamiento entre áreas y un bloqueo más amplio que la política del propietario.

## Cambios implementados

1. Se elimina del auditor DATA-30 el import y la llamada al bloqueador exclusivo de RUNTIME-30.
2. `npm run audit:cross-source-owned-overlap --prefix 2` invoca ahora el auditor propio de Área 2. El auditor mantiene la validación source-specific del registro DATA-30 antes de comparar textos en memoria.
3. El workflow `.github/workflows/area-2-3-integration.yml` vuelve a ejecutar el auditor después de un build correcto de Área 2.
4. La salida de CI se limita a estados y conteos agregados: documentos propios, archivos/registros externos preparados, coincidencias exactas y candidatas incrustadas. No expone texto fuente, IDs, hashes individuales, extractos, rutas privadas ni identificadores de revisores.
5. Una coincidencia devuelve estado `needs-manual-review` y exit code 3. La integración la representa como advertencia, nunca como prueba automática de copia o contaminación. Un error de ejecución/integridad (otros códigos distintos de 0/3) sigue fallando el paso.
6. El CLI emite un resumen plano con esquema versionable: estado, conteos agregados, banderas de texto/identificadores/hashes/excerpts/rutas y efecto sobre gates. El workflow verifica exactamente ese esquema y exige que las banderas de privacidad sean `false` y `gateEffect=none` antes de publicar el job summary.
6. Sin archivos privados preparados el resultado sigue siendo `not-run-no-private-training-corpus`; no se interpreta como «sin solapamiento».

## Controles que permanecen

- La allowlist del auditor se obtiene del registro `AREA2-EXTERNAL-TRAINING-SOURCES`; no se amplía con esta entrega.
- La obra, edición, transcripción, licencia, atribución, URL, hash y privacidad se siguen verificando por fuente y registro.
- Los tags regionales deben ser exactos; el auditor no hereda una variante regional desde un tag base.
- Common Voice solo se admite bajo su licencia CC0 de texto y las attestations exactas por locale.
- Wikisource continúa requiriendo revisión por obra/jurisdicción y pin de pageId, revisionId y licencia de transcripción.
- PleIAs full-text permanece bloqueado por la limitación del row-group/API y no se desbloquea por este cambio.
- Tatoeba histórico permanece excluido según su estado source-specific; el workflow antiguo no se reactiva.
- Ningún texto externo se incorpora a `original-written-*`, al inventario DATA-30 propio, al producto, a gold ni a un modelo por ejecutar el auditor.

## Pruebas y validación

La suite existente `tests/audit-cross-source-owned-overlap.test.mjs` cubre:
- coincidencia exacta y frase externa incrustada por idioma base;
- ausencia de corpus privado como estado no evaluado;
- CC-BY solo cuando una fuente permite atribución y el registro está completo;
- rechazo de licencias no admitidas para la fuente;
- rechazo de hash alterado;
- rechazo de dataset no aprobado;
- contrato CLI de salida plana, privacidad, efecto de gate y estado `not-run-no-private-training-corpus`.

**Validación inicial:** el primer intento del nuevo paso de CI falló porque el workflow interpretó el JSON plano del CLI como si fuese el objeto de informe anidado; el build de Áreas 2/3 y las auditorías anteriores a ese paso sí pasaron. Se corrigió el contrato: el CLI expone explícitamente los conteos y señales privacy-safe, se añadió una regresión de esquema y el workflow valida ese esquema plano antes de escribir el resumen.

**Pendiente:** build, prueba focal, suite completa de Área 2 y workflow de integración sobre el commit corregido final de DATA-233. No se declara PASS antes de que finalice CI.

## Alcance negativo explícito

Esta entrega no descarga fuentes, no prepara registros nuevos, no modifica pesos, no entrena modelos y no cambia G-DATA-30/G-EXTRACT-30. Rehabilita una auditoría de privacidad/calidad cuya lógica source-specific ya existía y elimina el bloqueo transversal incorrecto.
