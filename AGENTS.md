> Política operativa central: [DESARROLLO_PARALELO_3_AREAS.md](DESARROLLO_PARALELO_3_AREAS.md). Las áreas 1, 2 y 3 trabajan simultáneamente; los gates ordenan aceptación e integración, nunca el inicio del desarrollo independiente.

# Instrucciones obligatorias del propietario

**Política vigente de materiales lingüísticos:** `OWNER-LINGUISTIC-MATERIALS-DEVELOPMENT-2026-12-04`.  
**Autorización de desarrollo:** [DATA-159](2/docs/DATA_159_EXTERNAL_LINGUISTIC_MATERIALS_DEVELOPMENT_AUTHORIZATION.md).  
**Implementación inicial controlada:** [DATA-185](2/docs/DATA_185_AUTHORIZED_DEVELOPMENT_CORPUS_ACQUISITION.md).

El propietario autoriza la adquisición y el uso real de materiales lingüísticos externos en DATA-30 y en los componentes lingüísticos relacionados, siempre que el uso propuesto esté permitido por la licencia y los derechos de cada capa. No limitar DATA-159 a pruebas técnicas: incluye desarrollo práctico, preparación, mejora de analizadores y evaluación de componentes. El propietario amplió el 5 de diciembre de 2026 la finalidad de DATA-185 para permitir entrenamiento estadístico privado del perfil DATA-194 sobre sus cinco fuentes PD/PD/CC0 revisadas; no extiende esa autorización a fuentes nuevas, modelos neuronales, runtime/producto, gold ni redistribución.

**Controles obligatorios:**
- verificar por separado obra, autoría, edición, contribuciones, traducción/transcripción/OCR, compilación, anotaciones y licencia;
- registrar procedencia, tag original exacto, release/commit/revisión, finalidad, atribución, transformaciones, bytes y SHA-256;
- almacenar privados los corpus cuando no exista permiso para redistribuirlos;
- no mezclar recursos externos con originales humanos propios, fixtures sintéticos ni el corpus DATA-163 test-only;
- no presentar textos externos o sintéticos como gold, escritos propios o validación nativa;
- no elevar gates de 30 idiomas/97 tags por la mera cantidad de documentos.

Los adaptadores heredados de Tatoeba, Common Voice, Wikisource, Common Corpus y entrenamiento genérico siguen bloqueados por sus guardas específicas hasta que sean migrados y probados individualmente. **No** usar una autorización general para saltarse esas guardas. Para desarrollo y entrenamiento externo, usar el allowlist y el flujo DATA-185/DATA-194, que solo admiten recursos previamente revisados y fijados. DATA-194 guarda únicamente perfiles privados de frecuencias con n-gramas hasheados; excluye del entrenamiento fuentes incompletas, con omisiones o con ajuste inconsistente de idioma, escritura o dirección.

No eludir autenticación, paywalls, cuotas, términos de servicio ni controles técnicos; no recolectar datos personales innecesarios. La licencia de una colección no sustituye los derechos de los textos subyacentes.

## Desarrollo simultáneo

Las carpetas 1/ (RUNTIME-30), 2/ (DATA-30) y 3/ (COMPRENSIÓN-30) avanzan simultánea y continuamente. Ningún gate de una carpeta bloquea el trabajo independiente de otra. Las dependencias se resuelven mediante contratos versionados y fixtures originales/sintéticos; los gates solo limitan aceptación e integración que requieren entradas faltantes.

## Registro obligatorio

Después de cada tanda, actualizar bitácora e índice del área afectada con rutas, commits, pruebas, resultados CI, límites y próximos pasos. Distinguir CI aprobada, fallida, cancelada y en ejecución. No declarar comprensión humana ni cobertura real de 30 idiomas por pruebas sintéticas o corpus externo sin revisión nativa.

## Material externo histórico

La presencia de LitBank, StorySparkQA, Tatoeba, Common Voice, Wikisource, Common Corpus u otros datos históricos no autoriza automáticamente su lectura, transformación, evaluación, entrenamiento o incorporación. Cada colección debe pasar por la revisión de fuente y licencia aplicable. Los recursos aprobados para un propósito concreto permanecen limitados a ese propósito.

Cualquier nuevo proveedor o finalidad fuera del allowlist de DATA-185 requiere actualizar primero `PROJECT_PERMISSIONS.md`, `AGENTS.md`, catálogo y ficha de derechos, guards, flujo, pruebas y workflow.
