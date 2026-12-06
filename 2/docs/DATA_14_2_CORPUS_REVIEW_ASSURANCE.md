> **ACLARACIÓN NORMATIVA DATA-189 — 2026-12-06:** la atestación Ed25519 autentica quién firmó un payload y qué declaración aceptó; no certifica calidad lingüística. La evaluación lingüística (idioma, variante, naturalidad, coherencia y calidad) la realiza el asistente de IA conforme a DATA-189, sin requisito de revisión humana/nativa. Las firmas y revisiones administrativas que se conserven deben referirse explícitamente a autoría, titularidad, derechos, consentimiento o privacidad, no a una aprobación lingüística. El estado `resource.review.status` y los requisitos de revisores de esta versión son un contrato legado pendiente de migración; no los presentes como gate lingüístico vigente.

# DATA-14.2 — Garantía de revisión en la ingesta de corpus JSONL

**Área:** 2 — adquisición de datos originales  
**Versión:** 0.12.56  
**Fecha:** 2026-12-01

## Hallazgo

El formato de corpus JSONL incluye `resource.review.status`, referencias de revisores y referencias documentales. El importador comprobaba estructura y preservaba `pending/approved/rejected`, pero la marca `approved` seguía siendo una declaración aportada por el llamador. La existencia de una referencia textual no autentica al revisor, y un hash del recurso no autentica la identidad del autor.

## Cambio

Cada `SourceCorpusJsonlIngestionResult` ahora contiene:

```ts
reviewAssurance: "caller-attested-not-authenticated";
```

La señal es independiente de `resourceReviewStatus`: el manifiesto puede mantener `approved` como declaración, pero el recibo indica que el importador no ha autenticado sus referencias o firmas. La advertencia deja de sugerir que el estado aprobado por sí mismo es verificación humana. `gateEffect` permanece `none`.

## Prueba añadida

Se entrega un recurso con dos revisores declarados y estado `approved`. La prueba comprueba que:
- el estado declarado queda preservado;
- `reviewAssurance` sigue siendo `caller-attested-not-authenticated`;
- se conserva `gateEffect: none`;
- la advertencia informa que las referencias no se autentican;
- los textos de los documentos no aparecen en los recibos.

## Estado del mecanismo criptográfico

La primitiva Ed25519 de `source-acquisition-batch` ya está conectada al importador JSONL mediante `createSourceCorpusJsonlAttestationPayload`, `signSourceCorpusJsonlResource` e `ingestVerifiedSourceCorpusJsonlResource`. La nueva ruta vuelve a calcular el hash de los bytes originales, vincula el manifiesto y el recurso al payload firmado y verifica al creador y a todos los revisores contra un trust store público separado. La ruta ordinaria de este documento sigue siendo deliberadamente `caller-attested-not-authenticated`; solo la API firmada emite `first-party-ed25519-signatures-verified`.

## Siguiente tarea

Ejecutar la CLI de 30 paquetes con un trust store público controlado por el proyecto y sobres de atestación reales fuera del repositorio; recibir originales propios, completar la revisión humana y validar cobertura por idioma y variante. Las claves privadas permanecen fuera de Git. No marcar datos de prueba como corpus humano.

**Puertas:** G-DATA-30 = 0/30; G-EXTRACT-30 = 0/30. Interpretación BLOQUEADA.


La integración de API y CLI queda documentada en [DATA-14.3 — Ingesta de corpus JSONL con revisión autenticada](DATA_14_3_SIGNED_JSONL_INTAKE_0.1.0.md). La CLI no cuenta las aprobaciones declaradas como aprobadas si faltan firmas verificadas.


## DATA-14.4 — verificación antes de extraer el corpus (2026-12-01)

La siguiente mejora separa la validación del sobre de entrada de la extracción documental. La ruta firmada primero valida manifiesto, idioma, bytes, longitud, SHA-256, equivalencia UTF-8, variantes y titularidad sin parsear líneas; después verifica al creador y a todos los revisores esperados contra el trust store; solo entonces ejecuta la extracción completa. La vía sin firmas continúa marcada como `caller-attested-not-authenticated`.

La prueba usa una firma de revisor ausente junto con un límite de extracción inválido: debe fallar por la atestación antes de llegar al límite. Se prevé paquete 0.12.56; la CI de esta iteración debe confirmarse. El cambio no añade corpus, no abre `gateEffect` y no promueve pruebas sintéticas a datos reales. G-DATA-30 = 0/30, G-EXTRACT-30 = 0/30; interpretación BLOQUEADA.
