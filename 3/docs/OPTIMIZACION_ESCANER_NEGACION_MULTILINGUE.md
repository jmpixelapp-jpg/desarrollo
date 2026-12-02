# Optimización y límites del escáner multilingüe de negación

**Fecha:** 2026-12-02  
**Módulo:** `src/multilingual-negation-candidates.ts`  
**Versión funcional:** `0.1.0` (la optimización no cambia el contrato de salida).

## Problema corregido
El escáner calculaba el carácter anterior a cada coincidencia mediante `Array.from(text.slice(0, offset))`. Para cada aparición esto recorría y materializaba todo el prefijo del documento, provocando trabajo repetido y asignaciones temporales. También creaba un arreglo temporal para comprobar solapamientos.

## Cambio implementado
- `codePointBefore` y `codePointAt` inspeccionan solo el punto de código adyacente y conservan offsets UTF-16.
- Los límites de palabra y el contexto ya no recorren el prefijo completo por coincidencia.
- La comprobación de spans ocupados usa un bucle acotado por la longitud del lexema.
- Se añadió `MAX_NEGATION_SCAN_UNITS = 2_000_000`; entradas mayores se rechazan antes del escaneo.
- Se endureció la validación de identificadores y se usa `Object.hasOwn` para rechazar nombres heredados del prototipo como códigos de idioma.
- Se mantiene el estado `lexical-candidate`; ninguna coincidencia se convierte en negación semántica confirmada.

## Pruebas añadidas
- Emoji antes de la forma negativa: offset UTF-16 exacto y límite de palabra correcto.
- Rechazo de textos por encima de 2.000.000 unidades UTF-16.
- Rechazo de identificadores no canónicos y nombres heredados como códigos de idioma.

## Alcance y límites
El cambio reduce trabajo evitable y acota recursos, pero el escáner sigue recorriendo el texto una vez por forma léxica. El inventario es inicial y no resuelve alcance, doble negación, morfología productiva, homógrafos ni interpretación semántica. Los tests son sintéticos y no acreditan calidad lingüística humana en los 30 idiomas.

## Validación
Código y pruebas publicados en commits separados. No se ejecutó typecheck/build/tests localmente; se debe verificar la CI del commit de pruebas antes de declarar el cambio validado.


## Variantes tipográficas de apóstrofo

Se añadieron variantes con apóstrofo tipográfico U+2019 para el clítico inglés `n’t` y la elisión negativa francesa `n’`. El clítico inglés se conserva como coincidencia interna de palabra; la elisión francesa se clasifica como prefijo declarado, sin afirmar que el alcance negativo esté resuelto. Se añadieron pruebas específicas con offsets exactos.
