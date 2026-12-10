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
