# DATA-162 — autorización específica de corpus externo para pruebas DATA-30 y validación COMPRENSIÓN-30

**Fecha de la autorización del propietario:** 3 de diciembre de 2026  
**Registro del repositorio:** `OWNER-APPROVED-TEST-CORPUS-2026-12-03`  
**Estado:** autorización específica vigente, con alcance restringido  
**Ámbito:** 30 idiomas objetivo; 30 tags base y, cuando exista evidencia propia de variante, los 67 tags regionales.

## 1. Autorización específica

El propietario autorizó expresamente buscar, obtener desde Internet, descargar, preparar y utilizar escritos de terceros que sean de **dominio público verificable** o estén bajo **licencias que permitan las operaciones previstas**, exclusivamente para:

1. pruebas técnicas de adquisición, preparación, extracción, observación, segmentación y trazabilidad del proyecto multilingüe DATA-30; y
2. validación posterior de COMPRENSIÓN-30 sobre escritos en los mismos 30 idiomas objetivo.

La autorización requiere conservar la procedencia, la situación de derechos/licencia, el idioma y la variante demostrados, la fuente y la trazabilidad de cada elemento. El material no puede reutilizarse fuera de esas pruebas y validaciones.

Esta es una **excepción específica** a la política general de consulta externa como referencia. Solo prevalece sobre la regla de referencia-only para las operaciones, los fines y los materiales que cumplan todos los requisitos de este documento. El resto de materiales externos continúa sujeto a la política general de `PROJECT_PERMISSIONS.md` y `AGENTS.md`.

## 2. Admisión por escrito, edición y derechos

Antes de descargar o preparar cada obra, registrar y comprobar por separado:

- la obra original y su autoría;
- la edición concreta que se utilizará, incluidos editores, notas, ilustraciones o añadidos relevantes;
- la traducción, adaptación o transcripción, si existe, y sus titulares/licencias;
- la licencia o evidencia de dominio público aplicable a cada capa;
- las jurisdicciones relevantes para el entorno de prueba y la operación;
- las condiciones de descarga, almacenamiento temporal, procesamiento, atribución y cualquier obligación ShareAlike.

Solo se admite una obra cuando la evidencia permite concluir que **la descarga, la copia técnica, la preparación y el uso privado de prueba previstos** están permitidos. Una licencia de plataforma/transcripción no demuestra por sí sola que la obra subyacente sea de dominio público. Tampoco basta con que una página esté disponible gratuitamente o indique “public domain” sin evidencia para la edición concreta.

Si la situación de la obra, traducción, edición o transcripción es incierta, contradictoria, territorialmente dudosa o no permite la operación concreta, no descargarla ni procesarla: marcarla `blocked-rights-review` y continuar con otra fuente. No eludir paywalls, DRM, autenticación, controles técnicos, cuotas ni condiciones de acceso.

Las licencias deben revisarse en su versión y URL canónica. Conservar la atribución completa cuando proceda. Las condiciones NC, ND, SA u otras cláusulas no se presumirán compatibles: documentar la finalidad y cada operación; excluir la fuente cuando no pueda probarse su compatibilidad. Esta autorización no convierte una licencia en otra ni elimina obligaciones de atribución.

## 3. Trazabilidad obligatoria

Cada registro de prueba debe conservar, como mínimo:

- identificador interno de prueba, título y autor;
- idioma base y tag exacto; no inferir una variante regional a partir de la lengua base;
- proveedor, URL de origen, edición y fecha de consulta/adquisición;
- identificador de página, revisión o versión y timestamp, cuando la fuente los proporcione;
- evidencia y jurisdicción de dominio público o licencia de la obra;
- licencia independiente de la traducción/edición/transcripción y atribución requerida;
- tamaño, formato, SHA-256 del archivo/texto preparado y herramienta/versión de preparación;
- propósito autorizado, pruebas ejecutadas, resultado técnico y estado de revisión de derechos.

Los informes públicos pueden exponer solo métricas agregadas y estados. No publicar textos, fragmentos sustanciales, identificadores privados ni hashes por documento.

## 4. Aislamiento y conservación

