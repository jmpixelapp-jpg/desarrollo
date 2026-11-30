# Taxonomía de hallazgos editoriales

**Versión de taxonomía:** 1.1.0  
**Contrato común:** 1.0.0  
**Estado:** implementación parcial; validación UTF-16 reforzada en este cambio, pendiente de CI.

## Propósito

Vocabulario estable para clasificar diagnósticos editoriales de Carpeta 3, independientemente del analizador que los produzca. No ejecuta análisis ni anuncia una nueva operación del adaptador; es infraestructura de tipado y validación.

## Dimensiones independientes

- **Dominio:** lingüístico, estilo, estructura, continuidad, trama, omisión, escritura o traducción.
- **Categoría:** clase concreta como gramática, repetición, cabo abierto, continuidad de personaje u omisión de traducción.
- **Gravedad:** info, minor, moderate, major o critical. No equivale a confianza ni a estado.
- **Alcance:** token, oración, párrafo, escena, capítulo, documento o proyecto.
- **Estado de evidencia:** el campo status del contrato común (candidate, supported, ambiguous, insufficient-evidence o rejected).
- **Estado de revisión humana:** unreviewed, accepted, dismissed, deferred, intentionally-open o not-verifiable. No reemplaza el estado de evidencia.
- **Impacto y explicación:** por qué puede importar el hallazgo y qué evidencia lo sustenta.
- **Confianza:** no se emite en la versión 1.0.0. El contrato común solo permite publicar confidence cuando esté calibrada y documentada; un número dentro de 0..1 no constituye calibración. El constructor rechaza expresamente ese campo hasta que exista un protocolo reproducible de calibración.
- **Recomendación:** opcional y separada del diagnóstico; nunca se aplica desde este módulo.

## Validación de evidencia

createEditorialFinding(snapshot, input) exige al menos una evidencia del mismo proyecto, documento y revisión. Cada rango debe ser UTF-16, inicio inclusivo/final exclusivo, no vacío, dentro del texto, no debe cortar un par sustituto y debe tener excerpt idéntico a snapshot.text.slice(start, end). La misma regla se aplica a evidencias principales y relacionadas. Rechaza offsets inválidos, revisiones ajenas y extractos incorrectos.

El constructor copia y congela metadatos y evidencias. No modifica ni normaliza el snapshot, no aplica recomendaciones y no inventa localizaciones. En hallazgos comparativos, valida cada fragmento, pero no decide si el conjunto es semánticamente suficiente.

## Compatibilidad y límites

- Conserva el sobre EngineFinding<T> del contrato común 1.0.0; los metadatos tipados viven en value.
- No modifica el contrato compartido ni importa código de 1/, 2/ o del anfitrión.
- Los vocabularios son controlados y versionados; ampliarlos requiere revisar consumidores y pruebas.
- La gravedad no se calcula automáticamente; no existe calibración de confianza ni deduplicación transversal. El constructor no acepta confidence en esta versión.
- La taxonomía no afirma que analizadores de continuidad, trama, traducción o escritura estén implementados.
- Typecheck, build y suite del paquete siguen pendientes de ejecución real.

## Pruebas definidas

tests/finding-taxonomy.test.mjs cubre vocabularios, compatibilidad, separación entre evidencia y revisión humana, inmutabilidad, aislamiento de proyecto/documento/revisión, offsets UTF-16, extractos incorrectos, valores inválidos, evidencia vacía, metadatos incompletos, evidencias múltiples y no aplicación de recomendaciones.


## Refuerzo de límites Unicode — 2026-11-30

La validación de evidencia principal reutiliza ahora la misma comprobación de pares sustitutos que la evidencia relacionada. Se rechazan los rangos cuyo inicio o final divide un carácter suplementario; un rango que cubre el par completo sigue siendo válido. Se añadieron pruebas para ambos límites y el caso positivo. Typecheck, build, suite y CI de este snapshot quedan pendientes de ejecución.
