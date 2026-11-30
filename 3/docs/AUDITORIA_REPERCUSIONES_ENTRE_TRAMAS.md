# Auditoría de repercusiones entre líneas narrativas

**Versión:** 0.2.0  
**Estado:** módulo implementado; integración con la fuente común de anotaciones pendiente.

## Objetivo
Analizar cómo un acontecimiento de una línea narrativa repercute explícitamente en otra: avanzar una subtrama, complicar un objetivo, bloquear una resolución, reformular el sentido de un misterio, habilitar un acontecimiento o producir ecos entre tramas.

No duplica la identificación ni la evaluación interna de subtramas. Consume eventos ya anotados y vínculos explícitos entre ellos.

## Entrada
- Eventos con ID, línea narrativa, cronología, tipo, estado y evidencia.
- Vínculos con evento de origen y destino, líneas de origen/destino, línea temporal, tipo de repercusión, relación directa/indirecta, personajes afectados, estado y evidencia.

Cada enlace debe conectar eventos existentes de líneas narrativas diferentes, dentro de la misma cronología, con el evento de origen anterior al destino. Los enlaces ambiguos y eventos ambiguos se excluyen.

## Salida
- Recuento de eventos, líneas y enlaces.
- Impactos entrantes/salientes por línea narrativa.
- Identificación de líneas conectadas.
- Clasificación de avances, complicaciones, bloqueos, reformulaciones, resoluciones y ecos.
- Personajes afectados por las conexiones.
- Señales para referencias ausentes, discordancia entre IDs de evento y línea, cronologías incompatibles, empate cronológico indeterminado, vínculos no cruzados, clases no clasificadas y eventos sin enlace dentro de líneas participantes.

## Validaciones y límites
Hasta 10.000 eventos y enlaces combinados y 2.000.000 unidades UTF-16. Se valida identidad del proyecto/documento/revisión, evidencia literal exacta, IDs, enums, duplicados, listas de personajes y cronología. Los resultados se congelan y el manuscrito no se modifica.

## Interpretación responsable
Un evento sin enlace en los datos no demuestra que carezca de repercusiones; puede faltar anotación o no ser pertinente al foco. La señal de evento sin enlace solo se emite dentro de una línea que sí participa en conexiones cruzadas. Un vínculo anotado no prueba causalidad real ni intención autoral. No se juzga que todas las subtramas deban cruzarse entre sí. La operación se ejecuta únicamente a petición explícita del usuario.


## Empates cronológicos — 2026-11-30

Si los eventos de origen y destino comparten `chronologyOrder`, el vínculo no se incorpora a los recuentos de repercusión y genera `impact-events-chronology-unordered`. No se clasifica como inversión temporal. La señal `impact-source-not-chronologically-earlier` queda reservada para el caso en que el origen tenga un orden estrictamente posterior al destino. El empate representa falta de precedencia demostrable, no contradicción narrativa.
