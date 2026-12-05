# DATA-184 — preflight de escritura fuente para los 30 idiomas

**Fecha:** 4 de diciembre de 2026  
**Área:** 2 — DATA-30 / adquisición privada de pruebas  
**Estado:** implementación y pruebas unitarias incorporadas en rama; CI pendiente de ejecución.  
**Alcance:** adaptador de obras PD/CC0 verificadas de DATA-163; no es una admisión al corpus propio.

## 1. Problema reproducido

El adaptador `acquire-human-pd-cc0-github-test-corpus.mjs` aceptaba 30 códigos de idioma, pero su preflight exigía únicamente `Script=Latin`. Esa regla impedía adquirir mediante el adaptador fuentes con escrituras no latinas aunque el registro de obra estuviera revisado y aprobado. No era un filtro adecuado para los 30 idiomas del catálogo.

## 2. Cambio implementado

El adaptador incorpora `assessExpectedSourceScript(text, baseLanguage)` y una tabla explícita para los 30 idiomas base:

- Latín: en, es, fr, de, pt, it, nl, tr, pl, sv, id, vi, ro, cs, da y no.
- Han: zh.
- Han + hiragana + katakana: ja.
- Cirílico: ru y uk.
- Árabe: ar, ur y fa.
- Hangul: ko.
- Devanagari: hi.
- Bengalí: bn.
- Griego: el.
- Hebreo: he.
- Tailandés: th.
- Tamil: ta.

Para evitar que una mención incidental o un carácter aislado permita aceptar un documento de otra escritura, el preflight exige al menos `max(100, 1 % de los puntos de código)` dentro de las escrituras declaradas para ese idioma. El coreano requiere Hangul; japonés admite la combinación habitual de Han y kana.

El resultado agregado del adaptador expone las escrituras esperadas, los puntos de código coincidentes, el total y el umbral. No expone ni copia texto fuente. El observador posterior sigue midiendo las demás escrituras y conserva la clasificación independiente `consistent`, `mixed`, `mismatch`, `unverifiable` o `partial`.

## 3. Pruebas añadidas

La suite añade fixtures sintéticos para cada uno de los 30 códigos y comprueba:

1. Que cada idioma tiene un perfil y que su escritura de prueba supera el umbral.
2. Que japonés admite Han/kana y coreano requiere Hangul.
3. Que se rechazan escritura incompatible y caracteres esperados aislados.
4. Que se rechazan texto vacío y códigos fuera del catálogo 30.

Los fixtures son contenido sintético de QA, no obras humanas, no gold y no evidencia de naturalidad lingüística. La suite completa y CI deben confirmarse sobre el commit final antes de marcar DATA-184 como validado.

## 4. Límites preservados

- No se añadió ninguna obra o registro nuevo al catálogo de fuentes.
- No se descargó ni persistió material externo con este cambio.
- El catálogo de este adaptador continúa limitado a los tags base exactos aprobados; no infiere cobertura regional a partir del idioma base.
- El preflight de escritura no demuestra por sí solo que el idioma, dialecto, autoría, edición o transcripción sean correctos. Se mantienen las verificaciones por recurso y el observador lingüístico.
- No modifica el corpus original asistido por IA ni el intake humano propio.
- No cambia G-DATA-30, G-EXTRACT-30 ni el estado de COMPRENSIÓN-30.

## 5. Próximos pasos

1. Obtener el resultado CI de la rama DATA-184 y corregir cualquier regresión.
2. Ejecutar la adquisición privada únicamente para los registros exactos que ya estén en el catálogo revisado.
3. Ampliar el catálogo por idioma después de verificar separadamente obra, autoría, edición, transcripción, jurisdicción, licencia y escritura de origen.
4. Mantener sin contabilizar los tags regionales hasta que exista una obra original y evidencia revisada para cada tag concreto.
5. Investigar cualquier resultado `mixed` o `mismatch` antes de considerar la muestra útil para validar el extractor.
