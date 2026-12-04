# Corte operativo de RUNTIME-30 — 2026-12-03

## Alcance

Este corte distingue ejecución de runtime, adquisición externa, entrenamiento estadístico, persistencia local y validación lingüística. No se suman entre sí para inflar un porcentaje único.

## Evidencia de ejecución del runtime

En el commit `0fc980fc00b284a7d882b34116d12a82f8602914`, el workflow `Area 1 runtime and corpus preparation` (`47254154374`) completó correctamente las matrices RUNTIME-30 con Node.js 26 en:

- `windows-latest`: éxito.
- `macos-latest`: éxito.
- `ubuntu-latest`: éxito.

Los tres trabajos completaron instalación, comprobación de tipos, compilación TypeScript, auditorías Unicode y pruebas de runtime multilingüe, codificación y conformidad Unicode. Esta evidencia cubre la matriz de ejecución de esos trabajos; no sustituye una revisión lingüística gold ni certifica por sí sola otros motores de ejecución como Android WebView o Electron.

El workflow `Windows private corpus launcher` (`47254154465`) también terminó con éxito. Su prueba usa un ejecutable npm simulado para verificar el paso de argumentos y las rutas con espacios. **No descarga ni adquiere corpus reales.**

## Evidencia de adquisición y entrenamiento estadístico

El informe `INFORME_ESTADO_CORPUS_EXTERNO_2026-12-03.md` registra el workflow live `47147924209`:

- 115.414 registros Tatoeba adquiridos, auditados, leídos y usados por el entrenador.
- Datos presentes en 30/30 idiomas: 28 idiomas con 4.000 registros, urdu con 2.840 y tamil con 574.
- Auditoría: `pass`, cero incidencias; manifiesto de 30 archivos y lector con SHA-256 coincidente.
- Perfil: `hashed-unicode-character-ngram-frequency-profile`, 30 idiomas, SHA-256 `37355f981d22afbbee517f7f97bd95ef5bf03398d4d0854f1e4567cc8cdb9c17`.
- Tipo de entrenamiento: frecuencias de n-gramas de caracteres Unicode. No es un modelo neuronal, traductor ni modelo semántico.

**Retención:** runner temporal. El workflow no guardó los corpus en Git, no publicó un artefacto ni logró persistencia local. Por tanto, la adquisición/entrenamiento temporal 30/30 sí está acreditada, pero la copia privada persistente en el equipo del proyecto sigue pendiente.

## Cobertura que aún no debe declararse completa

- La segmentación de palabras de chino, japonés, tailandés y vietnamita permanece parcial sin léxicos propios aprobados para la variante exacta. La implementación preserva el texto y no inventa límites.
- Las muestras integradas permiten probar los 30 idiomas y 97 tags catalogados, offsets y reconstrucción exacta; no son un corpus gold ni una aprobación por hablantes nativos.
- La disponibilidad del catálogo Common Voice es metadato de descubrimiento, no descarga ni importación de paquetes.
- La adquisición UD usa cinco variantes y perfiles privados basados en hashes; su uso en runtime/distribución continúa condicionado por la revisión de licencia y privacidad documentada en `UD_WORD_SEGMENTATION_PRIVATE_ACQUISITION.md`.
- Las pruebas del runtime no equivalen a comprensión narrativa profunda, análisis semántico, morfosintaxis validada ni paridad completa en todos los hosts.

## Comando de verificación focalizada

Se añadió a `1/package.json`:

```sh
npm run verify:runtime-30
```

Este comando compila TypeScript y ejecuta las pruebas integradas de los 30 idiomas, puntuación y runtime de documentos. El commit que incorpora el alias es `54877cbb57d1b65b2db379142b2d7a980c9f2e34`. La ejecución de ese nuevo alias queda pendiente de su CI posterior al commit; no se afirma que ya haya corrido localmente.

## Siguiente secuencia de cierre

1. Esperar el resultado final del workflow completo de Área 1 y corregir cualquier fallo real antes de marcar el cierre.
2. Ejecutar `1/ADQUIRIR_30_IDIOMAS.bat` en el Windows del proyecto para conservar Tatoeba y UD fuera del repositorio, en `%USERPROFILE%\\MotorLiterario-Corpus`. Requiere Node.js 22.13.0 o superior e Internet. El resultado solo se considerará persistido tras comprobar localmente manifiestos, hashes, lectores y recibos; no subir transcripciones ni perfiles privados a Git.
3. Mantener explícitas las brechas de segmentación léxica y revisión gold de zh/ja/th/vi hasta disponer de recursos propios aprobados por variante.

**Criterio de cierre:** no marcar RUNTIME-30 como completamente terminado mientras falten la persistencia local solicitada o los criterios lingüísticos de aceptación que el propietario defina. El éxito de una prueba de CI no convierte datos temporales en datos guardados en el PC.
