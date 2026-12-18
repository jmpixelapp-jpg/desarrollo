# DATA-211 — Evidencia narrativa por distancia entre capítulos y confianza de anclas

Fecha: 18-12-2026

## Cambio implementado en Área 2

Esta ampliación profundiza el baseline de recuperación narrativa existente, sin reemplazarlo ni presentarlo como comprensión neuronal.

1. **Ponderación según incertidumbre de las anclas.** Las señales `supported`, `candidate` y `ambiguous` ya no reciben el mismo impulso de ranking. El factor relativo de confianza es 1,0, 0,5 y 0,25, respectivamente; el impulso total continúa limitado por el máximo configurado. La traza conserva la fuente y el estado originales. Una ancla candidata o ambigua nunca se convierte por ranking en una correferencia confirmada.
2. **Evaluación explícita de dependencias entre documentos.** Cada pregunta con evidencia se agrupa por la posición de sus documentos en la secuencia narrativa: `single-document`, `adjacent-documents` o `long-range-documents`. Una brecha de dos o más índices de documento identifica evidencia separada por al menos un documento intermedio.
3. **Desglose por tarea.** El reporte añade recall@1, recall@3, recall@5 y MRR por tarea, además de los desgloses existentes por idioma, variante e interpretación explícita/inferida.
4. **Resumen cruzado.** Se exponen el número de preguntas con evidencia multidocumento, su recall@5 y su MRR, de forma que un buen resultado local no pueda ocultar fallos de recuperación entre capítulos.

## Validación incluida

Las pruebas automatizadas añaden dos regresiones:

- Para una misma oración, una ancla `supported` debe impulsar más que una `candidate`, y esta más que una `ambiguous`, manteniendo el estado trazable.
- Una colección de historias fixture separa evidencia de capítulos adyacentes y evidencia con un capítulo intermedio; el evaluador debe informar ambas bandas y el desglose por tarea.

Los fixtures son sintéticos y solo prueban comportamiento del software. No se contabilizan como corpus, etiquetas gold, entrenamiento ni rendimiento lingüístico.

## Estado de ejecución y límites

- Implementado: sí, en el ranking y el evaluador de Área 2.
- Pruebas añadidas: sí.
- Ejecución local en este entorno: no disponible; el entorno de trabajo no pudo resolver `github.com` para clonar el repositorio. La validación ejecutable pendiente es CI de la rama/PR.
- Corpus humano revisado añadido: ninguno.
- Feed supervisado nuevo: ninguno; el contrato DATA-200/201 sigue siendo la vía válida para etiquetas revisadas.
- Entrenamiento narrativo ejecutado por este cambio: no.
- Checkpoint generado: no.
- Mejora neuronal o comprensión demostrada: no declarada.

## Próxima integración técnica

Usar estos desgloses como diagnósticos para seleccionar negativos difíciles de entrenamiento del recuperador neuronal: errores por tarea, distancia narrativa e interpretación de evidencia. La optimización solo debe consumir registros `train` revisados; `calibration` selecciona configuración y `test` permanece reservado para evaluación final. La limitación del baseline léxico se mantiene explícita hasta que un modelo entrenado supere la comparación independiente en historias no vistas.
