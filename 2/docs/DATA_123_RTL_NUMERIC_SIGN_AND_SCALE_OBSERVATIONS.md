# DATA-123 — signos y marcadores de escala en secuencias numéricas RTL

**Área:** 2 — adquisición literal y preparación de señales.  
**Rama:** `area2/data123-rtl-numeric-affixes`.  
**Extractor:** `src/source-numeric-observations.ts`, versión 0.2.2.

## Cambio ejecutable

Se amplía el extractor numérico existente para capturar en el mismo span:

- signos iniciales ASCII `+`, `-` y signo menos matemático `−`, únicamente cuando preceden de inmediato a un símbolo numérico reconocido;
- marcadores finales de porcentaje `%`, porcentaje árabe `٪` y por mil `‰`, únicamente cuando siguen de inmediato a la secuencia numérica;
- campos explícitos `leadingSign` y `trailingScaleMarker` con la forma literal, sin asignar valor ni unidad semántica.

La regla se aplica a las entradas de los 30 idiomas, y las regresiones integradas ejercitan árabe, urdu, persa y hebreo. Se conserva la superficie original y sus offsets UTF-16. Los contadores de dígitos/símbolos no incluyen el signo ni el marcador final.

## Límites

No se convierten números ni se interpretan cantidades, precios, porcentajes, proporciones, signos aritméticos, fechas, horas o medidas. No se absorben signos separados por espacios ni signos unidos a una letra o dígito previo de una palabra. Los marcadores aislados no crean candidatos. No se pretende cubrir todos los signos tipográficos, controles bidi ni todos los bloques Unicode de dígitos.

## Verificación

Se añaden pruebas unitarias para las cuatro escrituras RTL, signos y marcadores aislados, límites de secuencia, presupuesto de candidatos y offsets después de un carácter suplementario. La suite del observador principal comprueba la integración en el resultado `numericSequences`.

Estas muestras son fixtures técnicos propios, no corpus humano, no gold y no revisión nativa. El cambio no incrementa G-DATA-30, G-EXTRACT-30 ni habilita la interpretación narrativa. El informe no altera los escritos ni incorpora datos externos.

**Estado al crear esta propuesta:** implementación y pruebas añadidas en la rama; pendiente de CI para typecheck, build, suite de Área 2 e integración. No declarar validada hasta que esos resultados correspondan al commit final.
