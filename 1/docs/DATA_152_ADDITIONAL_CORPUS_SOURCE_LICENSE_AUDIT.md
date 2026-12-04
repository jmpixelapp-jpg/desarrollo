# DATA-152 — auditoría de fuentes lingüísticas adicionales y bloqueo por licencia

> **HISTÓRICO / REFERENCIA-ONLY — NO EJECUTAR:** revisión anterior de fuentes y licencias. Los candidatos y decisiones registradas no constituyen una allowlist actual ni permiso para adquirirlos, copiarlos, importarlos, analizarlos, entrenar con ellos o integrarlos al producto. Solo sirven como metadatos de referencia consultados lícitamente. Política vigente: [PROJECT_PERMISSIONS.md](../../PROJECT_PERMISSIONS.md).


**Área:** Carpeta 1  
**Rama:** `main`  
**Fecha de revisión:** 2026-12-02  
**Estado:** auditoría documental; ninguna fuente de esta ficha se descargó ni se importó.

## Objetivo

Encontrar fuentes escritas adicionales para reforzar el corpus real, sin mezclar conjuntos de licencias distintas ni asumir que una colección completa tiene una licencia uniforme. La autorización del propietario permite corpus externos para entrenamiento, pero no elimina las condiciones de cada fuente.

## Resultado

| Fuente | Evidencia observada | Decisión del proyecto |
|---|---|---|
| Leipzig Corpora Collection | Un catálogo público de datasets declara CC BY-NC 4.0; otro proyecto cita paquetes concretos como CC BY 4.0; la página oficial de uso no pudo verificarse desde este entorno protegido contra scraping | `blocked-license-verification`; no adquirir hasta confirmar la licencia exacta de cada release/paquete en la fuente oficial |
| OPUS (colección agregada) | Agrega corpus independientes; sus licencias varían por corpus y parte de la colección puede ser no comercial o no derivada (por ejemplo TED2020 CC BY-NC-ND 4.0) | `blocked-blanket-import`; no importar un bundle OPUS como si tuviera una licencia común. Revisar cada corpus fuente y cada idioma por separado |
| Wikimedia text dumps | Los términos públicos de Wikimedia describen licencias CC BY-SA 4.0 y GFDL para texto, con atribución a autores y requisitos de reutilización; existen excepciones como contenido bajo fair use | `candidate-per-record-review`; posible fuente de gran volumen, pero requiere parser dedicado, historial/atribución por página, exclusión de fair use y revisión jurídica de compatibilidad antes de añadirla al registro de fuentes |

## Enlaces de evidencia

- Leipzig, términos oficiales: https://wortschatz.uni-leipzig.de/en/usage
- Catálogo de datos Leipzig con descriptor CC BY-NC 4.0: https://sprogteknologi.dk/dataset/leipzig-corpora-collection
- Ejemplo de proyecto que cita paquetes Leipzig concretos bajo CC BY 4.0: https://abece.app/licences
- Composición/licencias mixtas de corpus OPUS: https://huggingface.co/datasets/wecover/OPUS
- Wikimedia, términos de uso y licenciamiento: https://foundation.wikimedia.org/wiki/Policy:Terms_of_Use
- Wikimedia, licencias y atribución de contenido: https://meta.wikimedia.org/wiki/Terms_of_use/Creative_Commons_4.0/en

## Reglas antes de reconsiderar

1. Obtener la licencia del paquete y versión exactos desde la fuente oficial, no deducirla de una colección o catálogo de terceros.
2. Guardar por registro fuente, ID/URL permitidos, licencia, versión, fecha de captura y hash.
3. No mezclar corpus de distintas licencias dentro de un archivo sin conservar la procedencia individual.
4. Excluir contenido bajo fair use, sin licencia, sin atribución disponible o con términos incompatibles.
5. Separar datos de entrenamiento, validación y prueba; no usar benchmarks como entrenamiento.
6. Mantener datos y manifiestos en almacenamiento privado fuera de Git; no incorporar código fuente, bibliotecas ni pesos de terceros.

## Contadores

- Fuentes nuevas identificadas: 3.
- Fuentes nuevas descargadas: 0.
- Registros nuevos importados: 0.
- Entrenamiento adicional ejecutado: no.
- Aumento de cobertura base 30/30: ninguno.

Esta ficha es una decisión de seguridad/procedencia, no un lote de datos ni un incremento de cobertura.
