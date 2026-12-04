# DATA-78.3 — evaluación holdout de perfiles n-grama por idioma

> **HISTÓRICO / SUPLANTADO — NO EJECUTAR:** esta ficha describe preparación, auditoría o evaluación de corpus externos bajo instrucciones anteriores. La política vigente permite solo consulta lícita como referencia para desarrollo independiente; no autoriza descargar, copiar, importar, auditar contenido, entrenar, redistribuir ni integrar material de terceros. No reutilizar datos o perfiles descritos aquí. Consultar [PROJECT_PERMISSIONS.md](../../PROJECT_PERMISSIONS.md) y [AGENTS.md](../../AGENTS.md).

**Área:** 2 — entrenamiento auxiliar privado  
**Estado:** implementación, pruebas y CI de Área 2→3 confirmados. Run [46876705825](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46876705825), commit probado `ed79f54a813f044ebbdcf52ce18c97ea270583c2`: typecheck/build de Áreas 2 y 3, suite de Área 2, auditoría QA 30/97, suite de Área 3 e integración 2→3 en success.  
**Límite:** esta evaluación no forma parte de DATA-30, QA sintético, gold ni G-EXTRACT-30.

## Brecha cerrada

El entrenador anterior reservaba un 10 % determinista de los documentos, pero solo informaba su cantidad. No medía si los perfiles aprendidos reconocían los textos reservados ni si confundían idiomas entre sí. Además, no verificaba que el SHA-256 declarado correspondiera al texto recibido.

## Cambios ejecutables

1. Antes de entrenar, se exige que cada registro tenga un identificador no vacío y un SHA-256 hexadecimal de 64 caracteres que coincida con el texto UTF-8 realmente recibido. Registros con hash ausente, mal formado o discordante se excluyen.
2. La partición continúa siendo determinista: se calcula SHA-256 sobre `documentId:textSha256`; el 10 % asignado a holdout no aporta n-gramas al perfil.
3. La evaluación usa exclusivamente registros que pertenecen a ese holdout. Verifica de nuevo el hash y la asignación de partición; los registros asignados a entrenamiento se cuentan como excluidos y nunca se puntúan.
4. Solo compiten perfiles que alcanzaron el umbral provisional vigente: al menos 10 documentos de entrenamiento y 10.000 puntos de código. Una evaluación multilingüe requiere al menos dos perfiles elegibles.
5. El informe agrega precisión top-1, promedio macro por idioma, puntuación esperada, mejor puntuación competidora, margen medio, ratio de n-gramas coincidentes y matriz de confusión. Cuando no hay suficiente volumen devuelve `null` y un estado explícito; no fabrica una precisión.

## Privacidad y salida

El modelo y los informes privados conservan únicamente métricas agregadas de holdout. No guardan textos fuente, IDs de documentos ni hashes de los documentos evaluados. Los textos del holdout se usan temporalmente en memoria para calcular las puntuaciones y no se añaden al perfil.

Las salidas privadas de Common Voice, Tatoeba y el modo `train` exponen `holdoutEvaluation` y `evaluationAccuracy`. Los archivos continúan bajo `2/.private-training-corpus/`, excluidos de Git.

## Pruebas añadidas

- Separación determinista de train y holdout con fixtures propios en inglés y español.
- Comprobación de métricas por idioma y matriz de confusión.
- Verificación de que el evaluador excluye muestras asignadas a entrenamiento.
- Rechazo de hashes inválidos o discordantes por el entrenador.
- Estado sin precisión cuando no se alcanza volumen mínimo o no existen dos perfiles comparables.
- Repetibilidad de las métricas y ausencia de texto/IDs en el modelo serializado.

Los fixtures son datos técnicos sintéticos creados para verificar el código; no son corpus humano, gold ni prueba de calidad lingüística externa.

## Interpretación correcta

La precisión top-1 mide únicamente la capacidad provisional de estos perfiles de frecuencias de caracteres para distinguir, dentro de los idiomas representados en ese mismo entrenamiento, los registros reservados. No mide comprensión, traducción, calidad literaria, reconocimiento de variantes ni extracción narrativa integral. Un holdout pequeño o un corpus sesgado puede producir métricas engañosas; siempre deben mostrarse el volumen y los estados por idioma.

La evaluación no altera G-DATA-30, G-EXTRACT-30, el inventario de escritos propios ni la puerta de interpretación. Los datos externos siguen siendo exclusivamente auxiliares, aislados y sin mezcla con DATA-30.

## Ejecución

Entrenamiento desde uno o varios JSONL privados preparados:

```bash
npm --prefix 2 run train:external-language-profiles -- --input ./2/.private-training-corpus/DATASET/VERSION/prepared-training.jsonl
```

El resultado `training-report.json` incluirá el estado y las métricas del holdout. Si las fuentes reales no aportan volumen para un idioma, el informe lo mantendrá como insuficiente y no lo contará como entrenado/evaluado.

**Límite operativo de esta sesión:** se implementó el cálculo y se añadieron pruebas; no se afirma que en esta sesión se hayan descargado o entrenado corpus externos reales. La ejecución con datos licenciados reales requiere que los archivos estén disponibles en el workspace privado local.
