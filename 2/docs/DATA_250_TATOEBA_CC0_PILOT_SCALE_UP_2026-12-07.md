# DATA-250 — ampliación controlada del piloto Tatoeba CC0

Fecha: 2026-12-07
Rama: `experiment/data30-tatoeba-scale-up-20261207`

## Evidencia del piloto anterior

La ejecución CI #47790425926 completó la adquisición Tatoeba y creó un checkpoint del motor propio:
- 1.558 frases originales CC0 seleccionadas en 20 idiomas base.
- 5.028 ejemplos derivados de entrenamiento.
- Cinco tareas activas: reconocimiento de idioma, sintaxis, contexto, comprensión y generación.
- Dos épocas, embedding 8 y vocabulario máximo 256.
- La evaluación reservada de reconocimiento de idioma obtuvo 9,76 % de exactitud y macro-F1 0,0089. El resultado es débil y no acredita competencia lingüística. Las métricas de secuencia son teacher-forced y tampoco acreditan calidad de generación libre.

## Cambio experimental

Para probar si el bajo resultado se debe en parte al tamaño reducido del piloto:
- se aumenta el máximo determinista de 200 a 500 frases por idioma base;
- se mantienen los splits train/dev/test separados;
- se aumenta el entrenamiento a cuatro épocas, embedding 16 y vocabulario máximo 512;
- no se modifica el export oficial CC0 ni se incorporan traducciones, audio, nombres de usuarios o datos demográficos;
- no se infieren variantes regionales ni se declara cobertura 30/30 o 97/97.

## Comparación que debe registrarse

La siguiente ejecución debe comparar con el piloto anterior:
- frases elegibles y seleccionadas por idioma;
- ejemplos por tarea y split;
- tiempo de adquisición y entrenamiento;
- pérdida por tarea y época;
- accuracy y macro-F1 de reconocimiento en dev/test;
- etiquetas no vistas y matriz de confusión;
- tamaño del checkpoint y vocabulario.

## Criterio de interpretación

La ampliación solo se considera útil si mejora métricas reservadas sin romper splits, procedencia, límites de recursos ni privacidad. Una reducción de loss de entrenamiento no basta. Si la evaluación continúa cerca del azar, se debe rediseñar la representación/tokenización o el objetivo de reconocimiento antes de escalar más.

## Estado

- Implementación preparada en esta rama.
- CI y adquisición/entrenamiento de la ampliación pendientes.
- No se declara todavía ninguna mejora de calidad.

## Resultado medido de la ampliación (run #47790934363)

- Filas de fuente: 562.315.
- Frases originales elegibles CC0: 86.963.
- Frases originales admitidas por el límite equilibrado: 2.959.
- Idiomas base representados: 20.
- Ejemplos de entrenamiento derivados: 9.608.
- Checkpoint creado; cuatro épocas, embedding 16 y vocabulario 512 en esa ejecución.
- Dev: accuracy 8,97 %, macro-F1 0,8235 %.
- Test: accuracy 10,81 %, macro-F1 0,9756 %.

La macro-F1 y la exactitud siguen siendo insuficientes. El aumento de frases no corrigió el problema de representación del clasificador; DATA-251 prueba una rama de n-gramas Unicode para abordar ese cuello de botella. Los resultados de DATA-251 deben medirse en una ejecución nueva y no se atribuyen a este run.
