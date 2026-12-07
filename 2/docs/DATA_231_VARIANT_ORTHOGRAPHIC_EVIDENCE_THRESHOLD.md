# DATA-231 — Umbral conservador para señales de variante china

**Fecha:** 7 de diciembre de 2026  
**Área:** DATA-30 / adquisición de evidencia ortográfica por variante  
**Estado:** implementación en la PR #429; código y suites automáticas aprobados el 7 de diciembre de 2026. La fusión sigue pendiente de revisión.

## Problema corregido

El evaluador de zh-Hans, zh-Hant y tags regionales relacionados contaba apariciones de caracteres simplificados/tradicionales, pero clasificaba como compatible o incompatible con una sola señal. Repetir el mismo carácter podía aparentar evidencia suficiente, aunque procediera de un nombre propio, una cita o un fragmento demasiado corto.

## Cambio

- Se versiona el contrato como 0.2.0.
- Se mide distinctContrastPairCount: número de pares ortográficos distintos de la lista interna que aparecen en el texto.
- Se exige un mínimo de **dos pares distintos** antes de clasificar consistent, mismatch o mixed.
- Repetir el mismo carácter muchas veces no aumenta ese contador.
- Con cero o un par distinto, el evaluador devuelve unverifiable y no fuerza una asignación regional.
- Los contadores totales de ocurrencias se conservan para diagnóstico; los spans y el texto fuente no se modifican.

## Pruebas añadidas

1. Un único carácter simplificado o tradicional: unverifiable.
2. Repetición del mismo carácter 40 veces: sigue unverifiable.
3. Dos pares diferentes del lado simplificado: consistent provisional.
4. Evidencia de dos pares diferentes de ambos sistemas: mixed.
5. Se mantienen los tests existentes de incompatibilidad, ausencia de señales y cobertura de los 97 tags del catálogo.

## Alcance y límites

El conjunto de 48 pares es una señal interna pequeña, no un conversor ni un diccionario completo. Dos pares distintos permiten una clasificación ortográfica candidata, pero **no prueban por sí solos** dialecto, autoría, naturalidad, calidad lingüística ni procedencia regional. Los otros 89 tags del catálogo continúan usando únicamente reglas del idioma base y deben seguir apareciendo como not-profiled; esta entrega no infiere cobertura regional donde no hay reglas verificadas.

Las pruebas usan fixtures sintéticos de contrato, no corpus humano, y no cambian los contadores de adquisición ni las puertas DATA-30.

## Validación automática del 7 de diciembre de 2026

- Área 2→3, ejecución [#47748778666](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47748778666): success. Build/tipado de Áreas 2 y 3; 1.316 pruebas de Área 2; 2.899 pruebas de Área 3; 19 pruebas de integración 2→3.
- Integración transversal, ejecución [#47748778701](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47748778701): success. Builds de Áreas 1/2/3; 2.428 pruebas de Área 1; 1.316 de Área 2; 2.899 de Área 3; auditoría QA 30/97; 34 pruebas de integración; cero fallos.
- El test nuevo DATA-231 aparece aprobado en la suite de Área 2 como test 1058.
- Estas pruebas validan código y contratos. No constituyen corpus real, revisión nativa, gold ni evidencia de adquisición para las 97 variantes.

## Próximos pasos documentados

1. Integrar la evaluación de variante en los recibos de adquisición para que la señal llegue a los informes por tag exacto, sin mezclarla con la identificación del idioma base.
2. Ampliar reglas regionales solo con evidencia lingüística licenciada, referencias trazables y revisión nativa; mantener los 89 tags sin perfil regional en estado explícito de abstención.
3. Obtener corpus real específico de las variantes y separar particiones por obra/fuente antes de entrenar o evaluar.
4. Evaluar cada variante con conjuntos independientes y gold revisado; no promover una coincidencia ortográfica a comprensión ni calidad lingüística.
