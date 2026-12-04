# Solicitud técnica a Área 1 — ruta aislada de evaluación externa Common Voice 27.0

> **HISTÓRICO / REFERENCIA-ONLY — NO EJECUTAR:** este documento conserva una búsqueda o solicitud anterior sobre recursos lingüísticos externos. Bajo `OWNER-COPYRIGHT-REFERENCE-ONLY-2026-12-03` solo se permite consulta lícita como referencia para desarrollo independiente; no autoriza descargar, importar, copiar, analizar corpus/obras, preparar datasets, entrenar, evaluar, redistribuir ni integrar material de terceros. Consultar [PROJECT_PERMISSIONS.md](../../PROJECT_PERMISSIONS.md) y [AGENTS.md](../../AGENTS.md).


> **HISTÓRICO / SUPLANTADO — NO EJECUTAR:** esta solicitud refleja una decisión anterior sobre adquisición o evaluación con materiales externos. La política vigente permite su consulta lícita únicamente como referencia para desarrollo independiente; no autoriza copiar, descargar/importar, entrenar, publicar, redistribuir ni integrar material de terceros en el producto. Consultar [PROJECT_PERMISSIONS.md](../../PROJECT_PERMISSIONS.md) y [AGENTS.md](../../AGENTS.md).


**Fecha:** 2026-11-30  
**Solicitante:** Área 3 (literary-quality)  
**Destinatario:** Área 1 (ingestion)  
**Estado:** solicitud documental; no presupone aprobación ni cambios en Área 1.

## 1. Motivo

El catálogo oficial de Mozilla Data Collective lista Common Voice Scripted Speech 27.0 en los 30 idiomas objetivo, con licencia CC0-1.0 en los registros consultados. Los paquetes contienen clips de voz y transcripciones breves. Área 3 identifica valor potencial para evaluación complementaria de audio/transcripción, pero no son corpus literarios ni documentos largos.

El intake existente de paquetes propios de Área 1 está limitado a recursos creados por el equipo o recibidos por encargo con derechos documentados a favor del proyecto. Por tanto, **no debe usarse `stage:own-data` para Common Voice** ni registrar estos datos como `owned-language-pack`.

## 2. Solicitudes concretas

1. Confirmar si Área 1 puede diseñar una ruta separada, aislada y opt-in para datasets externos de evaluación, sin modificar ni contaminar `data/own-language-packs`.
2. Si no existe, proponer contrato DTO independiente para `external-evaluation-only`, con origen, release, locale, licencia, fecha, URL oficial, dataset id y versión de términos.
3. Mantener los MP3 y TSV originales inmutables en almacenamiento de evaluación autorizado; preservar bytes y calcular SHA-256, byteLength y número real de registros/clips.
4. Verificar correspondencia entre cada fila TSV y su MP3; registrar clips faltantes, referencias rotas, duplicados exactos, duplicados de texto, transcripciones vacías y errores de lectura.
5. Conservar el locale original sin colapsar variantes: `zh-CN`, `zh-TW`, `zh-HK`, `nb-NO`, `nn-NO`, `sv-SE`, etc. No inferir dialecto real solo por locale.
6. Separar train/dev/test evitando fuga por hablante/contribuidor, prompt/texto y clip duplicado. El test debe contener voces y frases no vistas en train/dev. No reconstruir identidad real de hablantes.
7. Excluir campos demográficos del DTO. Si un campo pseudónimo técnico resulta indispensable para evitar fuga, documentar su finalidad, minimización, retención y prohibición de reidentificación.
8. Adjuntar ficha oficial individual de cada locale, términos/licencia exactos, release, fecha de adquisición y evidencia de waiver CC0 de los textos cuando corresponda.
9. Emitir reporte de privacidad que confirme la prohibición de intentar identificar a hablantes y el tratamiento de cualquier dato de voz como dato potencialmente identificable.
10. Mantener cada recurso etiquetado `external-evaluation-only`; no permitir que alimente paquetes propios, entrenamiento comercial, producto o corpus literario sin una revisión y autorización separadas.

## 3. Campos mínimos propuestos para DTO externo

