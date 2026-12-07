# DATA-257 — evaluación de traducción por dirección lingüística

Fecha: 2026-12-07
Rama: `experiment/data30-char-ngram-language-head-20261207`

## Cambio

El evaluador de secuencias ahora conserva un acumulador por par fuente→destino para la tarea `translation`. El informe `perLanguageDirection` devuelve para cada dirección:
- número de ejemplos;
- unidades/tokenes puntuados;
- loss media;
- token accuracy;
- exact match rate por frase.

Los splits se mantienen independientes y la evaluación sigue siendo teacher-forced; las métricas no actualizan pesos.

## Motivo

Un promedio global de traducción puede ocultar direcciones difíciles o asimetrías entre pares. Las métricas por dirección permiten comparar, por ejemplo, en→zh frente a zh→en, sin declarar que seis idiomas o 30 direcciones estén cubiertos si faltan ejemplos.

## Pruebas

El test de evaluación reserva pares es→en y en→es y verifica que se informen de forma independiente con valores finitos y tasas dentro de [0,1].

## Estado y límites

Código y prueba añadidos; CI pendiente. Token accuracy y exact match teacher-forced no sustituyen BLEU/chrF ni evaluación humana de traducción libre. No es evidencia de comprensión semántica.
