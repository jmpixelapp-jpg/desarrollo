# RUNTIME-30 — separadores numéricos por locale

**Área:** Carpeta 1 · **Rama:** `main` · **Estado:** reglas candidatas implementadas y sometidas a CI; revisión lingüística humana pendiente.

## Qué se incorporó

La política de puntuación de primera parte ahora distingue tres tipos de señales numéricas:
- `decimal-separator`: separador decimal candidato del idioma base;
- `numeric-group-separator`: agrupador de millares candidato;
- `sentence-terminal` / `clause-separator`: signos terminales y separadores discursivos ordinarios, cuando no están entre dígitos.

El clasificador comprueba los caracteres inmediatamente adyacentes con la categoría Unicode `Number`. No convierte el número, no normaliza la fuente y no elimina la puntuación. Los spans continúan expresados en offsets UTF-16 absolutos.

## Idiomas incluidos

Se configuraron entradas específicas para los 30 idiomas base del catálogo. Algunos ejemplos de candidatos:

| Locale base | Decimal | Agrupación |
|---|---|---|
| Inglés (`en`) | `.` | `,` |
| Español (`es`) | `,` | `.` |
| Alemán (`de`) | `,` | `.` |
| Francés (`fr`) | `,` | espacio estrecho / espacio no separable |
| Turco (`tr`) | `,` | `.` |
| Árabe (`ar`) | `٫` | `٬` |
| Urdu (`ur`) | `٫` | `٬` |
| Chino (`zh`) | `.` / `．` | `,` / `，` |
| Japonés (`ja`) | `.` / `．` | `,` / `，` |

La tabla de código incluye además los otros idiomas: ruso, portugués, italiano, neerlandés, hindi, bengalí, polaco, sueco, persa, indonesio, vietnamita, griego, hebreo, ucraniano, rumano, checo, tailandés, danés, noruego y tamil.

## Cobertura de pruebas ampliada — 2026-12-03

La política se versionó como **0.2.0** al introducir separadores decimales y de agrupación. Además de los ocho formatos regionales representativos, una prueba recorre las **30 políticas base**, toma sus separadores declarados y verifica que el separador decimal, el agrupador y el terminador de oración producen señales distintas con offsets UTF-16 exactos.

La API pública `processLanguageDocument` también tiene casos integrados de documentos para inglés, español, alemán, francés, árabe, urdu y chino, comprobando que las señales numéricas se exponen en el perfil de puntuación sin alterar la fuente. El build/CI de esta nueva tanda está en curso; no atribuir PASS hasta que concluya.

## Verificación añadida

Las pruebas cubren:
- presencia de reglas decimal/agrupación en las 30 políticas;
- formatos sintéticos representativos de ocho idiomas y escrituras;
- puntuación decimal y agrupación que no deben convertirse en límites de oración;
- offsets UTF-16 absolutos con marcas, signos y escrituras no latinas;
- ejecución a través de `processLanguageDocument`, no solo de la función aislada.

Comando de pruebas de la carpeta:

```powershell
npm run typecheck --prefix 1
npm run build --prefix 1
node --test 1/tests/language-punctuation-policy.test.mjs 1/tests/language-document-runtime.test.mjs
```

## Alcance de variantes regionales expuesto por la API — 2026-12-03

La señal de salida ahora declara `language.isVariant`, `localePolicyScope` y `regionalVariantRulesApplied`. Para un tag base (por ejemplo `es`) el scope es `base-language-native`; para variantes aceptadas como `de-CH`, `fr-CA`, `es-MX`, `en-GB`, `pt-BR` y `zh-Hant`, el scope es `base-language-inherited` y `regionalVariantRulesApplied=false`.

Esto evita presentar el soporte de un tag catalogado como si existieran reglas numéricas regionales propias. La API conserva el locale solicitado y el idioma base, aplica de momento los separadores declarados para el idioma base y expone esa limitación a los consumidores.

Pruebas nuevas: análisis aislado y procesamiento público de documentos para seis variantes regionales, con reconstrucción exacta de la fuente. No se está afirmando que esas reglas base heredadas sean la notación normativa de cada región.

## Límites que permanecen

Estas son **reglas candidatas deterministas**, no reglas oficiales completas ni datos `gold`. La clasificación de un carácter entre dos dígitos no determina por sí sola si el número expresa decimal, agrupación, versión, rango u otra convención. También faltan revisión por variantes regionales, numerales ordinales, casos mixtos y evaluación nativa. El runtime conserva la fuente y expone señales; no afirma comprensión numérica ni reescribe documentos.


## Prueba de cifras nativas y puntuación final — 2026-12-03

Se agregaron regresiones integradas para Tamil, Urdu, hindi y árabe con dígitos nativos, signos negativos, símbolos monetarios, porcentaje/por mil y terminadores propios de cada escritura. Cada caso comprueba que el separador decimal y el agrupador se etiquetan como señales numéricas sin convertirse en límites de oración, mientras el signo terminal final sí queda habilitado. Se verifican los offsets UTF-16 absolutos y los fragmentos literales de la fuente.

Los casos son pruebas sintéticas de cableado y clasificación; no certifican notación regional, significado monetario ni calidad lingüística humana.
