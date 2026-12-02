# Revisión de evolución de denominaciones — COMPRENSIÓN-30

Fecha: 2026-12-02

## API

`reviewNarrativeDenominationTransitions({ audit, work, continuity, snapshots, bindings, decisions })`

Registra decisiones explícitas sobre dos denominaciones anotadas en documentos distintos. Los bindings conectan los entityId upstream con personajes aislados del contexto de obra. La continuidad revisada debe situar ambos personajes en el mismo grupo.

## Decisiones admitidas

- `stable-alias`: las dos formas se consideran alias estables.
- `name-change`: se declara un cambio de nombre.
- `title-change`: se declara una evolución de título.
- `role-change`: se declara una evolución de rol.
- `distinct-denominations`: se declaran denominaciones distintas sin equivalencia.
- `undetermined`: no hay base suficiente para decidir.

Las cinco decisiones concluyentes requieren evidencia `supported` en ambos extremos y un grupo con estado `reviewed-continuity`. Las anotaciones ambiguas y los grupos no revisados solo admiten `undetermined`.

## Integridad y cautelas

- Se valida cada evidencia contra el snapshot exacto.
- Se exige orden documental ascendente según el orden de snapshots recibido.
- Se exige binding explícito de ambos entityId.
- Se rechazan pares duplicados y decisiones sin justificación.
- `decisionSource: human` es una declaración del productor; no autentica la identidad del revisor.
- Las decisiones no modifican el texto, no fusionan personajes y no alteran el informe de continuidad.
- El orden documental no representa cronología real si el orden de lectura no fue establecido externamente.

## Pruebas

Siete grupos de pruebas sintéticas originales: transición de título; decisión indeterminada; rechazo de fuente no humana; orden incorrecto; evidencia ambigua; personajes en grupos separados; evidencia modificada.

Los fixtures no son corpus auténtico ni validación lingüística humana.

## Validación pendiente

No se han ejecutado build, typecheck ni pruebas. La comprensión validada por humanos permanece en 0/30 idiomas.