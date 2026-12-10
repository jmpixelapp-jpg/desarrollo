# DATA-213 — versión 3: ampliar supervisión débil de memoria y causalidad en doce idiomas

**Fecha inicial:** 8 de diciembre de 2026  
**Ampliación:** 10 de diciembre de 2026  
**Área:** 3 — motor neuronal multitarea / preparación del corpus externo  
**Estado:** lexicones y pruebas añadidos; CI pendiente.

## Evidencia del entrenamiento combinado

El reporte RNN de la ejecución `48097950997` incorporó 4.240 ejemplos externos en 30 obras y ocho tareas, todos train-only. Aun así, el soporte positivo de calibración fue bajo:
- Memoria: 41 positivos de entrenamiento y 5 de calibración.
- Causalidad: 60 positivos de entrenamiento y 4 de calibración.
- El modelo no predijo positivos en memoria ni causalidad durante la evaluación weak-label.

Esto no demuestra que los textos carezcan de memoria o causalidad: muestra que el lexicón débil no detectó suficientes señales explícitas para aprender y calibrar esos patrones.

## Corrección

Se amplían `SIGNALS` y `SCRIPT_SIGNALS` con formas y expresiones adicionales para:
- Turco: `hatırlamak`, `anımsamak`, `unutmak`; `çünkü`, `bu yüzden`, `dolayısıyla`, `nedeniyle`.
- Indonesio: `ingat`, `teringat`, `mengenang`, `lupa`; `karena`, `sehingga`, `akibatnya`.
- Persa: `به یاد آورد`, `خاطره`, `فراموش`; `زیرا`, `بنابراین`, `در نتیجه`.
- Hebreo: `זכר`, `נזכר`, `שכח`; `בגלל`, `לכן`, `כתוצאה מכך`.
- Tailandés: `จำได้`, `ระลึก`, `ความทรงจำ`, `ลืม`; `เพราะ`, `ดังนั้น`, `เนื่องจาก`.

La procedencia de la anotación se versiona como `narrative-cue-supervision-v2`.

## Pruebas y límites

- Pruebas específicas de memoria y causalidad para los cinco idiomas.
- Se mantienen las ocho tareas y la separación train/calibration/test.
- Las señales siguen siendo weak labels deterministas, no anotación humana gold.
- Los corpus externos permanecen train-only; no se mueve material externo a calibración ni evaluación.
- La mejora se acepta solo si el próximo entrenamiento aumenta soporte positivo y mejora recall/F1 sin degradar balanced accuracy de forma injustificada.


## Versión 3 — ampliación a siete idiomas adicionales (2026-12-10)

Se añaden patrones léxicos y frases de memoria y causalidad para:
- Neerlandés: `herinnerde zich`, `herinnering`, `geheugen`, `vergat`, `vergeten`; `omdat`, `daardoor`, `als gevolg`, `waardoor`.
- Polaco: `przypomniała sobie`, `wspomnienie`, `pamięć`, `zapomniała`; `ponieważ`, `dlatego`, `w wyniku`, `z powodu`.
- Sueco: `mindes`, `kom ihåg`, `glömde`, `minne`; `eftersom`, `därför`, `på grund av`, `till följd av`.
- Rumano: `și-a amintit`, `își amintea`, `amintire`, `memorie`; `deoarece`, `pentru că`, `din cauza`, `ca urmare`.
- Danés: `huskede`, `glemte`, `hukommelse`; `fordi`, `derfor`, `på grund af`, `som følge af`.
- Noruego: `husket`, `mintes`, `minne`, `glemte`; `fordi`, `derfor`, `på grunn av`, `som følge av`.
- Urdu: `یاد آیا`, `یاد رکھا`, `یادداشت`, `بھول گیا`; `کیونکہ`, `اس لیے`, `لہذا`, `کے باعث`.

