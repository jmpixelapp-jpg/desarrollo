# LNG-004 — candidatos propios de separadores numéricos por variante regional

**Fecha:** 4 de diciembre de 2026  
**Componente:** política de puntuación del runtime de Área 1  
**Versión:** `LANGUAGE_PUNCTUATION_POLICY_VERSION 0.2.6`  
**Estado:** implementado y cubierto por pruebas técnicas; revisión lingüística regional pendiente.

## Objetivo

Evitar que algunas variantes regionales hereden automáticamente los separadores numéricos del idioma base cuando el catálogo de referencia registra convenciones distintas. El cambio conserva el modelo conservador: detecta señales candidatas, no formatea números, no modifica el texto y no afirma que las reglas hayan sido aprobadas por hablantes nativos.

## Reglas candidatas incorporadas

| Tag BCP 47 exacto | Separador decimal | Agrupación | Observación |
|---|---|---|---|
| \`de-CH\` | punto \`.\` | apóstrofo ASCII \`'\` | Perfil numérico suizo alemán |
| \`de-AT\` | coma \`,\` | espacio no separable U+00A0 | Agrupación no separable |
| \`es-419\` | punto \`.\` | coma \`,\` | Convención hispanoamericana |
| \`fr-CA\` | coma \`,\` | espacio no separable U+00A0 | Difiere del separador estrecho heredado por \`fr\` |
| \`it-CH\` | punto \`.\` | apóstrofo ASCII \`'\` | Perfil numérico suizo italiano |
| \`pt-PT\` | coma \`,\` | espacio no separable U+00A0 | Diferencia frente al perfil base portugués |

Los valores se verificaron consultando la tabla oficial Unicode CLDR 49 de símbolos numéricos: [CLDR 49 — Numbers: Symbols](https://www.unicode.org/cldr/charts/48/by_type/numbers.symbols.html). En particular, la tabla distingue el punto decimal de \`de-CH\`, \`it-CH\` y \`es-419\`; el apóstrofo de agrupación para los dos tags suizos; y U+00A0 para \`de-AT\`, \`fr-CA\` y \`pt-PT\`.

Se consultó la edición CLDR 49 (publicada el 22 de octubre de 2026) y su tabla de símbolos decimales/de agrupación para contrastar estos seis tags exactos. CLDR se utilizó únicamente como referencia de consulta. No se descargó ni incorporó al repositorio ningún paquete, base de datos, código, corpus, diccionario o fixture de terceros. Las seis reglas y el selector son código original del proyecto.

## Comportamiento del runtime

- La resolución requiere coincidencia con un tag regional exacto del catálogo del proyecto; no se adivinan ni se aceptan variantes no registradas.
- Una coincidencia específica informa \`localePolicyScope: "variant-specific-candidate"\` y \`regionalVariantRulesApplied: true\`.
- Los tags regionales sin override siguen heredando la política base y lo declaran como \`base-language-inherited\`.
- Cada señal conserva su fragmento literal y los offsets UTF-16 absolutos del texto recibido.
- Los separadores decimal y de agrupación solo se proponen cuando están entre caracteres Unicode de categoría Number. No se valida la magnitud ni la agrupación de dígitos ni se interpreta el valor numérico.
- Las reglas siguen con estado \`candidate-project-rules\`; no se exponen como normativa aprobada.

## Verificación

La suite \`tests/language-punctuation-policy.test.mjs\` incluye los seis locales, comprueba los separadores y sus motivos de supresión como fronteras de oración, y verifica que los spans sean cortes exactos del texto original. También comprueba la herencia para \`de-DE\`, \`es-ES\`, \`fr-FR\` y \`pt-BR\`.

Comandos de comprobación:

\`\`\`sh
npm --prefix 1 run typecheck
npm --prefix 1 run build
npm --prefix 1 run verify:runtime-30
\`\`\`

La CI de GitHub debe confirmar el commit final antes de considerar validada la integración.

## Alcance y pendientes

El catálogo contiene 30 idiomas base y 97 tags objetivo (67 variantes regionales). Este cambio cubre seis variantes; no completa las 97. El perfil sigue en estado `technical-candidate-runtime-unvalidated`. No añade evidencia humana, revisión nativa, datos gold, reglas morfológicas ni soporte integral de idioma. Las otras variantes continúan heredando el perfil base hasta que exista evidencia suficiente y un cambio revisado y probado.
