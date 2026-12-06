# Desarrollo paralelo permanente de las tres áreas

**Política operativa vinculante del repositorio** · Vigente desde el 4 de diciembre de 2026.

## 1. Regla principal

El desarrollo de las tres áreas es **simultáneo, continuo e independiente siempre que no exista una dependencia técnica concreta**. No son fases que deban cerrarse una tras otra.

- **Carpeta 1 — RUNTIME-30:** runtime lingüístico y procesamiento funcional de los 30 idiomas.
- **Carpeta 2 — DATA-30:** adquisición/producción autorizada, preparación, ingestión, almacenamiento, versionado y trazabilidad de escritos.
- **Carpeta 3 — COMPRENSIÓN-30:** interpretación lingüística y contextual de escritos completos; personajes, referencias, diálogos, acontecimientos, relaciones, causalidad, cronologías, tramas, subtramas y continuidad.

Las tres áreas deben producir avances prácticos en paralelo: implementación, pruebas, datos, evaluación, documentación y correcciones. Mantener planes o actualizar estados no sustituye el trabajo ejecutable.

## 2. Prioridad de integración no significa secuencia de trabajo

La prioridad **RUNTIME-30 → DATA-30 → COMPRENSIÓN-30** establece el orden lógico de ciertas dependencias, integración y aceptación final. **No autoriza a detener DATA-30 o COMPRENSIÓN-30 mientras RUNTIME-30 esté abierto, ni COMPRENSIÓN-30 mientras DATA-30 esté abierto.**

Cada área desarrolla desde ahora sus componentes independientes. La integración se realiza progresivamente conforme estén disponibles contratos, snapshots, paquetes y datos compatibles.

## 3. Gates separados

Cada área conserva sus propios criterios de calidad y aceptación. Un gate pendiente:
1. impide declarar aceptada la capacidad que ese gate mide;
2. impide afirmar que una integración dependiente está completa si falta su entrada;
3. **no impide** implementar, probar, documentar o evaluar trabajo independiente en cualquiera de las otras áreas.

No se rebajan gates ni se inventa cobertura. Desarrollo activo y aceptación aprobada son estados distintos.

## 4. Resolver dependencias sin detener el trabajo

Cuando una tarea necesite una entrada aún no publicada:
1. Identificar el contrato, artefacto o dato exacto que falta y el área propietaria.
2. Registrar la dependencia y su efecto acotado; no convertirla en un bloqueo general de fase.
3. Desarrollar el consumidor mediante contratos locales/versionados y fixtures originales, sintéticos o simulados claramente etiquetados.
4. Probar validación, errores, límites, abstenciones y compatibilidad.
5. Integrar y ejecutar pruebas cruzadas cuando el productor publique la entrada real.
6. Continuar en paralelo las demás tareas independientes.

Los fixtures no se presentan como datos humanos, corpus real, gold ni evidencia de aceptación lingüística.

## 5. Responsabilidades sin duplicación

- Área 1 es propietaria del runtime lingüístico base, procesamiento del texto, segmentación, offsets y señales lingüísticas de su contrato.
- Área 2 es propietaria de adquisición/preparación/ingesta y trazabilidad de documentos y datos.
- Área 3 es propietaria de interpretación y razonamiento narrativo/contextual sobre entradas y evidencias disponibles.
- El runtime anfitrión conecta las áreas, persistencia, sincronización e interfaz; no sustituye la lógica de dominio.

No duplicar responsabilidades para resolver dependencias. Usar contratos versionados, adaptadores y pruebas de integración.

## 6. Coordinación y registro

- Mantener las tres áreas activas en cada ciclo; distribuir esfuerzo según brechas verificadas sin dejar una carpeta esperando el cierre de otra.
- Revisar rama y cambios recientes antes de editar para no sobrescribir trabajo concurrente.
- Coordinar cambios transversales de contratos y documentar productor, consumidor, versión y compatibilidad.
- Actualizar bitácora, estado, plan e índice de la carpeta afectada.
- Registrar archivos, commits, pruebas ejecutadas, resultados reales, límites y próximos pasos.
- La documentación acompaña la implementación; no la reemplaza.

## 7. Instrucciones históricas sustituidas

Todo texto anterior que ordene esperar a que otra fase termine, prohíba iniciar interpretación antes de superar RUNTIME-30/DATA-30 o describa una carpeta como globalmente bloqueada por el gate de otra, queda **sustituido como instrucción operativa** por esta política. Los registros históricos se conservan como antecedentes, pero no pueden detener el trabajo independiente.

## 8. Derechos, calidad y seguridad

La autorización transversal vigente de `PROJECT_PERMISSIONS.md` permite a las áreas 1, 2 y 3 utilizar textos y corpus externos para el desarrollo de componentes propios, incluidos adquisición/procesamiento, entrenamiento o calibración, pruebas, regresión y evaluación, siempre que los derechos y términos de cada fuente/release cubran el uso concreto. No es una autorización «reference-only» ni «test-only» general. Se mantienen las restricciones más específicas de cada pipeline (por ejemplo, la allowlist de entrenamiento de RUNTIME-30), los bloqueos de fuentes concretas, la cuarentena histórica, licencias, privacidad, procedencia, atribución, protección del manuscrito y reglas de distribución. La autorización no convierte datos externos en corpus propio/gold ni datos sintéticos en corpus humano.

**Regla final:** las tres carpetas avanzan juntas. Se coordinan para integrarse, no se turnan para tener permiso de trabajar.


## 5. Objetivo funcional compartido: COMPRENSIÓN-30

El resultado de producto que coordina las tres áreas está definido en [3/OBJETIVO_FUNCIONAL_COMPRENSION_30.md](3/OBJETIVO_FUNCIONAL_COMPRENSION_30.md). Área 3 debe desarrollar y demostrar: (1) evolución de personajes; (2) quién conoce cada información, cuándo y por qué vía; (3) referencias y diálogos directos e indirectos; (4) acontecimientos y cronologías; (5) causalidad, contradicciones y consecuencias; (6) interpretación coherente de obras completas y capítulos; (7) validación independiente por los 30 idiomas y 97 variantes objetivo.

La distribución de responsabilidad es obligatoria: Área 1 preserva texto, estructura, capítulos, escenas, offsets y metadatos; Área 2 produce evidencia/candidatos narrativos trazables (identidades, participantes, acciones, eventos, relaciones y tiempo); Área 3 integra y razona longitudinalmente sobre esa evidencia. Las tres desarrollan en paralelo. Ningún área puede declarar que la comprensión integral está conseguida por el mero hecho de que su propia capa compile o pase tests.

