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

## Límites que permanecen

Estas son **reglas candidatas deterministas**, no reglas oficiales completas ni datos `gold`. La clasificación de un carácter entre dos dígitos no determina por sí sola si el número expresa decimal, agrupación, versión, rango u otra convención. También faltan revisión por variantes regionales, numerales ordinales, casos mixtos y evaluación nativa. El runtime conserva la fuente y expone señales; no afirma comprensión numérica ni reescribe documentos.
