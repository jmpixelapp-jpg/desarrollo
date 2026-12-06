# DATA-30 — plan de adquisición ejecutable basado en fuentes primarias
Fecha: 2026-12-06
Rama: `work/data30-neural-engine-main-20261206`

## Decisión operativa
No bloquear todo el proyecto esperando que aparezca un JSONL monolítico. Construir corpus fuente por fuente, con manifiestos independientes y cobertura parcial explícita; después normalizar los ejemplos a la interfaz común del motor. No inventar cobertura faltante.

## Fuentes primarias confirmadas

### A. Traducción: UN Parallel Corpus v1.0
- Página descriptiva: https://www.un.org/dgacm/en/content/uncorpus
- Descargas: https://www.un.org/dgacm/en/content/uncorpus/Download
- Estado de derechos: los documentos oficiales/parlamentarios incluidos se describen como dominio público.
- Cobertura: árabe, chino, inglés, francés, ruso y español.
- Datos: documentos traducidos manualmente, alineación a nivel de oración, archivos de pares/alineación y subconjunto 6-way.
- La página oficial separa sets de desarrollo y test (4.000 alineaciones cada uno) de los documentos de entrenamiento. Preservar esa separación.
- Obligación: conservar el aviso de exención/atribución de Naciones Unidas y los IDs de documentos/oraciones.
- Fuente web consultada el 2026-12-06: https://www.un.org/dgacm/en/content/uncorpus/Download y https://www.un.org/dgacm/en/content/uncorpus
- Cobertura DATA-30: solo seis idiomas base; no equivale a los 97 tags regionales.

### B. Morfología y sintaxis: Universal Dependencies 2.19
- Descarga oficial: https://universaldependencies.org/download.html
- Guía de licencias: https://universaldependencies.org/contributing/licensing.html
- Release: 2.19, 402 treebanks, 226 lenguas, 2026-11-15.
- Los CoNLL-U contienen UPOS, features morfológicas, dependencias sintácticas y sentencias con IDs.
- Licencia mixta por treebank. Antes de ingerir cada treebank, exigir su propio `LICENSE.txt`, línea `License:` de README, procedencia del corpus subyacente y permiso de uso previsto. No tratar todo UD como CC0/dominio público.
- Excluir NC/ND y cualquier árbol cuya licencia o cadena de derechos no pueda verificarse. Mantener los splits originales y atribuciones.
- Fuente consultada: https://universaldependencies.org/contributing/licensing.html
- Cobertura DATA-30: multilingüe, pero no asumir que cada uno de los 97 tags tiene treebank ni que el código ISO equivale a la variante regional exacta.

### C. Semántica: Wikidata structured data
- Política oficial: https://www.wikidata.org/wiki/Wikidata:Licensing
- Los datos estructurados (entidades, propiedades, lexemas y esquemas) se publican bajo CC0; el texto de otros espacios no está bajo CC0.
- Usar solo dump/API de datos estructurados y conservar QIDs/PIDs, revisión/fecha y hashes. Excluir wikitext y texto de páginas salvo licencia separada.
- Puede aportar relaciones tipadas (p. ej. instancia de, subclase de, parte de, ubicación, ocupación) y etiquetas multilingües donde existan.
- No equivale a anotación semántica contextual de oraciones; es un objetivo semántico estructurado y limitado. No afirmar comprensión semántica general.
- Fuente consultada: https://www.wikidata.org/wiki/Wikidata:Licensing

## Diseño de adquisición y normalización

