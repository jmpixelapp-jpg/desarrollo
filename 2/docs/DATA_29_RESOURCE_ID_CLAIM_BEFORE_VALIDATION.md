# DATA-29 — registrar la identidad de recurso antes de validar su payload

**Fecha:** 2026-12-01  
**Área:** 2 — adquisición de datos originales  
**Paquete:** 0.12.77  
**Preflight:** 0.3.0 (sin cambio de esquema)  
**Estado:** implementación y regresión comprometidas; CI del HEAD pendiente de verificación.

## 1. Riesgo reproducido

DATA-28 detectaba un mismo `resourceId` declarado en más de un tag BCP 47 y bloqueaba todos los slots afectados. Sin embargo, el auditor registraba esa identidad después de que el importador hubiese validado bytes y documentos.

Caso problemático:

1. Un slot declara `resourceId=R`, pero su JSONL falla por un SHA-256 incorrecto.
2. El auditor bloquea ese slot, pero abandona el recorrido antes de añadir `R` al mapa transversal.
3. Otro tag declara el mismo `resourceId=R` con un JSONL distinto y válido.
4. Como solo se registró el segundo uso, el auditor no detecta la reutilización y deja el segundo slot en espera de revisión en lugar de bloquear ambos.

La identidad duplicada no debe desaparecer del análisis porque el primer payload tenga otro error.

## 2. Corrección

En `scripts/audit-original-source-intake.mjs`, después de parsear `resource.json` y comprobar que `resourceId` es una cadena no vacía, el preflight registra inmediatamente:

- el identificador, solo en memoria;
- el tag BCP 47 declarado por la ruta del slot;
- la clave del slot idioma/variante × familia.

El registro se realiza antes de validar familia, tag, ruta canónica, UTF-8, byteLength, SHA-256 o de llamar al importador. La inserción anterior a la validación permite que una declaración defectuosa participe en la detección de duplicados. El campo no se exporta en el reporte.

La evaluación transversal DATA-28 sigue bloqueando todos los slots si el mismo identificador aparece en varios tags. Un slot con hash incorrecto sigue bloqueado por su error de integridad; adicionalmente, la otra variante también queda bloqueada por la colisión de identidad.

No se debilita ninguna comprobación: el importador de corpus continúa exigiendo metadatos completos, byteLength exacto, SHA-256 exacto, origen propio, titularidad del proyecto, privacidad y tags válidos antes de extraer documentos.

## 3. Regresión

Se añade una prueba a `tests/original-source-intake-workspace.test.mjs` que reproduce el caso exacto:

- el primer slot usa un resourceId compartido, pero declara un SHA-256 incorrecto;
- el segundo slot usa el mismo resourceId, con sourceId y textos diferentes y un hash correcto;
- ambos slots deben terminar `blocked`;
- el informe debe contabilizar un grupo de resourceId duplicado y dos slots afectados;
- el informe no debe revelar el resourceId ni el texto literal.

El resto de los casos DATA-26/27/28 se mantiene.

## 4. Alcance y límites

Esta mejora hace completa la detección de identidad de recurso declarada para los slots cuyo `resource.json` puede leerse y parsearse y cuyo `resourceId` no está vacío. Un JSON inválido o un ID ausente no permite correlacionar la identidad entre slots; el propio slot queda bloqueado. No se intenta inferir un ID desde el nombre del archivo ni desde el contenido.

La detección no demuestra autoría, titularidad, derechos, revisión humana, competencia, ausencia de paráfrasis ni autenticidad de firmas. Tampoco convierte staging en corpus ni añade recursos a manifests.

## 5. Estado P0 y validación

No se recibieron originales humanos por DATA-29 ni se modificaron manifiestos de Área 1. G-DATA-30 permanece **0/30**; G-EXTRACT-30 integral permanece **0/30**; corpus literario/dialogal humano recibido **0**; interpretación **BLOQUEADA**. Los slots sin originales siguen `not-received`.

Commits de DATA-29:
- Corrección: `9df3b49d87c409f6b5417310d42e328d5b407fab`
- Regresión: `22cae36d9c961e419cb8780514760ea53442adc0`
- Versión 0.12.77: `24c38e7e07fa68e803dffade293945906ec1f775`

En el momento de redactar esta ficha no se verificó una ejecución CI para el HEAD que contiene DATA-29. No se declara build, typecheck ni suite aprobados hasta consultar una ejecución real.