La prueba automatizada cubre los siete idiomas y las dos tareas. La CI Área 3 del commit correspondiente aprobó 3.071/3.071 pruebas. Estos patrones generan supervisión débil reproducible, no etiquetas semánticas adjudicadas: una conjunción causal no demuestra por sí sola causalidad real y una mención de memoria no acredita continuidad de identidad. Se conserva el estado `weak` y la separación de test.

## Evidencia de entrenamiento y siguiente comparación

El entrenamiento DATA-77 v0.8.0 se ejecutó de nuevo con el mismo seed y presupuesto y reprodujo los resultados anteriores; la ampliación de señales no alteró las métricas del modelo base. El informe externo v0.8.0 disponible contiene 2.465 ejemplos externos de 33 obras, todos train-only; en su evaluación con weak labels, memory recall fue 0%, causal recall 3,81% y coherence recall 0%. La nueva adquisición Tatoeba CC0/Wikisource ha superado sus gates de derechos, privacidad y secuenciación, y el paquete externo está preparado fuera del repositorio para el entrenamiento integrado. La siguiente ejecución comparará la candidata v0.9.0 con el baseline bajo el mismo presupuesto. No se declara mejora hasta tener el informe.


## v0.9.0 — resultado comparativo de entrenamiento real (2026-12-10)

Se compararon v0.8.0 y v0.9.0 con el mismo paquete externo de 2.536 ejemplos de 33 obras (todos train-only), DATA-77, semilla 3012026, 94 tokens de contexto, 2 épocas y particiones idénticas. El holdout DATA-77 mantuvo 1.496 ejemplos de calibración y 10.368 de evaluación, separados por obra.

| Métrica macro sobre ocho tareas | v0.8.0 | v0.9.0 |
|---|---:|---:|
| Recall positivo (weak labels) | 19,04 % | 29,30 % |
| Precisión positiva (weak labels) | 11,54 % | 24,74 % |
| F1 macro (weak labels) | 47,44 % | 49,72 % |
| Exactitud balanceada macro | 47,91 % | 51,30 % |

Recall positivo por tarea v0.9.0: character 10,53%; memory 26,80%; event 33,58%; dialogue 28,31%; reference 74,33%; temporal 42,25%; causal 6,50%; coherence 12,06%. Las ganancias macro son reproducibles bajo el mismo presupuesto, pero las debilidades de causalidad, coherencia y personajes siguen siendo grandes; memory/causal/coherence precision sigue baja. La evidencia es concordancia con weak labels, no gold humano ni comprensión narrativa certificada.

La adquisición externa representa 30 idiomas base, pero solo 30/97 tags exactos (30,93%). El 30/97 del conjunto combinado se debe también al corpus original DATA-77; no atribuirlo al corpus externo.

## v0.9.1 — siguiente corrección del pipeline

La revisión del informe identificó que solo 30 ventanas locales de evidencia se habían añadido y todas procedían de escritos originales del proyecto; los positivos externos largos no se dividían en ventanas locales aunque fueran train-only y tuvieran derechos y anotación weak verificados. Se amplía el generador para admitir como máximo una ventana por ejemplo externo positivo únicamente cuando existe manifiesto con checksum, permiso de entrenamiento, cuatro capas de derechos, anotación weak verificada y continuidad por obra/offset. Los ejemplos source-annotation, sin revisión de derechos, negativos, calibration y test quedan excluidos. Los offsets de secuencia se desplazan al inicio real de cada ventana. El informe de entrenamiento expone pesos por idioma/variante para auditoría.


## v0.9.1 — fallo de offsets y corrección v0.9.2

La primera ejecución externa v0.9.1 superó adquisición, gates de derechos y preparación del paquete, pero el motor rechazó algunas ventanas porque compartían el offset inicial del span original con un texto derivado distinto. La ejecución se marca como fallida; no se conserva ni promueve checkpoint.

v0.9.2 construye un índice por obra/capítulo/offset de origen, conserva el texto asociado a cada posición y omite cualquier ventana externa que reutilice un offset ocupado por un texto distinto. Las ventanas idénticas de una misma posición entre tareas pueden compartir offset; los fragmentos distintos no. Se añadió una prueba específica para el conflicto de offset cero. Se conserva la validación estricta del paquete y no se fabrican offsets.


