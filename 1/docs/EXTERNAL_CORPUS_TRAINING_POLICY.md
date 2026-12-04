# Área 1 — política de material lingüístico externo como referencia

<badge>Vigente: referencia y desarrollo independiente</badge>

Esta política sustituye las instrucciones anteriores que permitían adquirir corpus externos para entrenamiento. La fuente de verdad es [PROJECT_PERMISSIONS.md](../../PROJECT_PERMISSIONS.md), junto con [AGENTS.md](../../AGENTS.md).

## Material que puede consultarse

Textos, corpus, diccionarios, léxicos, glosarios, traducciones, corpus paralelos, transcripciones, anotaciones, documentación de modelos/pesos preentrenados y recursos/perfiles lingüísticos publicados por terceros. La consulta debe ser lícita y respetar derechos, licencias, condiciones de acceso y privacidad.

## Uso permitido

- Estudiar reglas, fenómenos lingüísticos, gramática, morfología, sintaxis, ortografía y patrones generales.
- Comparar descripciones y explicaciones para definir requisitos técnicos.
- Registrar notas propias, referencias y conclusiones sin copiar pasajes protegidos.
- Implementar desde cero nuestro runtime, segmentadores, reglas, diccionarios de trabajo, perfiles y pruebas con material original o sintético.
- Consultar documentación y evaluar comportamiento observable de modelos externos solo cuando los términos permitan esa evaluación; no incorporar sus pesos ni depender de ellos en producción.

## No permitido bajo el permiso general vigente

- Descargar o persistir corpus, diccionarios o transcripciones protegidos para convertirlos en datasets del proyecto.
- Importar Tatoeba/Common Voice/Universal Dependencies u otros corpus externos en pipelines de entrenamiento.
- Entrenar o ajustar modelos, pesos, parámetros, perfiles estadísticos o embeddings del proyecto con material de terceros.
- Copiar, traducir, adaptar o parafrasear contenido protegido para incorporarlo a nuestros diccionarios, pruebas, ejemplos, paquetes o producto.
- Incorporar pesos, checkpoints, embeddings, índices o perfiles de terceros al runtime o a paquetes entregados a usuarios.
- Publicar o redistribuir material consultado.

Una paráfrasis, traducción, vectorización o transformación no elimina automáticamente derechos de autor. Los conocimientos generales y reglas no protegibles deben implementarse de manera independiente, sin reproducir la expresión o estructura sustancial de la fuente.

## Derechos y fuentes

La autorización interna del propietario no sustituye la licencia del titular ni crea una excepción legal. Distinguir entre leer una página y tener derecho a descargarla, copiarla, transformarla, entrenar con ella o redistribuirla. No eludir paywalls, autenticación, límites de API o medidas técnicas. Cuando la licencia/condición sea desconocida o no permita la operación concreta, no adquirir ni procesar el recurso.

CC0 y dominio público tampoco habilitan automáticamente entrenamiento o incorporación al producto: para esos usos se requiere aprobación específica y documentada del propietario, además de confirmar los derechos.

## Estado de los ejecutores antiguos

Los importadores/entrenadores Tatoeba y Common Voice, el descargador Mozilla Data Collective y los workflows de adquisición/entrenamiento se consideran **históricos y bloqueados** bajo el permiso actual. No se deben ejecutar para pruebas en memoria ni para uso real. Solo pueden revisarse estáticamente como código histórico y documentación.

El antiguo adaptador CC0 de pruebas en memoria también está completamente bloqueado. No hay excepción para descargar o importar texto externo en tests. Toda prueba debe usar fixtures originales o sintéticos escritos por el proyecto, nunca texto, oraciones o transcripciones de terceros.

## Resultado que debe producir Área 1

Código propio, reglas propias, ejemplos originales y perfiles/estructuras desarrollados independientemente. Los materiales externos solo informan el análisis; nunca se convierten directamente en corpus, diccionarios, pesos o recursos del producto.

### Historial

- Permisos previos de adquisición/entrenamiento externo: supersedidos.
- Aclaración vigente del propietario: material externo solo como referencia lícita para desarrollo independiente.
