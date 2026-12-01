# Anexo gold — Noruego (Bokmål/Nynorsk) (`no`)

**Versión:** 0.1.0 · **Estado:** `draft-unreviewed` · **Fecha:** 2026-12-01  
**No aprobado:** requiere dos revisiones lingüísticas independientes y adjudicación por persona distinta.

## 1. Alcance de variante

Etiquetas target agrupadas en este anexo: `no`, `no-NO`, `nb`, `nb-NO`, `nn`, `nn-NO`.

Estas etiquetas son objetivos de cobertura, no prueba de que sus diferencias lingüísticas estén caracterizadas. No extrapolar una norma de una variante a otra. El subtag regional no basta para decidir vocabulario, ortografía, gramática ni registro.

## 2. Perfil técnico heredado

- Escritura esperada para inspección superficial: **Latn**.
- Dirección predominante del perfil: **ltr**.
- Modelo de tokenización superficial: **space-delimited**.
- Foco de revisión: Separación Bokmål/Nynorsk y variantes nb/nn, léxico y flexión.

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

1. Mantener nb y nn como etiquetas distintas aunque el catálogo de corpus las agrupe bajo no
2. nunca colapsar gold entre ambas.

## 6. Aprobación pendiente

- [ ] Directriz por variante y tarea revisada por dos especialistas.
- [ ] Taxonomía positiva/negativa/ambigua/abstención versionada.
- [ ] Casos de prueba originales propios revisados; sin material de terceros.
- [ ] Doble anotación independiente y adjudicación con identidad verificada por proceso externo.
- [ ] Revisión de sesgos, cobertura y falsos positivos.
- [ ] Evidencia y versión archivadas sin modificar el snapshot.

**Estado final:** `draft-unreviewed`. No produce gold, no acredita competencia lingüística y no modifica los contadores de adquisición.


## 7. Criterios operativos de las ocho dimensiones — borrador no aprobado

Criterios en forma de preguntas para especialistas; no son normas lingüísticas aprobadas. Cada juicio registra `pass`, `fail` o `uncertain`, justificación y evidencia minimizada.

1. **naturalness:** ¿La construcción completa suena idiomática en esta variante y en este género? Registrar juicios contextuales y alternativas, no preferencias personales. Distinguir bokmål/nynorsk cuando corresponda, morfología, léxico, formas escritas y variantes locales sin colapsar nb y nn.
2. **orthography:** ¿Grafías, diacríticos, segmentación, puntuación y Unicode corresponden a la convención local documentada? Registrar formas válidas alternativas. Distinguir bokmål/nynorsk cuando corresponda, morfología, léxico, formas escritas y variantes locales sin colapsar nb y nn.
3. **grammar:** ¿Morfología, concordancia, orden y relaciones sintácticas son aceptables en este contexto? Distinguir error de variación legítima. Distinguir bokmål/nynorsk cuando corresponda, morfología, léxico, formas escritas y variantes locales sin colapsar nb y nn.
4. **lexicalFit:** ¿Las palabras y colocaciones expresan el sentido previsto en esta variante? Marcar falsos amigos, regionalismos y términos ambiguos. Distinguir bokmål/nynorsk cuando corresponda, morfología, léxico, formas escritas y variantes locales sin colapsar nb y nn.
5. **pragmatics:** ¿Registro, cortesía, implicaturas, turnos y tratamiento son adecuados para interlocutores y propósito? Distinguir bokmål/nynorsk cuando corresponda, morfología, léxico, formas escritas y variantes locales sin colapsar nb y nn.
6. **regionalFit:** ¿La evidencia permite atribuir la forma a este tag exacto? No inferir región por identidad, país o estereotipo; permitir no concluyente. Distinguir bokmål/nynorsk cuando corresponda, morfología, léxico, formas escritas y variantes locales sin colapsar nb y nn.
7. **originality:** ¿Hay evidencia suficiente de producción original y no de copia o traducción de semilla? La impresión estilística no basta: registrar evidencia externa. Distinguir bokmål/nynorsk cuando corresponda, morfología, léxico, formas escritas y variantes locales sin colapsar nb y nn.
8. **privacy:** ¿Se excluyen identificadores, datos personales y detalles sensibles? ¿La minimización y el consentimiento cubren el uso previsto? Distinguir bokmål/nynorsk cuando corresponda, morfología, léxico, formas escritas y variantes locales sin colapsar nb y nn.

La aceptación exige `pass` en las ocho dimensiones; cualquier `fail` o `uncertain` bloquea. Originalidad y privacidad requieren evidencia de procedencia, consentimiento y minimización. El revisor puede abstenerse. Pendiente de aprobación humana para cada variante exacta; no se hereda entre tags.
