# DATA-14.2 — Garantía de revisión en la ingesta de corpus JSONL

**Área:** 2 — adquisición de datos originales  
**Versión:** 0.12.55  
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

La ruta Ed25519 propia en `source-acquisition-batch` genera y verifica firmas del creador y de cada revisor contra un trust store separado del lote. Cuenta con pruebas para firma inválida, firma ausente, claves no inscritas, revocación, proyecto distinto y roles. Sin embargo, esta ruta todavía no está conectada al importador JSONL de corpus. No se afirma que los recursos actuales de corpus estén firmados ni verificados.

## Siguiente tarea

Diseñar una envoltura de ingesta JSONL que vincule el hash de los bytes originales, el manifiesto, el estado de revisión y las referencias de firmantes al payload firmado; validar las firmas de creador y revisores contra el trust store controlado por el proyecto antes de etiquetar la revisión como autenticada. Mantener la clave privada fuera de Git. No marcar datos de prueba como corpus humano.

**Puertas:** G-DATA-30 = 0/30; G-EXTRACT-30 = 0/30. Interpretación BLOQUEADA.
