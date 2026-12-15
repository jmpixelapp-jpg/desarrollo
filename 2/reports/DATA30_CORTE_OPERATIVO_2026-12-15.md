# DATA-30 — corte operativo verificado (15 de diciembre de 2026)

**Ámbito:** exclusivamente `2/`.  
**Rama inspeccionada:** `main`.  
**HEAD inspeccionado:** `68c1cbf5aff2fee25473e8ca01269622b290baa3`.  
**Fecha del corte:** 2026-12-15.

## Validación del HEAD actual

Los dos workflows asociados al HEAD actual finalizaron `completed / success`:

- [Área 2–3, run 49520760193](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49520760193): build/typecheck de Área 2, auditoría de unión de corpus externo para 30 idiomas, preparación/auditoría del intake privado, auditoría de calidad del corpus escrito, suite completa de Área 2, auditoría del corpus QA asistido por IA 30/97 y pruebas de integración 2→3.
- [Integración transversal, run 49520760213](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49520760213): builds independientes de Áreas 1, 2 y 3; auditoría de paquetes de idiomas; verificación de muestras originales base; ingesta de recursos locales; suites de las tres áreas y pruebas transversales.

Estos resultados validan compilación, pruebas y contratos de integración en el HEAD citado. No equivalen a un entrenamiento neuronal nuevo ni a la certificación de calidad lingüística nativa.

## Último entrenamiento público neuronal localizado

La ejecución de adquisición y entrenamiento MASSIVE 1.1 del [run 49487221431](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49487221431) finalizó correctamente en el commit `872cdfe005a207aab53afd02aa113ac70fbfefc1`:

- Fuente pública: Amazon MASSIVE 1.1, CC BY 4.0, con atribución a FitzGerald et al. (ACL 2023).
- Registros adquiridos: 479.109; train: 333.906; validation: 58.957; test reservado: 86.246.
- Cobertura de esa fuente: 29 locales exactos y 28 idiomas base. Checo (`cs`) y ucraniano (`uk`) no están presentes en MASSIVE.
- Cabeza neuronal auxiliar de intención: accuracy de test 43,4385 %, macro-F1 0,39302 y cross-entropy 2,18724.
- La cabeza de presencia de tipos de slot es una tarea multilabel auxiliar; no extrae spans.
- El staging privado se eliminó al finalizar. El test reservado no se usó para optimización según el recibo.

El run 49487221431 corresponde al commit indicado arriba, no al HEAD posterior `68c1cbf`. Sus métricas se conservan como evidencia del entrenamiento y no se atribuyen a una ejecución en el HEAD actual.

## Brechas que siguen abiertas

1. **No existe evidencia de entrenamiento externo completo en 30/30 idiomas y 97/97 variantes.** La cobertura MASSIVE es 28 idiomas/29 locales; no se extrapola a los objetivos ausentes.
2. La auditoría de corpus QA 30/97 no transforma automáticamente textos asistidos por IA en datos humanos ni en evaluación gold.
3. Las métricas de clasificación MASSIVE no prueban comprensión narrativa, razonamiento general, traducción ni generación de calidad.
4. La evidencia de adquisición, preparación y uso en entrenamiento debe mantenerse separada por dataset, split, locale/tag, licencia y SHA-256.
5. Deben priorizarse fuentes adicionales con licencia compatible para `cs` y `uk`, y fuentes complementarias para los idiomas con menor rendimiento observado en MASSIVE (ta, hi, ar y ur), sin contaminar validation/test.

## Siguiente tanda de máximo impacto

- Incorporar al feed neuronal únicamente datasets cuya política, licencia, hash, idioma/tag y particiones hayan sido validados.
- Extender adquisición pública sin credenciales a idiomas no cubiertos por MASSIVE, con especial atención a checo y ucraniano.
- Entrenar y evaluar con los mismos splits reservados, semillas y métricas antes/después; publicar recibos por idioma y locale exacto.
- Repetir el entrenamiento autoregresivo y BPE con checkpoints privados reanudables; no declarar mejora si la evaluación independiente no la demuestra.
- Mantener el gate de finalización abierto hasta que exista evidencia verificable de cobertura y evaluación de los 30 idiomas y 97 variantes.

**Conclusión del corte:** el HEAD actual pasa sus workflows de build, tests e integración; hay evidencia de entrenamiento neuronal real en 28 idiomas/29 locales para una tarea auxiliar. DATA-30 no se declara terminado y la cobertura 30/97 sigue sin estar demostrada.