## v0.9.2 — resultado real y trade-off de ventanas externas

El entrenamiento externo v0.9.2 terminó correctamente con 2.536 ejemplos externos, 33 obras, 6.456 train combinados, 1.496 calibration y 10.368 test. Se añadieron 264 ventanas train-only (30 project-original y 234 external-corpus). El contexto seleccionado bajó de 94 a 90 tokens por el presupuesto de cómputo.

Comparado con v0.9.0 bajo el mismo holdout y semilla: recall positivo macro 29,30%→43,83% (+14,54 puntos), balanced accuracy macro 51,30%→52,42% (+1,12), pero precisión positiva macro 24,74%→19,22% (-5,52) y F1 macro 49,72%→46,28% (-3,44). El recall de memory/causal/coherence subió, pero las ventanas en dialogue/reference/temporal degradaron F1 de tareas que ya eran más fuertes y el contexto perdió cuatro tokens. v0.9.2 queda como candidato orientado a recall, no como mejor modelo general; v0.9.0 conserva el mejor F1 macro.

## v0.9.3 — ventanas externas selectivas

Se restringen las ventanas externas a las cabezas de menor recall observadas en v0.9.0: character, memory, event, causal y coherence. Se excluyen dialogue, reference y temporal de la ampliación externa para conservar su distribución y presupuesto de contexto; los escritos originales del proyecto siguen usando sus ventanas previas. Máximo una ventana externa por ejemplo, offsets estrictos y etiquetas weak. El objetivo es mantener la ganancia de recall de las cabezas débiles sin degradar las tareas fuertes ni reducir tanto el contexto.


## v0.9.3 — resultado comparativo con ventanas externas selectivas (2026-12-10)

Entrenamiento real completado con 2.536 ejemplos externos de 33 obras (train-only), 6.336 ejemplos de entrenamiento combinados, 1.496 calibration y 10.368 test. Seed 3012026, 92 tokens, 2 épocas. Se añadieron 144 ventanas train-only: 30 de textos originales del proyecto y 114 externas, restringidas a character (25), memory (23), event (5), causal (41) y coherence (20). No se generaron ventanas externas para dialogue, reference ni temporal.

| Métrica macro sobre ocho tareas | v0.9.0 | v0.9.2 | v0.9.3 |
|---|---:|---:|---:|
| Recall positivo (weak labels) | 29,30 % | 43,83 % | **44,53 %** |
| Precisión positiva (weak labels) | 24,74 % | 19,22 % | **22,99 %** |
| F1 macro (weak labels) | **49,72 %** | 46,28 % | 47,40 % |
| Exactitud balanceada macro | 51,30 % | 52,42 % | **54,25 %** |

v0.9.3 domina v0.9.2 en las cuatro métricas. Frente a v0.9.0, eleva recall +15,23 puntos y balanced accuracy +2,95, pero reduce precisión -1,75 y F1 -2,32. Por ello se conservan v0.9.0 (mejor F1 macro) y v0.9.3 (mejor recall/balanced accuracy) como candidatos experimentales distintos; ninguno es gold ni producción.

Recall por tarea v0.9.3: character 10,53%; memory 69,07%; event 39,55%; dialogue 66,27%; reference 32,92%; temporal 41,78%; causal 36,59%; coherence 59,57%. La precisión sigue siendo baja en memory (11,67%), event (11,42%), dialogue (13,87%), temporal (13,38%), causal (13,47%) y coherence (15,27%). Las evaluaciones siguen basadas en weak labels; se requiere gold humano independiente.

La adquisición externa cubre 30 idiomas base y 30/97 tags exactos (30,93%). El conjunto combinado DATA-77 + externo conserva cobertura declarada de 30 idiomas/97 tags, pero esto no significa que el corpus externo contenga 97 variantes. goldEvaluation=false y productionEligible=false.