- `schemaVersion`, `datasetId`, `datasetName`, `release`, `datasetLocale`, `baseLanguage`, `variantTag`.
- `sourceReference`, `sourceRetrievedAt`, `sourceTermsReference`, `licenseId`, `licenseEvidenceReference`, `textWaiverEvidenceReference`.
- `mediaFormat`, `transcriptFormat`, `mediaSha256`, `mediaByteLength`, `transcriptSha256`, `transcriptByteLength`.
- `clipCount`, `transcriptRowCount`, `matchedPairCount`, `missingMediaCount`, `orphanMediaCount`, `duplicateMediaCount`, `duplicateTextCount`.
- `partition`, `speakerLeakageCheck`, `promptLeakageCheck`, `transcriptReviewStatus`, `privacyReviewReference`.
- `usageClass = external-evaluation-only`; no propiedad de Área 1 ni `READY_OFFLINE` propio.

Los nombres son propuesta para discusión, no un contrato existente ni un cambio del manifiesto LNG-003D.

## 4. Condiciones de aceptación de Área 3

Área 3 solo evaluará la ruta cuando reciba:
- DTO versionado y completo;
- fichas oficiales y términos de cada dataset;
- hashes verificados por Área 1 desde bytes descargados;
- reporte de integridad MP3↔TSV;
- locales/variantes revisados;
- separación por voz y texto sin fugas;
- privacidad revisada y datos demográficos excluidos;
- evidencia de transcripción de referencia y revisión lingüística.

El resultado de Área 3 será una decisión de admisión **para evaluación externa de voz**, nunca adquisición de corpus literario ni cierre de G-DATA-30.

## 5. Estado

- Solicitud creada: sí.
- Aprobación de Área 1: pendiente.
- Ruta externa implementada: no verificado.
- Descargas Common Voice realizadas: 0.
- Recursos Common Voice recibidos: 0.
- Paquetes propios READY_OFFLINE: 0/30.
- G-DATA-30: bloqueada.

## Addendum — restricción de re-hosting y estado de términos

La revisión de fichas individuales Common Voice 27.0 confirma la condición de no intentar identificar hablantes y no re-host/re-share el dataset (ejemplos revisados: Adja, Dameli, Dhatki, Fang, Loarki, Torwali). Por tanto, se corrige el punto 3 de la solicitud original: **no crear un espejo, almacenamiento compartido, repositorio ni distribución interna de los paquetes Common Voice**. No usar el intake propio. Antes de cualquier procesamiento, Área 1 debe obtener/archivar aclaración escrita del steward sobre el acceso permitido para evaluación y los términos exactos del locale. Solo si se permite expresamente, evaluar en entorno privado y restringido, sin redistribución y con retención/eliminación acorde con los términos. Si no hay aclaración, marcar `blocked-terms-review`.

El DTO propuesto debe incluir `redistributionAllowed`, `rehHostingAllowed`, `localProcessingAllowed`, `retentionPolicyReference` y `stewardClarificationReference`; no inferirlos de CC0. Los campos y la ruta siguen siendo una propuesta pendiente, no implementación ni autorización.

## Rectificación de solicitud — términos oficiales MDC consultados

Se corrige el addendum anterior que exigía aclaración escrita del steward como condición general previa. Los términos oficiales de Common Voice ya autorizan el uso computacional bajo CC0, mientras exigen acceso de terceros exclusivamente por Mozilla Data Collective, no mirror/re-share y no identificación de hablantes. Por tanto, no se requiere pedir una excepción general para el uso computacional ordinario si se siguen los términos vigentes. La solicitud a Área 1 queda limitada a diseñar un flujo local y controlado que **no almacene ni publique un espejo** y no utilice `own-language-packs`; el acceso/descarga se realiza directamente desde MDC por la persona autorizada, y el flujo registra únicamente metadatos no sensibles, evidencia de términos y resultados agregados permitidos. Verificar cada ficha específica por si declara licencia distinta.

## LNG-011C.2 — conciliación de locales v27.0

La auditoría `docs/AUDITORIA_COMMON_VOICE_27_0_LOCALES_30_IDIOMAS.md` identifica catálogo Scripted Speech 27.0 para los 30 idiomas base. Se solicita a Área 1:

1. Confirmar si el alcance del paquete noruego debe incluir `nb-NO` y `nn-NO`, ya que el manifiesto actual declara `no` y `no-NO`.
2. Confirmar cómo se representan los locales chinos `zh-CN`, `zh-HK`, `zh-TW` en el DTO y si hay mapeo válido a tags de escritura/región; no inferirlo desde el nombre.
3. Proponer, si procede, un DTO agregado `external-evaluation-only` para voz que no persista ni replique el dataset, no use `own-language-packs` y respete el acceso directo por MDC.

No se solicita ni se autoriza descarga, espejo, redistribución o procesamiento nuevo mediante esta nota. La ruta externa no se presume implementada. La presencia en catálogo no suma recursos ni variantes aceptadas.
