# DATA-184 — Registro de implementación inicial

**Corte:** 6 de diciembre de 2026  
**Rama:** `data30/owner-master-order-2026-12-06`  
**Base inspeccionada:** `main` en `a3c15e9226629e4bf4081f34b44ae47b139dd4f3`.

## Cambios realizados en esta rama

1. Se creó `docs/DATA_184_OWNER_MASTER_DEVELOPMENT_ORDER.md` con la orden maestra y su jerarquía de permisos, separación de datos, criterios de evidencia y protección del trabajo concurrente.
2. Se corrigió el primer párrafo de `2/README.md`, que afirmaba erróneamente que DATA-30 solo podía consultar fuentes externas y que DATA-159 no concedía permisos vigentes. Ahora remite a DATA-159 y DATA-184 y distingue DATA-163 como excepción histórica test-only.
3. Se añadió a `AGENTS.md` una delimitación explícita: la allowlist y los hard-stops de RUNTIME-30 no son una prohibición general para DATA-30.
4. Se añadió a `PROJECT_PERMISSIONS.md` una autorización DATA-30 separada, sin ampliar la allowlist de RUNTIME-30 ni alterar la política de Área 3.
5. Se retiró del ejecutable `prepare-wikisource-training-corpus.mjs` la llamada al hard-stop genérico de RUNTIME-30. Se conserva su autorización específica por registro, revisión de derechos por obra/jurisdicción, tag, edición, pageId, revisionId y licencia de transcripción.
6. Se conectó el comando `prepare:wikisource-training-corpus` de `2/package.json` al importador real en vez de redirigirlo al script de bloqueo de Área 1.

## Evidencia y límites

- Inspección de `main`: el importador Wikisource tenía una guardia que detenía toda ejecución CLI antes de llamar a su propio validador de manifiesto y licencia.
- La ruta fuente específica ya exige revisión por obra/jurisdicción, licencia de obra PD/CC0, licencia de transcripción compatible, revisión exacta del tag regional y pin de pageId/revisionId/licencia. No se eliminó ninguno de esos controles.
- La ruta conserva el resultado como corpus externo privado de entrenamiento y no lo cuenta como escrito original propio ni como inventario author-owned.
- Los cambios se escribieron en una rama separada para no modificar `main` ni sobrescribir el trabajo de colaboradores.
- **Pruebas:** todavía no ejecutadas en un runner. No declarar el cambio validado por CI hasta que el PR dispare y complete las suites pertinentes.
- **Cobertura:** este cambio no añade textos ni incrementa la cobertura medida de los 30 idiomas/97 variantes.

## Bloqueos y riesgos abiertos

1. Otros comandos de DATA-30 siguen redirigidos a `1/scripts/external-corpus-policy-block.mjs`; deben migrarse uno por uno a importadores DATA-30 con guardas específicas, sin habilitación global.
2. Los scripts PleIAs tienen límites de lectura de metadatos y Parquet; aún no se ha demostrado adquisición de filas/textos ni cobertura.
3. Las variantes regionales del importador Wikisource siguen exigiendo atestación humana nativa. La nueva orden exige evaluación IA propia; hace falta diseñar una vía explícita de evaluación IA con procedencia y nivel de confianza, sin falsificar una revisión humana ni afirmar calidad nativa.
4. Falta ejecutar typecheck, suite de pruebas DATA-30 y prueba CLI controlada con manifiesto de fixture, además de verificar que ningún texto externo se incluya en Git/artefactos públicos.

## Próximos pasos inmediatos

1. Obtener CI del PR y corregir regresiones.
2. Añadir pruebas CLI que demuestren que el comando ya no se bloquea globalmente y que manifiestos inválidos siguen bloqueándose antes de red.
3. Crear una política local DATA-30 para operaciones externas; migrar los comandos autorizados de forma individual.
4. Priorizar adquisición base real en 30 idiomas, y después evidencia específica para 67 variantes adicionales.
5. Ejecutar auditorías de preparación, duplicados, integridad, Unicode, segmentación y métricas por tag.
