# DATA-195 — adquisición y entrenamiento neuronal auxiliar MASSIVE 1.1

**Estado:** orquestador y pruebas añadidos; la descarga y el entrenamiento integrales deben ejecutarse en un runner con Node.js 22.13+ y acceso HTTPS.

## Fuente y licencia

- Dataset oficial: https://github.com/alexa/massive
- Archivo público: Amazon S3 oficial, MASSIVE 1.1.
- Licencia: CC BY 4.0; la atribución se conserva en cada registro, modelo e informe.
- Alcance: 29 locales exactos de origen. No se inventan etiquetas para checo ni ucraniano.
- Se excluyen identificadores de trabajadores y juicios; el artefacto del modelo no almacena enunciados.
- No requiere tokens ni secretos.

## Ejecución

Desde la raíz:

```bash
npm --prefix 2 run train:data30:massive-real -- --run-id massive-run-01
```

Inspeccionar el plan sin descargar ni entrenar:

```bash
npm --prefix 2 run train:data30:massive-real -- --plan
```

La raíz privada por defecto queda bajo el directorio temporal del sistema. Puede cambiarse con `DATA30_MASSIVE_PRIVATE_ROOT`, siempre fuera del checkout. Cada `run-id` crea un directorio aislado; no se sobrescriben adquisiciones ni modelos existentes.

## Flujo integrado

1. Descarga el archivo oficial y comprueba origen HTTPS, licencia, estructura, locales y límites de seguridad.
2. Prepara registros con idioma, tag exacto, partición, atribución y etiquetas de intención/slots.
3. Entrena la cabeza neuronal auxiliar de clasificación de intención.
4. Selecciona checkpoint con validación y evalúa una partición test separada.
5. Emite métricas por locale y por idioma base, baseline de clase mayoritaria, hash de modelo y trazabilidad.

## Límites de interpretación

MASSIVE es un corpus de NLU conversacional con etiquetas de intención y slots. Este entrenamiento no demuestra comprensión narrativa, memoria de personajes, causalidad ni cobertura de las 97 variantes. Tampoco cubre checo ni ucraniano. Sus resultados deben informarse como una tarea auxiliar independiente y no mezclarse con métricas narrativas DATA-77.

## Validación

La prueba unitaria verifica que el orquestador conecta los archivos de adquisición y entrenamiento, conserva las rutas de informes/modelo y rechaza identificadores inseguros. La adquisición y el entrenamiento completos solo se consideran realizados cuando los informes reales existen y pasan sus auditorías.
