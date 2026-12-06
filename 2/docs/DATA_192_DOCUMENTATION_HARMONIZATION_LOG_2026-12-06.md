# DATA-192 — bitácora de armonización documental DATA-30

**Fecha:** 2026-12-06  
**Ámbito:** Carpeta 2, documentos normativos de raíz y workflows relacionados  
**Estado:** revisión focalizada y correcciones aplicadas; auditoría integral pendiente  
**Propósito:** mantener una única interpretación operativa sin borrar el historial de decisiones ni afirmar que los importadores están habilitados.

## 1. Precedencia normativa vigente

1. **DATA-30 puede adquirir y utilizar corpus externos** para desarrollo, pruebas, evaluación y entrenamiento cuando la licencia, derechos, términos, privacidad, atribución y procedencia cubran la fuente, release, obra y operación concreta. Autoridad: DATA-159 y PROJECT_PERMISSIONS.md.
2. **La allowlist cerrada de 30 fuentes es exclusiva de RUNTIME-30.** No se hereda a DATA-30.
3. **La evaluación lingüística la realiza el asistente de IA** conforme a DATA-189 por idioma y tag. No se exige validación lingüística humana, nativa o independiente externa.
4. Las revisiones humanas que procedan se limitan a autoría humana declarada, titularidad, consentimiento, derechos, privacidad y firmas. No prueban competencia lingüística.
5. Los corpus externos, originales humanos propios, originales asistidos por IA y fixtures sintéticos conservan procedencia y contabilidad separadas.
6. El permiso normativo no habilita por sí solo un importador. Los guards, manifiestos, parsers, contratos y workflows deben migrarse y probarse antes de ejecutar adquisiciones.

## 2. Documentación armonizada en esta tanda

- Normativa y prioridades: `AGENTS.md`, `PROJECT_PERMISSIONS.md`, `2/docs/POLITICA_DESARROLLO_PROPIO_SIN_TERCEROS.md`, `PRIORIDAD_P0_ADQUISICION_30_IDIOMAS.md` y `PRIORIDAD_REAL_INCLUSION_FUNCIONAL_30_IDIOMAS.md`.
- Entrada operativa: `2/README.md`, `2/INSTRUCCIONES_IA.md` y `2/INDICE_OPERATIVO.md`.
- Intake y evaluación: DATA-14, DATA-14.2, DATA-14.3, DATA-15, DATA-17, DATA-18, DATA-25, DATA-45, DATA-47, DATA-49, DATA-51, DATA-149, DATA-150 y DATA-178.
- Escritos asistidos por IA y auditorías: DATA-44, DATA-100, DATA-103, DATA-110, DATA-114, DATA-118, DATA-119, DATA-135, DATA-160 y DATA-165.
- Fuentes auxiliares y diagnóstico: DATA-136 deja la política reference-only como histórica; DATA-137/139 aclaran que los gates condicionan interpretación dependiente, no desarrollo paralelo. DATA-78.4/78.5 eliminan banners duplicados. Se armonizan también auditorías de recepción/propiedad, CJK residual, DATA-18/25, ESPECIFICACION_Y_BACKLOG_TECNICO, INVENTARIO_MAESTRO_CAPACIDADES, MATRIZ_COBERTURA_30_IDIOMAS, OWN_02_01_SOURCE_TABLE_INVENTORY y contratos SOURCE_LEXICON/SOURCE_ORTHOGRAPHY_JSONL_INGESTION.
- Corpus externos: DATA-78, DATA-117, DATA-159 histórico, DATA-162 y DATA-187.
- Wikisource: DATA-182 y referencias operativas en INSTRUCCIONES_IA.
- Gobernanza y estado: DATA-188, DATA-189, DATA-190 y DATA-191.
- Workflows: comentarios de pasos desactivados actualizados para distinguir deuda técnica, privacidad y revisión por fuente de una prohibición general.

## 3. Tratamiento de estados heredados

Los estados `pending-human-review`, `pending-native-speaker-review`, `human-native-language-review` y métricas `humanReviewPendingPercent` son contratos heredados en las fichas y/o parsers que los utilizan. No son gates lingüísticos vigentes. Deben migrarse a estados explícitos de evaluación IA DATA-189 (por ejemplo: `not-run`, `running`, `passed-internal-ai`, `failed`, `partial`, `blocked-rights`, `abstained-insufficient-evidence`).

No eliminar ni rebautizar automáticamente las firmas Ed25519. Su función debe quedar limitada a autenticar declaraciones de autoría, titularidad, derechos, consentimiento o privacidad. La evaluación IA se registra como evidencia independiente.

## 4. Bloqueos técnicos que permanecen

- Los wrappers npm de corpus externos en `2/package.json` todavía delegan en `1/scripts/external-corpus-policy-block.mjs`; terminan bloqueados antes de la adquisición.
- Wikisource mantiene un esquema heredado `human-native-language-review` y requiere migración a DATA-189, manteniendo revisión de derechos, edición, jurisdicción, atribución y pin de revisión.
- Los parsers/CLI de intake humano aún exponen estados de revisión humana que mezclan evaluación lingüística con autoría/derechos/privacidad.
- DATA-178: el gate de adquisición condiciona la interpretación dependiente de esos datos, no el inicio del trabajo independiente de COMPRENSIÓN-30.
- El workflow `windows-private-corpus-launcher.yml` se identifica explícitamente como guard de RUNTIME-30 y de su allowlist; no se extiende a DATA-30. Los pasos de adquisición DATA-30 en varios workflows permanecen desactivados (`if: false`) hasta migrar guards, manifiestos y pruebas. No se debe añadir bypass.
- No se descargó corpus ni se ejecutó entrenamiento en esta tanda.

## 5. Auditoría pendiente y criterio de cierre

- En `2/docs/` hay 257 archivos Markdown. Se completó un barrido léxico 257/257 buscando prohibiciones reference-only, no-descarga/no-importación y estados de revisión nativa/humana. Se localizaron 12 documentos sin aclaración de precedencia y se añadieron notas DATA-159/DATA-189. Una segunda pasada léxica 257/257 no encontró coincidencias sin nota de precedencia para esos patrones. Esto no sustituye una revisión semántica integral: la revisión de significado, enlaces, contratos y reglas de ejecución de los 257 documentos sigue pendiente.
- Falta revisar semánticamente todos los documentos de Área 2, documentación raíz y documentación de otras áreas para localizar reglas antiguas, gates contradictorios, métricas obsoletas y referencias cruzadas incorrectas.
- Falta migrar código y esquemas, ejecutar las pruebas completas y confirmar CI sobre el HEAD final.
- El cierre requiere: inventario 257/257 revisado semánticamente; cero reglas normativas contradictorias sin etiqueta histórica; enlaces internos válidos; estado de cada importador documentado como habilitado/bloqueado con evidencia; suites y workflows pertinentes completados; y resultados de adquisición/evaluación reportados sin inflar cobertura.

**No declarar la documentación completamente libre de contradicciones hasta cumplir estos criterios.**
