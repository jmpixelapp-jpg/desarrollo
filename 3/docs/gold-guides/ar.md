# Anexo gold — Árabe (`ar`)

**Versión:** 0.1.0 · **Estado:** `draft-unreviewed` · **Fecha:** 2026-12-01  
**No aprobado:** requiere dos revisiones lingüísticas independientes y adjudicación por persona distinta.

## 1. Alcance de variante

Etiquetas target agrupadas en este anexo: `ar`, `ar-EG`, `ar-SA`, `ar-MA`, `ar-AE`.

Estas etiquetas son objetivos de cobertura, no prueba de que sus diferencias lingüísticas estén caracterizadas. No extrapolar una norma de una variante a otra. El subtag regional no basta para decidir vocabulario, ortografía, gramática ni registro.

## 2. Perfil técnico heredado

- Escritura esperada para inspección superficial: **Arab**.
- Dirección predominante del perfil: **rtl**.
- Modelo de tokenización superficial: **space-delimited**.
- Foco de revisión que debe cubrir este anexo: Diacríticos opcionales, clíticos, variantes dialectales, vocalización y controles RTL.

Estos valores son metadatos de auditoría, no detección de idioma ni reglas lingüísticas. El texto mixto, préstamos, nombres propios, citas y transliteraciones requieren revisión contextual.

## 3. Preservación Unicode y extracción

- Mantener intacto el snapshot original y sus offsets UTF-16.
- Comparar NFC de forma informativa; nunca normalizar destructivamente el original.
- No cortar pares sustitutos, secuencias combinantes ni unidades gráficas durante anotación.
- Conservar diacríticos y signos propios de la escritura; no convertir a ASCII.
- Conservar ZWJ/ZWNJ, marcas de dirección y controles bidi hasta que un especialista determine su función.
- Registrar U+FFFD, sustitutos aislados, controles inesperados y mezclas de finales de línea como hallazgos técnicos; no inferir por ellos un error lingüístico.

## 4. Preguntas que deben resolver especialistas

1. ¿Qué normas ortográficas/editoriales concretas se aceptan para cada etiqueta del apartado 1 y cuáles se consideran variantes legítimas?
2. ¿Cómo se anotan nombres, préstamos, alternancia de escrituras, citas y transliteraciones?
3. ¿Cuál es la unidad de segmentación para cada una de las nueve tareas gold y cómo se marcan límites ambiguos?
4. ¿Qué rasgos son obligatorios, opcionales o no observables en texto plano?
5. ¿Qué diferencias regionales deben recibir etiquetas distintas y cuáles se documentan como alternativas válidas?
6. ¿Qué casos requieren abstención por falta de contexto?

## 5. Lista técnica específica

1. Conservar marcas y controles bidi
2. el script no identifica dialecto. Definir por separado árabe estándar y variedades cuando el corpus lo requiera.

## 6. Aprobación pendiente

- [ ] Directriz por variante y tarea revisada por dos especialistas.
- [ ] Taxonomía positiva/negativa/ambigua/abstención versionada.
- [ ] Casos de prueba originales propios revisados; sin material de terceros.
- [ ] Doble anotación independiente y adjudicación con identidad verificada por proceso externo.
- [ ] Revisión de sesgos, cobertura y falsos positivos.
- [ ] Evidencia y versión archivadas sin modificar el snapshot.

**Estado final de este anexo:** `draft-unreviewed`. No produce gold, no acredita competencia lingüística y no modifica los contadores de adquisición.
