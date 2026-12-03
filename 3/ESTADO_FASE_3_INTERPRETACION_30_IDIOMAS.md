## COMPRENSIÓN-30 — primera pasada documental y ejecución por capítulos (3 de diciembre de 2026)

Se incorporó en `main` una ruta ejecutable desde el escrito original completo:

- `understandMultilingualDocument(snapshot)` compone integridad Unicode, segmentación de unidades, hipótesis de límites de cláusula, conectores, negación, modalidad, señales verbales, citas y candidatos de referencia pronominal.
- La atribución de diálogo busca verbos de habla en los 30 códigos base y conserva contexto; el hablante queda sin resolver.
- El detector pronominal aporta candidatos personales, demostrativos, relativos, posesivos, reflexivos, interrogativos e indefinidos en 30 códigos base; el antecedente permanece sin resolver.
- Los informes conservan proyecto, documento, revisión, idioma, spans UTF-16, extracto literal, límites y abstenciones. Los candidatos no se elevan automáticamente a eventos, identidades, causas o hechos.
- Se registró la operación snapshot-first `multilingual-document-understanding` en el motor y la operación `multilingual-document-understanding-batch` para procesar una lista ordenada de capítulos explícitos, con resultados individuales y agregados por idioma. El batch verifica cancelación, IDs únicos y correspondencia de cada snapshot.
- Se añadió `npm run document:understand --` para entrada por archivo o stdin y para lotes JSON de capítulos.

**Validación de Área 3:** GitHub Actions [47184446375](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47184446375), commit `9b5c24d313ab92b25d8a1f27cb68e8b5526a4c41`: TypeScript, build y **2.345/2.345 pruebas aprobadas**. **Integración transversal:** [47184446445](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47184446445), mismo commit, `success`. El flujo Área 2→3 [47184446506](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47184446506) seguía en ejecución al escribir esta entrada.

**Límite de aceptación:** esta entrega prueba el recorrido técnico de señales superficiales y el transporte por capítulo; no es todavía comprensión semántica completa, no acredita precisión nativa ni variantes regionales, y no reemplaza corpus humano/gold. Las puertas de datos reales y evaluación independiente no se modifican. Las identidades, antecedentes, agentes, hablantes, causalidad, cronología y continuidad solo pueden resolverse con evidencia/DTOs explícitos y evaluación válida.

---
# Estado de Fase 3 — Interpretación de datos originales en 30 idiomas

**Corte de auditoría:** 2026-12-02. **Estado:** analizadores en desarrollo paralelo; validación integrada pendiente de paquetes de datos de Área 2.

## Evidencia inspeccionada
- Carpeta 3 contiene analizadores y adaptadores para calidad textual, métricas de estilo y análisis narrativo.
- Los fixtures sintéticos cubren casos técnicos y no constituyen corpus humano ni validación lingüística.
- La existencia de analizadores, fixtures y pruebas no demuestra interpretación real de lotes persistidos de los 30 idiomas.
- El propietario autorizó el uso de corpus externos como datos de referencia, entrenamiento propio cuando proceda y evaluación; la autorización no cubre código, dependencias, APIs, modelos ni pesos de terceros.
- La política de desarrollo propio registra esta excepción de datos. Área 3 consume paquetes entregados por Área 2 y no realiza adquisición primaria.

## Estado de corpus externo
- Documentos externos descargados/admitidos por Área 3: **0**.
- Universal Dependencies: 30 candidatos preliminares documentados; las licencias y derechos de los textos fuente requieren aprobación por documento.
- PleIAs Common Corpus: candidato con 12 códigos coincidentes según la ficha revisada; requiere inventario versionado y licencia por documento.
- Solicitud a Área 2: registrada en docs/SOLICITUD_CORPUS_EXTERNO_A_AREA2_2026-12-02.md.
- Entrenamiento de modelo: **no ejecutado**; no se declara capacidad de entrenamiento implementada.

## Próximo trabajo
1. Consumir paquetes de corpus/snapshots autorizados que entregue Área 2, conservando ID, hash, licencia, idioma y variante.
2. Separar entrenamiento, validación y test; no usar etiquetas automáticas como gold.
3. Ejecutar análisis por idioma/fenómeno y persistir resultados trazables.
4. Registrar versión de analizador, métricas, hallazgos, errores y limitaciones.
5. Publicar matriz de los 30 idiomas con resultados reales; marcar cero donde no exista evidencia.

No declarar interpretación completada a partir de código compilado, fixtures ni ejemplos desconectados. La autorización de corpus no equivale a descarga, entrenamiento ni validación.
