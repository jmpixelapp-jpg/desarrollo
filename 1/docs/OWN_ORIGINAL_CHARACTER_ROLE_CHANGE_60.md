# OWN-BASE-CHARACTER-ROLE-CHANGE-60

**Fecha:** 2026-12-02  
**Archivo:** `data/own-language-packs/drafts/own-original-character-role-change-60-v0.1.0.jsonl`  
**Cobertura:** 30 idiomas base; un rol inicial y una sustitución explícita de rol por idioma.

## Contenido creado

- **30 asignaciones iniciales** (`initial-role`): Niko es responsable del archivo del pueblo y de catalogar sus mapas y correspondencia.
- **30 sustituciones de rol** (`replacement-role`): después de una inundación, el consejo lo releva explícitamente de sus funciones en el archivo y lo nombra coordinador del equipo de reparación del puente.

Los pares comparten `entityId` y `timelineId`, pero usan diferentes `roleId`: `archive-keeper` y `bridge-repair-coordinator`. La segunda fila declara `priorRoleId=archive-keeper` y un orden posterior. Las dos afirmaciones están expresadas en el texto; no se infieren a partir de una acción ni de una etiqueta externa.

## Criterio interpretativo y cautela

La transición se registra como candidata a cambio temporal de rol. No implica contradicción de identidad, evolución psicológica ni equivalencia de etiquetas entre idiomas. El módulo consumidor de Carpeta 3 compara IDs aportados explícitamente; la revisión humana debe comprobar que el contexto realmente indica sustitución, no una responsabilidad adicional.

Los ejemplos se redactaron directamente en cada lengua objetivo. No se tradujeron desde una oración pivote ni se copiaron, importaron o adaptaron textos o corpus de terceros.

## Anotación e integridad

Cada fila contiene idioma/tag base, escritura, dirección, offsets UTF-16, identidad del personaje, `roleId`, etiqueta del rol, línea temporal, orden de fuente, afirmación explícita, rol previo cuando corresponde y spans del personaje/evidencia.

Prevalidación: 60 filas JSONL, 30/30 idiomas, 30 roles iniciales y 30 sustituciones, 30 pares enlazados, 60 IDs/oraciones únicas y 180 spans UTF-16 comprobables.

## Verificación automatizada

- Verificador: `scripts/verify-own-character-role-change-60.mjs`.
- Pruebas: `tests/own-character-role-change-60.test.mjs`.
- Comando: `npm run verify:character-role-change`.

Las pruebas validan cobertura, IDs, precedencia, enlace al rol previo, metadatos lingüísticos y spans UTF-16. No certifican naturalidad ni interpretación contextual del cambio.

## Estado y límites

Borradores originales asistidos por IA (`candidate`). Revisión por hablantes competentes, derechos y privacidad pendientes. No son corpus empírico humano, gold, material aprobado ni paquetes integrados. No modificar manifiestos activos ni aumentar DATA-30/RUNTIME-30/COMPRENSIÓN-30 por la creación de este lote.


## CI del lote — ejecución #46824001056

> **CI DEL LOTE DE OBJETIVOS/RELACIONES/ROLES — corte 2026-12-02:** workflow [#46824001056](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46824001056), commit `209d15b54692ad5435cd9604b3c3ac5f1d874e91`: Carpeta 1 type-check/build **PASS** y suite unitaria **PASS**, incluidos los tests añadidos para objetivos/decisiones, evolución relacional y cambio temporal de roles. Carpeta 2 type-check/build PASS; auditoría de paquetes, muestras base e ingesta local PASS. La compilación de Carpeta 3 reportó FAILURE; su suite e integración quedaron pendientes/omitidas. Al consultar, el workflow seguía `in_progress` por la suite de Carpeta 2. No se modificaron otras áreas.
