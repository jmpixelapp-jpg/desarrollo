> **ACLARACIÓN NORMATIVA DATA-189 — 2026-12-06:** los perfiles ortográficos son señales técnicas y no validación lingüística. Su ampliación y evaluación se realizan mediante el protocolo IA DATA-189 por idioma/variante; no se requiere revisión nativa humana. La procedencia, autoría, derechos y privacidad siguen siendo controles distintos. La frase «revisión competente» en esta ficha debe leerse como evaluación IA trazable, no como dependencia de un revisor humano.

# DATA-49 — señales ortográficas candidatas de adquisición en 30 idiomas (0.1.0)

**Área:** 2 — adquisición de datos originales y señales escriturales  
**Módulo:** `src/source-language-orthographic-evidence.ts`  
**Integración:** `src/source-language-variant-acquisition.ts`  
**Entradas:** DATA-46 texto individual y DATA-47 corpus JSONL  
**Cobertura de perfiles:** 30 idiomas base

## Objetivo

Añadir una capa de observación ortográfica conservadora al recorrido de adquisición. No debe confundir escritura con identificación de idioma, ni marcadores candidatos con validación lingüística. El módulo observa secuencias grapémicas escritas en el texto original y devuelve contadores y advertencias, sin transformar el texto.

## Cobertura de los 30 perfiles

El catálogo de este módulo define 30 perfiles propios:
- 16 idiomas cuentan con conjuntos pequeños de grafemas candidatos.
- 14 idiomas permanecen en modo de solo perfil de escritura, porque no hay un conjunto candidato suficientemente seguro en esta versión.

Los conjuntos candidatos actuales son:
- Español: ñ, Ñ, ¿, ¡.
- Francés: œ, Œ, æ, Æ.
- Alemán: ß, ẞ.
- Ruso: ё, Ё.
- Portugués: ã, Ã, õ, Õ.
- Urdu: ٹ, ڈ, ڑ, ں, ھ.
- Turco: ı, İ, ğ, Ğ, ş, Ş.
- Polaco: ą, ć, ę, ł, ń, ś, ź, ż y mayúsculas.
- Sueco: å, ä, ö y mayúsculas.
- Persa: پ, چ, ژ, گ.
- Vietnamita: ă, â, đ, ê, ô, ơ, ư y mayúsculas.
- Ucraniano: і, ї, є, ґ y mayúsculas.
- Rumano: ă, â, î, ș, ț y mayúsculas.
- Checo: č, ď, ě, ň, ř, š, ť, ů, ž y mayúsculas.
- Danés y noruego: æ, ø, å y mayúsculas.

Los conjuntos franceses, persas y nórdicos pueden compartir caracteres con idiomas próximos. La salida los marca expresamente como `shared-family-candidate-set`. El resto se mantiene como evidencia candidata, no exclusiva.

Los idiomas inglés, chino, japonés, italiano, árabe, coreano, neerlandés, hindi, bengalí, indonesio, griego, hebreo, tailandés y tamil conservan `script-profile-only` en esta capa. Chino mantiene por separado la evidencia de escritura y el contraste simplificado/tradicional limitado de DATA-48.

## API y resultados

- `getSourceLanguageOrthographicEvidenceProfile(language)` devuelve el perfil estático versionado de la lengua.
- `assessDeclaredSourceLanguageOrthographicEvidence(language, text)` devuelve un recuento de marcadores candidatos visibles.

Estados:
- `markers-observed`: al menos un grafema candidato está presente.
- `no-marker-observed`: el perfil tiene candidatos, pero no se observan en esta muestra.
- `script-profile-only`: el perfil no usa marcadores ortográficos candidatos.

El resultado contiene `profileId`, `evidenceMode`, `evidenceStrength`, recuento total, número de marcadores distintos, sus puntos de código Unicode numéricos y una advertencia. No devuelve glifos literales, texto completo, spans ni offsets.

La evaluación de variante incorpora este resultado en `baseLanguageOrthographicEvidence`; por tanto, los informes DATA-46 y DATA-47 lo transportan automáticamente. Los informes JSONL mantienen una entrada por documento y no incluyen superficies fuente.

## Límites y advertencias

- Un marcador no identifica por sí solo una lengua; puede aparecer en préstamos, nombres, citas, transliteraciones o texto multilingüe.
- La ausencia de marcadores no implica incompatibilidad con una lengua.
- El perfil no detecta automáticamente el idioma ni la variante.
- Las señales se comparan mediante una vista temporal NFC para que grafemas canónicamente equivalentes puedan coincidir; el texto fuente, los bytes, hashes, offsets y JSONL almacenado no se modifican. El informe devuelve solo puntos de código numéricos.
- Los marcadores no son un corpus, diccionario, modelo ni gold.
- Los perfiles son señales iniciales del proyecto, pendientes de ampliación con muestras originales y revisión competente por idioma/variante.

## Pruebas

La suite `tests/source-language-orthographic-evidence.test.mjs` valida:
1. Un perfil para cada uno de los 30 idiomas.
2. La distinción de 16 perfiles con candidatos y 14 de solo escritura.
3. Muestras positivas por cada conjunto candidato.
4. Modo script-only en las otras 14 lenguas.
5. Ausencia de marcadores, repetición y conteo de marcadores distintos.
6. Inclusión de evidencia ortográfica en la evaluación por variante.
7. Rechazo de entradas inválidas y ausencia de normalización automática.

Las muestras de prueba son fixtures sintéticos de QA. No se contabilizan como corpus humano.

## Puertas y continuidad

DATA-49 mejora la medición de señales de adquisición, pero no acredita autoría, titularidad, derechos, privacidad, revisión humana ni calidad lingüística. No genera datos narrativos ni acepta recursos automáticamente. G-DATA-30 permanece 0/30; G-EXTRACT-30 permanece 0/30; interpretación BLOQUEADA.

Siguiente P0: medir estos perfiles con documentos originales internos autorizados de todas las variantes, registrar falsos positivos/ausencias y ampliar los conjuntos solamente después de evidencia específica. Mantener sin cambios los estados de perfiles sin señales fiables.

## Actualización de privacidad DATA-50

Los recibos DATA-49 no exponen los glifos de los marcadores observados: informan puntos de código numéricos. La coincidencia reconoce representaciones canónicamente equivalentes con una vista NFC temporal, sin alterar ni almacenar texto normalizado. Ver `DATA_50_CANONICAL_UNICODE_ORTHOGRAPHIC_MATCHING_0.1.0.md`.
