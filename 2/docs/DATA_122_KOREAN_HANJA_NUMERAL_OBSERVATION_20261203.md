# DATA-122 — observación de numerales Hanja en coreano

**Fecha:** 3 de diciembre de 2026  
**Área:** 2 — adquisición de datos  
**Estado:** implementación en rama aislada; pendiente de CI.

## Brecha corregida

El observador numérico ya reconocía numerales ideográficos para chino y japonés, pero excluía el coreano aunque el perfil de adquisición coreano admite escritura Hangul y Han. En textos coreanos pueden aparecer formas Hanja de numerales sino-coreanos, por ejemplo 一, 二, 三 y unidades como 十, 百 y 千. La documentación de catalogación de la Library of Congress muestra el uso de cifras Hanja en ejemplos coreanos, y una guía de coreano describe expresamente los cardinales sino-coreanos con los caracteres correspondientes.

## Cambio funcional

- Habilita el conjunto existente de numerales ideográficos como candidatos literales para `ko`, además de `zh` y `ja`.
- No añade un convertidor aritmético, un analizador de fechas ni un léxico nuevo.
- Mantiene la salida como secuencias literales con offsets UTF-16 exactos y sistema `cjk-ideographic`.
- Los caracteres de contexto coreano que no pertenecen al conjunto numérico permanecen fuera del span.
- Los idiomas no habilitados para esta señal (por ejemplo, `en`) siguen sin clasificar esos caracteres como candidatos numéricos.

## Prueba de regresión

La muestra técnica `제三장, 二〇二六년` comprueba una unidad Hanja numérica en contexto Hangul, dos spans separados y conservación de offsets. Es un fixture técnico escrito para esta prueba; **no es corpus literario, anotación humana ni gold**.

## Validación

```bash
npm --prefix 2 run build
node --test 2/tests/source-numeric-observations.test.mjs
```

La CI debe validar el conjunto completo antes de integrar el cambio. DATA-30, G-DATA-30 y G-EXTRACT-30 no se elevan por esta mejora.

## Referencias técnicas

- Library of Congress, *Cataloging Service Bulletin 123* (sección sobre numerales coreanos): https://www.loc.gov/aba/publications/FreeCSB/CSB_123.pdf
- *Korean: A Guide to Contemporary Usage*, sección 14.2, cardinales sino-coreanos: https://www.theswissbay.ch/pdf/Books/Linguistics/Mega%20linguistics%20pack/Koreanic%20%26%20Japonic/Korean%20A%20Guide%20to%20Contemporary%20Usage%20%28Choo%20%26%20Kwak%29.pdf
