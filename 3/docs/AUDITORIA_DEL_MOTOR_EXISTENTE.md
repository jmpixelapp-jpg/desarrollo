# Auditoría de capacidades existentes — dominio de Carpeta 3

**Fecha:** 2026-11-29  
**Rama inspeccionada:** `main`  
**Alcance:** lectura del paquete anfitrión `base de datos/Motor-Literario/typescript/src/`.  
**Restricción:** esta auditoría no modifica el motor anfitrión.

## Resultado ejecutivo

El motor anfitrión ya contiene una base sustancial de análisis literario y continuidad. Por tanto, Carpeta 3 no debe reconstruir a ciegas sus analizadores ni copiar sus implementaciones. El paquete autónomo debe avanzar en capacidades delimitadas, contratos públicos, pruebas y composición, y señalar con precisión qué funciones ya existen y qué cobertura falta.

## Módulos inspeccionados

| Módulo | Capacidad observada | Límite observado / criterio para Carpeta 3 |
|---|---|---|
| `proofreading.ts` | Reglas deterministas para palabras repetidas, espacios antes/después de puntuación, espacios dobles e inicio en minúscula. Produce diagnósticos con offsets y reemplazos opcionales. | Primera capa pequeña; no equivale a corrección ortográfica/gramatical completa ni análisis contextual multilingüe. No duplicar sin ampliar cobertura y pruebas. |
| `literary-analysis.ts` | Métricas, repetición, voz, diálogo, ritmo, cadencia, señales sensoriales, escenas, personajes, acontecimientos, relaciones e ideas; el archivo también contiene análisis de grafo y perfiles narrativos. | Módulo amplio; requiere inventario por exportación y pruebas antes de decidir qué extender. Las métricas descriptivas no deben presentarse como juicios estéticos. |
| `narrative-consistency.ts` | Compara afirmaciones explícitas de atributos de una misma entidad y distingue conflicto simultáneo, cambio temporal y tiempo incomparable. | Depende de afirmaciones ya extraídas; no descubre por sí mismo todos los atributos ni resuelve canon. |
| `narrative-open-thread-audit.ts` | Clasifica evidencias previamente agrupadas como apertura, desarrollo, resolución parcial, resolución o contradicción. | No descubre promesas/hilos ni prueba abandono; la ausencia de evidencia no demuestra que un hilo esté olvidado. |
| `narrative-scene-continuity-assessment.ts` | Alinea observaciones, enlaces de acontecimientos, movimientos y referencias temporales/espaciales con bloques. | Integra candidatos de otros analizadores; no vuelve a extraer acciones o fechas. |
| `narrative-structure-inference.ts` | Propone separadores ornamentales, secuencias numeradas y encabezados aislados con contexto y confianza heurística. | Candidatos de estructura, no segmentación confirmada ni clasificación definitiva de capítulos. |
| `narrative-scene-transition-inference.ts` | Propone transiciones entre bloques mediante separadores, expresiones temporales/espaciales y contraste de entidades resueltas. | Señales tentativas; ausencia de mención no demuestra desaparición ni cambio de escena. |

## Hallazgos arquitectónicos

1. El motor anfitrión tiene ya módulos específicos para revisión textual, análisis descriptivo, continuidad, consistencia y auditoría de hilos. Carpeta 3 debe integrarse por adaptadores y no importar rutas privadas del anfitrión.
2. Los analizadores narrativos dependen de datos previos y de evidencias; no deben confundirse con descubridores universales de verdad narrativa.
3. Los estados tentativos y las limitaciones son parte esencial del resultado, no metadatos opcionales que se puedan descartar.
4. La revisión de texto y la continuidad son operaciones distintas: una señal ortográfica no debe alterar el canon, y una contradicción narrativa no debe convertirse en una corrección automática.
5. El runtime anfitrión se declara TypeScript/JavaScript puro, local y sin servicios externos obligatorios. El paquete de esta carpeta sigue el mismo criterio.

## Primera decisión de implementación

Se creó una primera capacidad autónoma y acotada: `text-quality`. Reutiliza el enfoque determinista y explicable, pero define su propio contrato público de paquete y añade identidad explícita de solicitud, presupuesto de texto, límite de resultados, evidencia UTF-16 y estado parcial cuando se truncan candidatos.

Esta primera entrega no se anuncia como corrector ortográfico/gramatical completo. Es una base verificable sobre la que se añadirán analizadores separados.
