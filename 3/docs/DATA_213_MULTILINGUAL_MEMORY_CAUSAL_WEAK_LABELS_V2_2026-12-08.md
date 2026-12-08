# DATA-213 — ampliar supervisión débil de memoria y causalidad en cinco idiomas

**Fecha:** 8 de diciembre de 2026  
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
