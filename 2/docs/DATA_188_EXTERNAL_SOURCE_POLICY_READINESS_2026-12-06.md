# DATA-188 — preflight de gobernanza y resolución de política externa (6 de diciembre de 2026)

**Área:** DATA-30 · Carpeta 2  
**Estado:** decisión normativa consolidada; auditoría documental integral y migración de guards/importadores aún pendientes. Esta ficha no certifica que todo `2/docs/` esté libre de contradicciones.  
**Objetivo:** asegurar que los permisos de DATA-30, la política de RUNTIME-30 y la evaluación lingüística se interpreten de forma consistente.

## 1. Resolución del conflicto

La contradicción detectada entre DATA-159 y los documentos raíz queda resuelta en la política consolidada del 2026-12-06:

- **DATA-30:** autorización del propietario para adquirir y utilizar corpus externos en desarrollo y entrenamiento bajo DATA-159, con revisión de derechos, licencia, privacidad y términos por recurso.
- **RUNTIME-30:** conserva su política y allowlist cerrada propia; no limita DATA-30.
- **Evaluación lingüística:** la realiza el asistente de IA conforme a DATA-189. No se exige validación humana/nativa/independiente externa.
- **Separación:** corpus externo, originales asistidos por IA, originales humanos propios y fixtures sintéticos siguen siendo clases distintas.

## 2. Cambios documentales de esta rama

- AGENTS.md: política por área, permiso DATA-30, allowlist separada de RUNTIME-30 y evaluación IA.
- PROJECT_PERMISSIONS.md: autorización DATA-30 y revisión de derechos por recurso; protocolo de evaluación IA.
- 2/INSTRUCCIONES_IA.md: regla de precedencia al inicio.
- DATA-159: confirmación de evaluación lingüística por IA.
- DATA-148 y DATA-151/152: la revisión lingüística humana de variante queda sustituida; el contrato de importación aún necesita migración.
- DATA-161: mantiene conservación técnica y elimina la revisión nativa humana como bloqueo lingüístico.
- DATA-163 y DATA-155: preservan el alcance de lotes históricos sin convertirlos en restricción para nuevas adquisiciones.
- DATA-178: separa evaluación IA de autoría, firmas y derechos.
- DATA-187, README e INDICE_OPERATIVO: resuelven las declaraciones de referencia-only/allowlist que estaban vigentes por error.
- DATA-189: nuevo protocolo de evaluación lingüística por IA.
- DATA-190: matriz de documentos afectados y pendientes técnicos.

## 3. Alcance del auditor

El script audit-external-source-governance.mjs permanece como preflight de solo lectura. Contrasta la política raíz, las instrucciones DATA-30, DATA-159 y el registro de fuentes. No descarga, lee corpus, entrena ni habilita importadores. Con la política alineada debe informar que ya no existe conflicto de alcance y que sigue pendiente la revisión de derechos por fuente.

## 4. Límites técnicos que siguen pendientes

- Los entrypoints npm de Área 2 delegan actualmente en `1/scripts/external-corpus-policy-block.mjs`, que termina con código 9 antes de ejecutar la adquisición. Ese guard refleja la política de RUNTIME-30 y bloquea técnicamente comandos de DATA-30; es deuda de implementación, no una prohibición normativa de DATA-30. No ejecutar bypass: migrar cada entrypoint a un guard específico de DATA-30 y probarlo.
- Wikisource: `2/package.json` redirige el comando a ese guard compartido; el adaptador no se ejecuta por el wrapper. Su contrato heredado aún exige `human-native-language-review`; migrarlo a evidencia DATA-189 antes de habilitarlo, manteniendo revisión de derechos por obra.
- Otras fuentes requieren auditoría individual de esquemas, condiciones, campos, privacidad, tags y términos de entrenamiento.
- La autorización no convierte automáticamente la licencia del dataset en licencia de cada obra/documento.

## 5. Resultado de esta tanda

- Documentación normativa alineada en una rama aislada.
- No se descargó corpus ni se ejecutó entrenamiento.
- No se modificaron contadores DATA-30 ni gates.
- No se declara evaluación 30/30 o 97/97: DATA-189 define el método, pero la cobertura necesita ejecuciones documentadas.

## 6. Alcance documental auditado

Se detectaron conflictos concretos en DATA-78, el catálogo DATA-162, la ficha histórica DATA-159 de referencia-only, el contrato Wikisource DATA-148/DATA-151/152 y la afirmación de habilitación en `2/INSTRUCCIONES_IA.md`. La corrección de esta tanda se registra en DATA-190/DATA-191. La existencia de 252 archivos Markdown en `2/docs/` fue confirmada, pero no se declara una lectura integral de los 252 ni de todos los documentos de otras áreas.

## 7. Próximos pasos

1. Ejecutar el auditor y la CI de esta rama.
2. Auditar los guards, workflows y contratos que aún codifican reference-only o validación humana.
3. Migrar importadores fuente por fuente con pruebas y revisión de derechos.
4. Ejecutar una adquisición real pequeña, conservar manifiesto/hash y medir preparación.
5. Ampliar adquisición y evaluación IA por idioma/tag, registrando métricas, abstenciones y regresiones.
