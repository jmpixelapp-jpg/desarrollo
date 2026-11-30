# Paquete de análisis literario — Carpeta 3

Paquete TypeScript autónomo para análisis literario, continuidad y evaluación. Sigue el contrato común `CONTRATO_INTEGRACION.md` v1.0.0.

## Estado actual

Capacidades iniciales: `text-quality`, un conjunto acotado de reglas deterministas y experimentales de puntuación, concordancia nominal y concordancia sujeto-verbo con evidencia UTF-16 y retención limitada de candidatos, y `style-metrics`, un informe descriptivo de recuentos y distribución de longitud de oraciones. No es todavía un corrector ortográfico/gramatical completo ni un auditor de trama.

## Desarrollo

Requiere Node.js 22.13 o superior y TypeScript 5.9 como herramienta de desarrollo.

```sh
npm install
npm run typecheck
npm run build
npm test
```

## Uso desde el paquete

El anfitrión debe invocar expresamente `analyzeTextQuality(input)` o `analyzeStyleMetrics(input)` para una solicitud concreta. El paquete no inicia análisis por sí mismo, no lee archivos, no persiste resultados y no modifica manuscritos.

El módulo `finding-taxonomy` exporta `createEditorialFinding(snapshot, input)` y vocabularios versionados para normalizar hallazgos. Valida identidad de proyecto/documento/revisión, offsets UTF-16 y coincidencia literal de la evidencia. Es una utilidad de construcción/validación, no una operación anunciada por el adaptador; no modifica el manuscrito ni aplica recomendaciones. Su validación ejecutable sigue pendiente.

Consulte:

- [Auditoría del motor existente](docs/AUDITORIA_DEL_MOTOR_EXISTENTE.md)
- [Diseño de text-quality](docs/ANALISIS_TEXT_QUALITY.md)
- [Diseño de métricas de estilo](docs/ANALISIS_STYLE_METRICS.md)
- [Taxonomía de hallazgos](docs/TAXONOMIA_HALLAZGOS.md)
- [Contrato de integración](CONTRATO_INTEGRACION.md)


## Integración con Inteligencia Narrativa (Carpeta 2)

`adaptNarrativeEntityMentions(input)` consume la salida serializada de `discoverEntityMentions` de Carpeta 2 y la adapta a `analyzeNarrativeEntityRecurrence`. Valida proyecto, documento, revisión, procedencia y evidencia UTF-16; excluye menciones ambiguas y conserva advertencias/omisiones upstream. No vuelve a extraer entidades ni confirma identidades. Consulte `docs/ADAPTADOR_MENCIONES_ENTIDADES_CARPETA_2.md`.

Esta es la primera integración parcial entre productores y consumidores. No equivale a integrar el grafo narrativo completo ni a validar el paquete de Carpeta 2. La suite nueva debe confirmarse en CI.
