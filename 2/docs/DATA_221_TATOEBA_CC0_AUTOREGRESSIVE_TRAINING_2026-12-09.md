# DATA-221 — entrenamiento autoregresivo con Tatoeba CC0 verificado

**Fecha:** 2026-12-09  
**Área:** 2 — DATA-30 / motor neuronal propio  
**Workflow:** https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48283144413  
**Estado:** adquisición y entrenamiento con corpus externo completados; corrección adicional de limpieza privada en CI.

## Problema y corrección

El smoke workflow anterior entrenaba solo con DATA-77. El flujo ahora descarga el snapshot oficial Tatoeba CC0 2026-12-08, valida su SHA-256 93b98ffd37a3cf122fc7737831bea294c0f0bcee0339ad202a9fb5f43634596f, los 86.954 registros CC0-1.0, los 20 idiomas y los límites de privacidad, y pasa el JSONL preparado y el recibo al entrenador.

## Entrenamiento real verificado

- Documentos de entrenamiento totales: **87.411**.
- Escritos propios DATA-77: **457**.
- Frases externas Tatoeba CC0: **86.954**, en **20 idiomas**.
- Calibración: 187 documentos propios; evaluación reservada: 5.000 muestras propias.
- Tatoeba solo se usa en train; no entra en calibration ni test.
- 30/30 comprobaciones mecánicas de generación por idioma base.
- humanGold=false y productionEligible=false; la generación no demuestra fluidez ni comprensión.

### Métricas de evaluación reservada DATA-77

| Métrica | Modelo con Tatoeba |
|---|---:|
| Cross-entropy | 4,17535 |
| Perplexity | 65,0624 |
| Exactitud siguiente carácter | 16,70 % |
| Muestras | 5.000 |
| Targets desconocidos | 152 |

La comparación con el smoke DATA-77-only anterior (cross-entropy 4,16280; perplexity 64,2510; exactitud 16,70 %) **no muestra mejora** en este holdout. Los dos flujos seleccionaron candidatos distintos tras calibración; por tanto, no se atribuye causalidad ni ganancia al corpus Tatoeba. El siguiente experimento debe comparar ambos modelos con configuración, vocabulario y semilla controlados, y medir resultados por idioma/tag.

## Seguridad del staging

La primera ejecución confirmó adquisición y entrenamiento, pero el paso de limpieza eliminó el directorio de checkpoint sin incluir el staging Tatoeba. Aunque GitHub-hosted runner es efímero, se corrigió el workflow para eliminar explícitamente ambos directorios incluso si un paso anterior falla. La nueva ejecución debe validar esta limpieza.

## Naturaleza de los datos y límites

- DATA-77: escritos originales del proyecto.
- Tatoeba: frases de terceros CC0-1.0, entrenamiento auxiliar solamente.
- Tatoeba no se incorpora al inventario DATA-30 de escritos originales.
- Tatoeba cubre 20 idiomas base; los otros 10 continúan sin frases Tatoeba en este feed.
- No se afirma comprensión narrativa, validación humana ni elegibilidad de producción.

## Próximos pasos

1. Confirmar CI de limpieza y repetibilidad del entrenamiento.
2. Añadir corpus PD/CC0 para los 10 idiomas base no cubiertos por Tatoeba.
3. Incorporar obras Wikisource con revisión de derechos por obra, sin usarlas en evaluación.
4. Comparar candidatos con presupuesto de vocabulario, semilla y holdout fijos; publicar métricas macro y por tag.
