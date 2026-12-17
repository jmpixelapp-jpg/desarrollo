# DATA-194 — deduplicación de candidatos externos con ámbito lingüístico

**Fecha:** 17 de diciembre de 2026  
**Área:** 2 — DATA-30 / integridad de ingesta y entrenamiento  
**Estado:** corrección de código y prueba integrada añadidas; CI pendiente.

## Corrección

La deduplicación entre los documentos originales del proyecto y los candidatos externos comparaba únicamente SHA-256 del texto normalizado. Esto podía descartar una muestra válida si el mismo texto corto aparecía en idiomas base distintos. La deduplicación ahora usa la clave compuesta `baseLanguage + SHA-256(texto NFC)`, coherente con la deduplicación entre fuentes externas.

## Regresión cubierta

La prueba integrada del entrenador introduce un registro IndicCorp de fixture cuyo texto coincide exactamente con un documento propio de otro idioma base. Exige que ese registro siga admitido y que `duplicatesAgainstOwnedCorpusExcluded` no lo cuente como duplicado. Los controles de procedencia, licencia CC0, pin de release, hash, train-only y no inferencia de variantes siguen activos.

La prueba usa fixtures para validar la ruta de código: no descarga IndicCorp, no prueba disponibilidad de red y no acredita una ejecución real de entrenamiento con ese corpus.

## Criterio de aceptación

- Duplicado con mismo idioma base y mismo hash: excluir.
- Texto igual con idioma base diferente: conservar.
- Recibo del optimizador: informar únicamente las muestras que realmente consumieron MLP y Transformer.
- Held-out propio: mantener fingerprint idéntico al baseline.

**Pendiente:** CI verde del commit y ejecución reproducible con recibos privados de fuentes externas antes de declarar mejora de entrenamiento.


La regresión interlingüística usa un registro Tatoeba CC0 de fixture etiquetado `en` cuyo texto coincide exactamente con un documento propio de otro idioma base. Así se prueba el límite de ingesta correcto sin alterar las reglas de validación de escritura bengalí de IndicCorp.
