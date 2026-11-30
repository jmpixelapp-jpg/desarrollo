# Auditoría de lagunas de contexto narrativo

**Versión:** 0.1.0  
**Estado:** auditoría de dependencias explícitamente anotadas; integración upstream pendiente.

## Propósito

Comprobar si una fuente narrativa ha marcado información necesaria para comprender un pasaje como disponible antes, introducida después, ausente, intencionalmente retenida o desconocida. No intenta decidir por sí misma qué necesita saber el lector.

## Contrato de entrada

Cada dependencia incluye:
- `dependencyId`, `sceneId` y `requiredInformationId` estables.
- `requirementKind`: identity, background, motivation, cause, time, place, object u other.
- `state`: available-before, introduced-later, missing, intentionally-withheld o unknown.
- `status`: supported o ambiguous.
- `dependentEvidence`: fragmento exacto cuyo contexto se evalúa.
- `prerequisiteEvidence`: fragmento exacto donde se presenta la información, obligatorio para available-before e introduced-later.

La fuente upstream debe determinar estas relaciones y aportar los IDs. Este módulo valida y audita; no descubre dependencias semánticas.

## Señales

| Señal | Interpretación |
|---|---|
| required-context-marked-missing | La fuente anotó explícitamente que el requisito no está disponible en el alcance evaluado. |
| context-introduced-after-dependent-passage | La evidencia de la información aparece después del pasaje que la necesita. Puede ser revelación deliberada. |
| context-intentionally-withheld | La fuente marca una retención intencional; se informa separadamente y no se considera error. |

El estado unknown se cuenta, pero no genera una señal de ausencia. available-before se valida cronológicamente y no genera alerta.

## Validación

Máximo 10.000 dependencias y 2.000.000 unidades UTF-16. Valida IDs, enumeraciones, estado, snapshot, revisión, rangos y excerpt literal. Comprueba que la evidencia previa termine antes del pasaje dependiente y que la evidencia posterior comience después. Excluye entradas ambiguas, rechaza duplicados, ordena resultados y congela el informe.

## Límites

- Una marca missing no prueba que el dato esté ausente en el libro completo: depende del alcance de la fuente.
- Una presentación posterior puede ser suspense, misterio, sorpresa, flashback o narración no lineal, no necesariamente un defecto.
- intentionally-withheld no equivale a información faltante.
- unknown nunca se interpreta como missing.
- No se infieren causalidad, identidad, motivación, conocimiento del lector ni comprensión semántica.
- No modifica el manuscrito y solo se ejecuta por solicitud explícita del usuario.

## Integración pendiente

Carpeta 2 debe exportar dependencias de contexto tipadas, con IDs estables, clasificación de estado y evidencias exactas del pasaje dependiente y de la información requerida. Hasta entonces, este módulo no representa una capacidad end-to-end ni se anuncia en el adaptador público.
