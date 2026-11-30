# Auditoría de agencia narrativa y participación de personajes

**Versión:** 0.1.0  
**Estado:** módulo local implementado; integración con fuentes upstream pendiente.

## Propósito y límites

Complementa las auditorías separadas de motivaciones, acciones, consecuencias, desarrollo de rasgos y relaciones. Examina la participación funcional del personaje en la trama mediante eventos ya identificados y enlaces tipados aportados por la fuente. No vuelve a extraer acciones, motivaciones, relaciones ni consecuencias.

## Datos de entrada

Cada evento contiene personaje, papel narrativo, cronología, tipo (decisión, acción, negativa, sacrificio, iniciativa, reacción, consecuencia, punto de giro, resultado de objetivo o transformación), enlace de agencia, expectativa explícita, entidades relacionadas, estado y evidencia exacta. La cobertura debe declararse completa o parcial.

## Métricas y señales

Resume decisiones, acciones, iniciativas, reacciones, sacrificios, puntos de giro, consecuencias, transformaciones, resultados de objetivos, impactos anotados y entidades relacionadas.

- `expected-character-agency-not-observed`: solo con cobertura completa y expectativa explícita.
- `character-actions-without-explicit-narrative-impact`: tres o más acciones anotadas sin impacto explícito.
- `character-consequence-without-prior-action`: consecuencia sin acción previa anotada del personaje.
- `character-role-has-no-decision-or-initiative`: protagonista/antagonista con al menos tres eventos, pero sin decisión o iniciativa anotada.

Son indicadores para revisión, no defectos demostrados. La agencia puede ser indirecta, colectiva, reactiva o deliberadamente restringida. Las etiquetas no prueban causalidad.

## Seguridad de datos y validación

Máximo 10.000 eventos y 2.000.000 unidades UTF-16. Valida snapshot, evidencia exacta, IDs únicos, cronología por personaje y línea temporal, enums, rol consistente y entidades relacionadas. Excluye eventos ambiguos y congela resultados.

No modifica el manuscrito. Solo debe ejecutarse por petición explícita del usuario. La integración real requiere mapeo de los identificadores y eventos existentes de Carpeta 2 y del anfitrión.
