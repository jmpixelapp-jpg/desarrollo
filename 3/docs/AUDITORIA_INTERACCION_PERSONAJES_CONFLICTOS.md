# Auditoría de interacción entre personajes y conflictos

**Versión:** 0.1.0  
**Estado:** módulo implementado; integración con fuentes upstream pendiente.

## Propósito
Cruza los conflictos y sus participantes, previamente identificados, con las interacciones de cada personaje durante esos conflictos. Complementa la auditoría de conflictos y la auditoría de relaciones sin volver a descubrir conflictos, participantes, diálogos, acciones ni vínculos.

## Entradas
- Eventos de conflicto: ID estable, conflicto, cronología, tipo de evento, participantes anotados, estado y evidencia exacta.
- Interacciones: personaje que interviene, personaje relacionado opcional, evento al que pertenece, tipo de intervención (iniciar, escalar, obstaculizar, confrontar, negociar, cooperar, traicionar, apoyar, retirarse, mediar, resolver o resultar afectado), efecto anotado y relación estable opcional.

## Métricas y señales
Resume por conflicto, línea temporal y personaje sus intervenciones, otros personajes afectados y relaciones vinculadas. Señala participantes sin interacción registrada, eventos sin interacción, actores no declarados como participantes, referencias a eventos inexistentes, interacciones posteriores a una resolución, cambios de relación sin ID estable e interacciones anotadas sin impacto explícito.

Estas señales no prueban pasividad, incoherencia ni causalidad. Puede haber intervención indirecta, colectiva, fuera de escena o limitada por la perspectiva narrativa. Un cambio posterior a una resolución puede pertenecer a una secuela o reapertura no representada; requiere revisión humana.

## Validación y límites
Máximo combinado de 10.000 elementos y 2.000.000 unidades UTF-16. Valida snapshot/revisión, evidencia exacta, IDs, participantes únicos, enums, cronología y referencias entre eventos. Excluye elementos ambiguos y devuelve estructuras congeladas.

No modifica el manuscrito. La integración debe reutilizar los IDs y participantes extraídos por Carpeta 2 y el anfitrión; no crear extracción paralela.
