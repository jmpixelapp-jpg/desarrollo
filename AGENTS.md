> Política operativa central: [DESARROLLO_PARALELO_3_AREAS.md](DESARROLLO_PARALELO_3_AREAS.md). Las áreas 1, 2 y 3 trabajan simultáneamente; los gates ordenan aceptación e integración, nunca el inicio del desarrollo independiente.

# Instrucciones obligatorias del propietario

**Política de corpus externos:** `OWNER-CC0-PD-VERIFIED-TRAINING-2026-12-05`.

El propietario autoriza adquirir y procesar para entrenamiento privado de RUNTIME-30 únicamente fuentes enumeradas en `1/data/external-corpus/authorized-literature-sources-v1.json` y que superen sus comprobaciones de licencia y procedencia:
- Contenido bajo CC0 1.0, con la obra subyacente verificada como dominio público.
- Obras cuyo dominio público esté documentado en la jurisdicción indicada, con evidencia de publicación, autoría y fecha de fallecimiento.
- No se permite CC BY, CC BY-SA, CC BY-NC, CC BY-ND, licencias desconocidas ni material con estado no verificado.

**Entrenamiento permitido:** perfiles estadísticos privados de caracteres Unicode para el runtime. El texto bruto solo permanece en memoria o en temporales privados de OCR y debe eliminarse tras el procesamiento. No subir, versionar ni redistribuir corpus bruto. Solo perfiles derivados de n-gramas hasheados, métricas y metadatos de procedencia pueden quedar como artefactos. No se copia código de terceros.

Esta autorización no es general para todos los corpus. Los adaptadores antiguos de Tatoeba, Common Voice, UD y demás entrypoints no incluidos en la lista allowlist permanecen bloqueados. No eludir paywalls, autenticación, límites de API ni condiciones de acceso. No confundir la licencia de una colección con los derechos de cada obra.

## Desarrollo simultáneo

Las carpetas 1/ (RUNTIME-30), 2/ (DATA-30) y 3/ (COMPRENSIÓN-30) avanzan simultánea y continuamente. Ningún gate de una carpeta bloquea el trabajo independiente de otra. Las dependencias se resuelven mediante contratos versionados y fixtures originales/sintéticos; los gates solo limitan aceptación e integración dependiente.

## Registro obligatorio

Después de cada tanda, actualizar bitácora e índice del área afectada con rutas, commits, pruebas, resultados CI, límites y próximos pasos. Distinguir CI aprobada, fallida, cancelada y en ejecución. No declarar comprensión humana ni cobertura real de 30 idiomas por pruebas sintéticas. Distinguir entrenamiento estadístico, pruebas sobre textos reales, evaluación independiente y revisión humana.

## Material externo histórico

Los recursos históricos no incluidos en la nueva lista allowlist —incluidos Tatoeba, Common Voice, LitBank, StorySparkQA y otras colecciones— permanecen en cuarentena o bloqueados. Su presencia no autoriza su lectura, transformación, evaluación ni entrenamiento.

Cualquier nueva fuente exige actualizar la lista allowlist, la evidencia de derechos, los guards, los workflows y sus pruebas.
