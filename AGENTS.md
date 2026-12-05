> Política operativa central: [DESARROLLO_PARALELO_3_AREAS.md](DESARROLLO_PARALELO_3_AREAS.md). Las áreas 1, 2 y 3 trabajan simultáneamente; los gates ordenan aceptación e integración, nunca el inicio del desarrollo independiente.

# Instrucciones obligatorias del propietario

**Política de corpus externos:** `OWNER-COPYRIGHT-REFERENCE-ONLY-2026-12-03`.

Se permite consultar recursos externos lícitamente solo como referencia técnica o documental para desarrollar componentes originales e independientes.

**No autoriza descargar, importar, copiar, almacenar, procesar corpus externos**, incluidos los presentados como CC0 o dominio público. Tampoco permite reutilizarlos en fixtures, datasets, muestras, pruebas, evaluación, benchmarks, entrenamiento, validación, calibración o producto. No se permiten derivados ni artefactos producidos a partir de esos corpus.

Los lectores, adaptadores, extractores, evaluadores y pipelines de corpus externos deben permanecer bloqueados: no adquirir ni procesar corpus externo. Los recursos históricos permanecen en cuarentena. No eludir paywalls, autenticación, límites de API ni condiciones de acceso.

## Desarrollo simultáneo

Las carpetas 1/ (RUNTIME-30), 2/ (DATA-30) y 3/ (COMPRENSIÓN-30) avanzan simultánea y continuamente. Ningún gate de una carpeta bloquea el trabajo independiente de otra. Las dependencias se resuelven mediante contratos versionados y fixtures originales/sintéticos; los gates solo limitan aceptación e integración dependiente.

## Registro obligatorio

Después de cada tanda, actualizar bitácora e índice del área afectada con rutas, commits, pruebas, resultados CI, límites y próximos pasos. Distinguir CI aprobada, fallida, cancelada y en ejecución. No declarar comprensión humana ni cobertura real de 30 idiomas por pruebas sintéticas. Distinguir pruebas sintéticas, pruebas sobre material autorizado del proyecto y revisión humana.

## Material externo histórico

Los recursos externos históricos —incluidos Tatoeba, Common Voice, LitBank, StorySparkQA y otras colecciones— permanecen en cuarentena o bloqueados. Su presencia no autoriza su lectura, transformación, evaluación ni entrenamiento.

No se admiten excepciones por licencias CC0 o dominio público. La consulta de documentación técnica no equivale a permiso para adquirir o procesar corpus.
