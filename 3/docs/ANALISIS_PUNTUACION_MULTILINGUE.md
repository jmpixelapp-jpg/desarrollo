# Auditoría de puntuación multilingüe

**Módulo:** `src/multilingual-punctuation-analysis.ts`  
**Pruebas:** `tests/multilingual-punctuation-analysis.test.mjs`  
**Versión:** 0.1.0

## Alcance implementado

Auditoría determinista de superficie para los 30 códigos base del proyecto:
- Perfiles de lenguas con separación por espacios: detecta espacio antes de coma/punto, posible ausencia de espacio después de signos y repeticiones consecutivas.
- Perfil francés: añade candidato de espaciado antes de `; : ? !`.
- Chino, japonés y tailandés: no impone reglas de espacios entre signos/palabras; solo informa repeticiones literales.
- Cada hallazgo incluye tipo, fragmento, signo observado/esperado, explicación y offsets UTF-16 del texto original.

## Criterio conservador

Los resultados son candidatos editoriales, nunca correcciones automáticas. Se excluyen decimales de la regla de punto sin espacio posterior. La repetición de signos puede ser expresiva; se informa para revisión. No se interpreta abreviación, cita, poesía, diálogo ni convención de editorial.

## Limitaciones

No es corrector ortográfico ni gramatical, no detecta idioma, no evalúa sintaxis ni semántica y no prueba calidad lingüística real. Los perfiles aún no están calibrados con corpus humano original ni gold. La cobertura estructural de 30 códigos no acredita 30 idiomas validados.

## Pruebas

Fixtures sintéticos redactados para pruebas de regresión; no representan corpus humano ni fuentes externas.
