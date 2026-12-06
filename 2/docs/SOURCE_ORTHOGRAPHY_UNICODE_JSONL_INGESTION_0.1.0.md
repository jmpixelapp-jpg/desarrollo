> **ACLARACIÓN DATA-189 — 2026-12-06:** los estados `pending-native-speaker-review` y `pending-native-linguistic-review` que aparecen en snapshots y contratos antiguos son etiquetas heredadas, no un requisito vigente de revisión lingüística humana. La evaluación lingüística la realiza el asistente de IA por idioma/tag según DATA-189. Hasta registrar evidencia de esa evaluación, no declarar calidad lingüística, variante o naturalidad validadas. La procedencia assistant-generated-original-draft/sample, humanAuthored:false y not-gold se conserva; los controles de autoría, derechos y privacidad siguen separados.

# DATA-13 — Recepción de muestras ortográficas y Unicode propias

**Módulo:** src/source-orthography-unicode-jsonl-ingestion.ts  
**API:** ingestSourceOrthographyUnicodeJsonlResource  
**Familia:** orthography-unicode  
**Paquete de Área 2:** 0.12.46

## Inventario verificado

Los 30 manifiestos de Área 1 declaran un recurso orthography-unicode por idioma base. Cada JSONL contiene seis muestras de tipos distintos:
- base-script
- distinctive-letter-sequence
- combining-or-composition-sample
- punctuation-sample
- digit-sample
- mixed-script-sample

Total actual: 30 archivos y 180 muestras. Cada recurso apunta solo a la etiqueta base de su idioma; no se infiere cobertura regional a partir de estas muestras.

Los registros declaran authorship assistant-generated-original-sample, sourcePolicy no-third-party-dataset-used y reviewStatus pending-native-speaker-review. Los 30 manifiestos tienen review.status pending. Son ejemplos originales asistidos por IA, no escritura humana empírica, no anotaciones gold y no una garantía de dominio de toda la ortografía del idioma.

## Validaciones de Área 2

El intake local verifica:
- archivo regular local, ruta confinada al paquete y lectura UTF-8 estricta;
- byteLength y SHA-256 frente al manifiesto;
- familia y formato exactos;
- origen project-authored, titularidad del proyecto, referencias internas de derechos, creador y fuente, fecha y privacidad;
- idioma y variante base coincidentes con el manifiesto;
- observedScripts no vacío, sin duplicados y con forma ISO 15924; direction ltr o rtl;
- exactamente seis filas JSONL, una por cada tipo, sin sampleId repetidos ni campos desconocidos;
- autoría asistida por IA, política sin datasets de terceros y revisión pendiente;
- codePoints y codePointCount derivados de la cadena literal de cada muestra, sin normalizar ni modificar el texto.

El resultado del parser solo contiene identificadores, hash, conteos, tipo de muestra, escrituras declaradas y dirección. El reporte del CLI no publica text, noteEs, sampleId, codePoints ni otros valores lingüísticos de las filas.

## Separación de familias y puertas P0

El léxico (core y expanded) se mantiene en DATA-12; las muestras ortográficas se mantienen en DATA-13. Ninguna familia se transforma automáticamente en corpus literario/dialogal ni en anotación gold.

Cobertura estructural actual en los manifiestos: 30/30 idiomas base, 30/97 tags de variante para esta familia y 2/14 familias presentes en las dos familias de borradores recibidos. Las otras 67 variantes no reciben cobertura inferida. Los datos actuales siguen pendientes de revisión humana competente.

La existencia y lectura de estos archivos no significa que G-DATA-30 o G-EXTRACT-30 estén aprobadas. A la fecha de esta revisión:
- G-DATA-30 completo: 0/30.
- G-EXTRACT-30 integral validado: 0/30.
- Corpus literario/dialogal humano recibido por esta entrada: 0 documentos.
- Fase de interpretación: BLOQUEADA.

## Pruebas

Las pruebas unitarias del parser usan fixtures sintéticas solo para verificar validaciones y rechazos. El test vivo recorre los 30 manifiestos y los 30 JSONL ortográficos reales, comprueba cada SHA-256/byteLength, la procedencia, los seis tipos, cada secuencia U+ y el aislamiento del contenido en el informe. Los fixtures sintéticos no se contabilizan como datos adquiridos.

CI commit f3d440f: build/typecheck y 818/818 pruebas de Área 2 correctos; prueba de integración real 2→3 correcta. El workflow global continúa fallido por las suites de Área 1 (integridad de referencias CLDR/UCD) y Área 3 (caso regional zh-Hans). No se modificaron esas áreas.
