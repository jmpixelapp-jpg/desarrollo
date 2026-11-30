# Auditoría de preparación y resolución narrativa

**Versión:** 0.2.0  
**Estado:** consumidor de beats narrativos anotados; integración upstream pendiente.

## Propósito

Auditar relaciones explícitas entre preparación (setup), revelación o consecuencia (payoff), promesas, misterios y líneas narrativas. El objetivo es ayudar a revisar si un desenlace tiene preparación reconocida y si una preparación declarada como pendiente recibió un payoff, sin imponer fórmulas narrativas.

## Entrada

Cada beat contiene:
- `beatId`, `threadId`, `beatKind` (setup/payoff), `status` y evidencia exacta.
- Los setups requieren `setupResolutionState`: awaiting-payoff, resolved, ongoing, intentionally-open o unknown.
- Los payoffs requieren `preparationAssessment`: prepared, unprepared, intentional-surprise o unknown.
- Un payoff puede incluir `linkedSetupId` para vincularlo a un setup concreto y `resolutionQuality`: complete, partial, reframes-setup o unknown.

La fuente asigna identidades y valoraciones. No se infieren setups, pistas, promesas ni equivalencias semánticas a partir del texto.

## Señales

- `payoff-marked-without-preparation`: la fuente marcó el payoff como unprepared.
- `payoff-precedes-linked-setup`: el setup enlazado aparece después en el orden textual. Puede ser flashback o narración no lineal.
- `setup-awaiting-payoff`: la fuente declaró que el setup espera payoff y no hay uno enlazado en la entrada.
- `payoff-only-partially-resolves-setup`: la fuente calificó explícitamente la resolución como parcial.
- `payoff-linked-setup-outside-thread`: el payoff apunta a un setup respaldado que pertenece a otro hilo; se informa el enlace inconsistente sin reasignar ni fusionar hilos.

Los conteos conservan por separado payoffs preparados, sorpresas intencionales, preparación desconocida, setups resueltos, en curso, intencionalmente abiertos y desconocidos.

## Validación

Máximo 10.000 beats y 2.000.000 unidades UTF-16. Valida snapshot/revisión, offsets y excerpt exacto, IDs, enums, campos obligatorios, duplicados y enlaces dentro del mismo hilo. Excluye beats ambiguos. Salida ordenada e inmutable. No modifica el manuscrito.

## Límites interpretativos

Una sorpresa intencional no se clasifica como error. Un payoff marcado como no preparado puede tener indicios sutiles que la fuente no reconoció. Un setup posterior puede formar parte de un flashback. Un hilo ongoing o intentionally-open no equivale a cabo suelto. La ausencia de payoff en una entrada parcial no demuestra abandono. La clasificación depende del alcance y la calidad de la fuente upstream.

## Integración pendiente

Carpeta 2 debe aportar beats narrativos, IDs de hilo, vínculos explícitos setup/payoff y evaluaciones tipadas con evidencia. Este módulo no crea una nueva extracción primaria ni una capability end-to-end del adaptador. Solo se ejecuta por petición explícita del usuario.