1. **Registro por fuente**: sourceId, URL primaria, versión/revisión, fecha, licencia literal, evidencia de licencia, aviso de atribución, idiomas, formato, SHA-256 de cada archivo y de cada shard.
2. **Preservar originales**: guardar IDs de documento/sentencia, anotaciones, alineaciones y particiones del proveedor.
3. **No aplanar licencias**: cada fila hereda licencia/procedencia del recurso exacto del que procede; una fuente mixta se divide por treebank antes de filtrar.
4. **Mapeo de tags**: mapear el tag de origen a los 97 tags DATA-30 solo con evidencia explícita del dialecto/variedad. Si solo se conoce el idioma base, etiquetar idioma base y dejar variante como desconocida; nunca inferir una región por país o por fuente.
5. **Separación**: mantener train/dev/test oficiales. Para fuentes sin splits, dividir por documento/fuente antes de generar ejemplos y registrar semilla/política.
6. **Tareas**:
   - language-recognition: etiqueta de idioma proporcionada por el recurso, validada contra metadatos del proveedor.
   - morphology: análisis morfológico del treebank (lemma, UPOS, FEATS), no reconstrucción aleatoria de palabras.
   - syntax: dependencias sintácticas CoNLL-U del treebank.
   - semantics: relaciones estructuradas CC0 de Wikidata, con IDs de entidad/propiedad; mantener esta tarea distinguida de semántica contextual.
   - context: estructura documental real, orden de párrafos/oraciones y referencias; no confundir adyacencia con razonamiento discursivo.
   - comprehension: solo QA/entailment con evidencia de respuesta en fuente y anotación rastreable. Si no hay fuente compatible, queda bloqueada.
   - generation: pares de continuación/objetivos de generación provenientes de texto fuente con split sin fuga; registrar como modelado de lenguaje, no como evaluación de calidad.
   - translation: pares manualmente alineados de UN, conservando IDs y dirección.
   - regional-variant: solo etiquetas de variante explícitas en metadatos/ortografía documentada de la fuente; si falta evidencia, no etiquetar.
7. **Revisión**: distinguir `source-annotated` (anotación original del proveedor), `human-reviewed` (revisión humana adicional) y `machine-derived` (transformación determinista). No escribir `verified` salvo que exista evidencia de revisión. Auditoría automática no es revisión humana.
8. **Métricas**: conteo por tarea, fuente, licencia, idioma base y tag exacto; cobertura 97/97 solo cuando cada tag tiene filas válidas. Métricas por tarea y tag en validation/test independientes.
9. **Entrenamiento**: usar un único plan intercalado con parámetros compartidos solo para objetivos que tengan ejemplos válidos. La meta final son las nueve tareas simultáneas; informar brechas hasta completar cobertura. No degradar un ejemplo proxy a anotación gold.

## Brechas que siguen abiertas
- UN Corpus solo proporciona seis idiomas oficiales; no llena los otros 24 idiomas ni los 97 tags.
- UD 2.19 requiere inspección de licencia por treebank; no todos sus recursos pueden incorporarse. No garantiza cobertura de todos los tags DATA-30.
- Wikidata CC0 aporta relaciones estructuradas, no QA contextual ni anotación semántica de oraciones.
- En esta auditoría no se ha descargado ni ingerido aún ningún archivo binario de estas fuentes. La verificación de páginas y políticas no se presenta como descarga.
- Comprensión contextual y variantes regionales siguen necesitando recursos específicos con evidencia de anotación.

## Próxima implementación
- Añadir ingestor UN con comprobación de fragmentos, hashes, IDs, alineaciones y splits.
- Añadir ingestor UD por treebank, que rechace automáticamente licencias no autorizadas o ambiguas.
- Añadir ingestor Wikidata limitado a datos estructurados CC0 y relaciones tipadas.
- Rediseñar el auditor para aceptar categorías de evidencia honestas (`source-annotated`, `human-reviewed`, `machine-derived`) sin permitir que transformaciones automáticas se hagan pasar por revisión humana.
- Generar reportes de cobertura antes de activar el workflow estricto. El preflight debe fallar con una lista concreta de tareas/tags ausentes, no con una exigencia opaca de dataset monolítico.

## Fuentes web
- UN Corpus overview: https://www.un.org/dgacm/en/content/uncorpus
- UN Corpus downloads: https://www.un.org/dgacm/en/content/uncorpus/Download
- UD downloads: https://universaldependencies.org/download.html
- UD licensing: https://universaldependencies.org/contributing/licensing.html
- Wikidata licensing: https://www.wikidata.org/wiki/Wikidata:Licensing
