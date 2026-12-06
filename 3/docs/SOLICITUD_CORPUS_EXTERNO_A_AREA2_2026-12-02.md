# Solicitud de paquetes de corpus externos a Área 2 — COMPRENSIÓN-30

> **SOLICITUD HISTÓRICA — CONTEXTO VIGENTE ACLARADO:** esta solicitud documentó la petición original de paquetes externos. La autorización del propietario para COMPRENSIÓN-30 fue reafirmada el 2026-12-06 y permite el uso de datos externos para entrenamiento/evaluación de componentes propios, sujeto a derechos por fuente. Consultar [POLITICA_USO_CORPUS_EXTERNOS_COMPRENSION_30.md](POLITICA_USO_CORPUS_EXTERNOS_COMPRENSION_30.md). Esta ficha no demuestra que Área 2 haya entregado paquetes. La solicitud a DATA-30 documenta el circuito de paquetes compartidos elegido en esa fecha; no constituye una regla exclusiva ni impide adquisiciones directas que se asignen expresamente a Área 3 mediante contrato/ficha de fuente y política aplicable.


**Fecha:** 2026-12-02  
**Solicitante:** Área 3 (COMPRENSIÓN-30)  
**Autorización del propietario:** uso de corpus externos como datos de referencia, entrenamiento propio cuando proceda y evaluación.  
**Estado:** solicitud documental; no implica que Área 2 haya entregado o admitido los datos.

## Objetivo
Acelerar el desarrollo y la evaluación de la comprensión lingüística y narrativa de los 30 idiomas mediante textos externos con derechos y procedencia verificables. Área 3 no realizará adquisición primaria ni modificará Área 2; solicita paquetes de datos ya preparados por el responsable de adquisición.

## Paquete requerido por documento
- Texto fuente preservado sin normalización destructiva.
- Identificador estable del documento y de su release.
- Idioma y variante BCP 47, método de determinación y estado de revisión.
- Género/tipo documental y metadatos disponibles.
- Fuente, autor/titular, URL o identificador, fecha de publicación/obtención.
- Licencia exacta, atribución requerida, restricciones y evidencia de permiso para el uso previsto.
- Checksum del archivo/texto original y formato fuente.
- Anotaciones externas separadas del texto, con licencia/procedencia propia.
- Estado de privacidad, PII y revisión de seguridad.
- Transformaciones aplicadas y mapa reversible de offsets cuando corresponda.

## Uso previsto en Área 3
1. Referencia de fenómenos lingüísticos por idioma y variante.
2. Datos de entrenamiento para algoritmos/modelos propios solo cuando el plan técnico y los derechos lo permitan.
3. Conjuntos separados de entrenamiento, validación y test para evitar contaminación.
4. Evaluación por idioma, variante, género y fenómeno; anotaciones automáticas no se aceptan como gold sin revisión independiente.
5. Pruebas narrativas con evidencia literal, offsets UTF-16 y trazabilidad a documento/revisión.

## Candidatos a evaluar primero
- Universal Dependencies: candidatos de treebanks para 30 idiomas ya inventariados en SELECCION_PRELIMINAR_TREEBANKS_UD_30_IDIOMAS.md. Revisar la licencia del texto fuente por separado de las anotaciones. Bloquear licencias NC para uso comercial y cualquier discrepancia o derecho incierto.
- PleIAs Common Corpus: candidato con 12 códigos coincidentes con el catálogo objetivo según la ficha previamente inspeccionada. Exigir inventario versionado y licencia por documento; no usar su etiqueta automática de idioma como gold.
- Para los 18 idiomas no cubiertos por la lista visible de Common Corpus, localizar candidatos adicionales con licencia compatible y diversidad de géneros.

## Prioridad de cobertura
Entregar primero un paquete mínimo equilibrado para los 30 idiomas; informar explícitamente idiomas/variantes sin fuente admisible. No rellenar cobertura con traducciones automáticas, datos sintéticos ni etiquetas inferidas.

## Criterios de aceptación por Área 3
- Derechos y procedencia revisables.
- Integridad/hash reproducibles.
- Idioma/variante verificados o marcados como inciertos.
- Separación clara de texto, anotación y metadatos.
- Sin software, código, modelos ni dependencias externas incluidos.
- Entrega mediante el contrato y snapshot acordados entre Áreas 2 y 3.

## Restricciones
La autorización de corpus no autoriza código, modelos preentrenados, pesos, paquetes, APIs, servicios o ejecutables de terceros. Área 3 mantiene analizadores y algoritmos propios, no adquiere directamente ni modifica archivos de otras áreas y no declara entrenamiento o validación antes de ejecutar y medir los resultados.