- Guardar las copias únicamente en un workspace privado de prueba, excluido de Git, de los paquetes y de los artefactos públicos.
- No añadir los escritos externos a `original-written-*.jsonl`, inventarios de escritos propios ni bibliotecas de producción.
- No subir texto fuente, JSONL preparado, IDs documentales o hashes individuales a logs, resúmenes de Actions, releases o artefactos públicos.
- Retenerlos solo durante la campaña de pruebas/validación y eliminarlos al terminar la finalidad autorizada, respetando cualquier plazo legal o condición de la licencia.
- Mantener un manifiesto/recibo de procedencia separado del corpus original del proyecto.

## 5. Usos permitidos y usos excluidos

**Permitido, dentro de la finalidad y derechos comprobados:** descargar, preparar y ejecutar pruebas privadas de DATA-30; probar el comportamiento real del observador y sus extractores con los escritos; y utilizar posteriormente los mismos materiales aprobados como entradas de validación de COMPRENSIÓN-30.

**No autorizado por esta excepción:**

- entrenar, ajustar, destilar o generar perfiles/modelos con esos escritos;
- incorporarlos al runtime, producto, contenido de usuario, paquetes distribuibles o corpus de producción;
- publicarlos, redistribuirlos, re-alojarlos o compartir las copias;
- presentarlos como obras originales, humanas internas, corpus propio o material gold;
- fusionarlos con los escritos propios de DATA-30 o contarlos como recepción humana;
- usarlos para finalidades diferentes a las dos campañas de pruebas/validación indicadas.

La excepción no autoriza pesos/modelos de terceros, código de terceros, recursos lingüísticos de terceros ni datasets diferentes de los escritos admitidos individualmente.

## 6. Tags, calidad y criterios de evidencia

- Solo contar una adquisición cuando exista una descarga real y una extracción/lectura verificable; una fila en un manifiesto o catálogo no es un documento adquirido.
- Informar por separado candidatos, descargados, rechazados, parciales y completos.
- Una obra en un idioma base no cubre automáticamente tags regionales. La variante requiere evidencia sobre la edición y su idioma/variante; la revisión humana nativa debe figurar por separado cuando el criterio lo exija.
- El éxito del extractor demuestra procesamiento técnico, no naturalidad, corrección lingüística, comprensión semántica, revisión nativa o condición gold.
- Los resultados de validación deben identificar fuente, licencia, idioma/tag y partición; evitar fugas entre development, validation y test cuando se comparen métricas.

## 7. Estado de integración y siguiente paso

DATA-154, DATA-165 y la primera ejecución DATA-166 quedan como líneas de base históricas. La última revalidación DATA-166, workflow [#47292572340](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47292572340), informó **25 documentos realmente descargados en 25/30 idiomas base**, 23 observaciones completas y 2 parciales, con 1.000.328 puntos de código procesados. El informe agregado [#15820806523](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47292572340/artifacts/15820806523) no expone textos, IDs ni hashes por documento. La suite de Área 2 pasó 1.226/1.226 pruebas; las licencias de transcripción pasaron la allowlist y la atribución fue conservada. Los derechos sustantivos de obras/ediciones siguen sin certificar y la revisión humana permanece pendiente. Faltan cinco idiomas: `ru`, `nl`, `fa` y `ro` agotaron el timeout; `ur` sigue pendiente por licencia de transcripción digital no identificada.

Siguiente paso: reducir/reintentar individualmente los cuatro endpoints que agotaron timeout y localizar para urdu una edición/transcripción con licencia de reutilización explícita. No promover candidatos pendientes, parciales ni fuentes no revisadas. Los materiales adquiridos siguen en el workspace privado temporal. DATA-166 no cubre variantes regionales ni sustituye la recepción humana; la adquisición no modifica DATA-30, los gates, runtime ni COMPRENSIÓN-30.

## 8. Prevalencia

Este registro documenta una autorización expresa y posterior del propietario para un uso más específico que el permiso general reference-only. En caso de contradicción, aplicar esta excepción **solo** a los textos concretos y las operaciones de prueba/validación aquí descritas. En cualquier otro escenario prevalecen las prohibiciones de `PROJECT_PERMISSIONS.md`, `AGENTS.md` y DATA-159. No inferir aprobaciones para recursos, finalidades o formas de distribución no enumeradas aquí.
