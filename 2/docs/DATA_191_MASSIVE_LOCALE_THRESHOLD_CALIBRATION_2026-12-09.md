# DATA-191 — calibración de umbral por locale para la cabeza MASSIVE de slots

**Fecha:** 9 de diciembre de 2026  
**Área:** 2 — DATA-30, entrenamiento y evaluación neuronal  
**Estado:** implementación y prueba unitaria añadidas; pendiente de entrenamiento CI para medir el efecto.

## Evidencia de la ejecución DATA-190

Workflow [48202480534](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48202480534), commit `43274a807307dd393fe99d48f0e4fd24e801bfb0`, terminó correctamente. El artefacto agregado fue inspeccionado directamente.

- MASSIVE 1.1, CC BY 4.0; 479.109 ejemplos, con 333.906 train, 58.957 validation y 86.246 test.
- Cabeza de intención: 10 épocas; la adquisición y el informe terminaron correctamente.
- Cabeza de presencia: 55 tipos de slot, 4 épocas y relación de muestreo negativo 4:1.
- Slots: validation micro-F1 0,059935 y macro-F1 0,180028; test micro-F1 0,058360 y macro-F1 0,183528.
- Comparación con DATA-189: test micro-F1 pasó de 0,057079 a 0,058360 y macro-F1 de 0,176418 a 0,183528. La mejora es pequeña y no corrige la precisión deficiente: el informe muestra muchos más falsos positivos que verdaderos positivos en numerosos locales.
- Inglés (`en-US`) presentó soporte cero de slots en el test reportado, aunque hubo predicciones; requiere investigar la disponibilidad de anotaciones y no debe interpretarse como calidad medida para ese locale.

La cabeza sigue siendo experimental: predice presencia de tipo de slot, no límites de spans ni valores. No debe promoverse como extractor fiable.

## Corrección DATA-191

La calibración anterior seleccionaba un umbral por tipo de slot usando todos los locales combinados. Eso ocultaba diferencias de prevalencia y distribución entre escrituras/idiomas. Ahora:

1. Se calcula un umbral global por slot exclusivamente con validation.
2. Se calcula además un umbral por combinación locale-slot usando validation del locale correspondiente.
3. Para combinaciones con menos de 20 positivos de validación, se reutiliza el umbral global del slot para evitar sobreajuste de muestras pequeñas.
4. La evaluación de validation/test selecciona el umbral del locale correspondiente; test no participa en la calibración.
5. La inferencia acepta un locale opcional y usa sus umbrales guardados. Si no se proporciona, conserva el comportamiento global compatible.
6. Se añadió una prueba que verifica selección por locale, fallback global y rechazo de locales desconocidos.

## Validación pendiente y criterios

La nueva ejecución CI debe confirmar que el modelo serializa todos los umbrales, que las pruebas pasan y medir en test sellado micro/macro-F1, precisión, recall y falsos positivos por locale. No se afirmará mejora hasta comparar el nuevo informe con DATA-190. Si la calibración por locale no reduce falsos positivos sin destruir recall, la cabeza permanecerá experimental y se priorizará mejorar rasgos, representación multiescritura y calidad de anotaciones.

## Límites de cobertura

MASSIVE 1.1 no incluye checo ni ucraniano y no es corpus de comprensión narrativa. Esta mejora no amplía por sí misma la cobertura DATA-30 de 30 idiomas/97 variantes. El corpus externo permanece en staging privado; solo se publican métricas agregadas, procedencia y hashes. No se incorporan textos, identificadores ni checkpoints al repositorio.
