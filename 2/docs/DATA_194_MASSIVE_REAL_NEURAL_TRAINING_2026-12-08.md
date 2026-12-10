# DATA-194 — entrenamiento neuronal auxiliar con MASSIVE 1.1

**Fecha de actualización:** 2026-12-10  
**Área:** 2  
**Estado:** preparado para reejecución pública sin credenciales; adquisición y entrenamiento solo se consideran completados cuando el workflow termina correctamente.

## Fuente y derechos

- Dataset oficial: Amazon MASSIVE 1.1.
- Descarga: archivo público oficial de Amazon S3, sin API key.
- Licencia declarada: CC BY 4.0; conservar atribución de FitzGerald et al. (ACL 2023) y Amazon.
- Uso: cabeza neuronal auxiliar de comprensión de intención/slots, no sustituto de la RNN narrativa ni corpus genérico de prosa.
- Alcance de fuente: 29 etiquetas regionales correspondientes a 28 idiomas base. No se cuenta como cobertura de 30 idiomas ni como 97 variantes DATA-30.

## Trabajo que ejecuta CI

1. Valida mapa de locales, política de derechos y pruebas del importador.
2. Descarga el archivo oficial, comprueba HTTPS, tamaño e integridad.
3. Extrae únicamente los campos necesarios para intención y slots; excluye identificadores de trabajadores, juicios y demografía.
4. Conserva particiones train/dev/test originales.
5. Entrena una cabeza neuronal auxiliar con datos reales supervisados.
6. Calcula baseline mayoritario, pesos por clase y por locale, métricas por clase y por idioma base.
7. Comprueba que el test no se usa para optimización y publica únicamente informe agregado, modelo y atribución; no publica el texto bruto.

## Criterios de aceptación

- 29/29 locales con ejemplos reales.
- 28/28 idiomas base representados.
- Test separado y no usado para optimización.
- Métricas macro-F1, por clase y por idioma base; comparación con baseline mayoritario.
- Informe y modelo con tamaños positivos y metadatos de atribución.
- El resultado se considera una tarea auxiliar supervisada. No prueba generación narrativa, razonamiento general ni dominio de las 97 variantes.

## Límites operativos

Common Voice se mantiene separado: el workflow actual depende de una credencial MDC y no se activa sin ella. No se inventan credenciales ni se simula una descarga. MASSIVE se ejecuta sin credenciales. PleIAs permanece sujeto a extracción por fila y revisión de licencia; no se declara entrenamiento desde un escaneo de metadatos.

## Resultado

La ejecución debe consultarse en GitHub Actions. Esta actualización del documento vuelve a activar el workflow de adquisición pública, porque el repositorio aún no registra una ejecución MASSIVE exitosa. Los conteos y métricas solo se completarán después de que el workflow termine correctamente.

**Uso complementario:** los ejemplos MASSIVE no se mezclan en el LM autoregresivo ni en el corpus literario. Se entrenan como cabeza neuronal auxiliar de intención/slots con licencia CC BY 4.0 y atribución preservada. La evaluación por locale y clase aporta una señal separada para la competencia semántica, sin presentarla como comprensión narrativa.
