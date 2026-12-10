# DATA-188 — byte-BPE híbrido y entrenamiento autoregresivo con CC0

**Fecha:** 2026-12-09  
**Área:** DATA-30 / tokenización, adquisición externa y entrenamiento autoregresivo  
**Estado:** Tatoeba CC0 adquirido; Wikisource con revisión por obra integrado; correcciones de muestreo y ventanas UTF-8 implementadas; nueva ejecución comparativa pendiente.

## Adquisición externa autorizada

Se añadió al flujo de entrenamiento autoregresivo la importación fresca del export oficial Tatoeba CC0 mediante HTTPS, sin claves API ni secretos. El importador valida host oficial, UTF-8, esquema, licencia CC0, IDs únicos, integridad SHA-256 y mapeo explícito al catálogo de 30 idiomas. No incorpora audio, nombres de usuario, identificadores de hablantes ni demografía.

Primera adquisición real:
- 86.954 frases aceptadas.
- 20 idiomas base representados; no cubre los 30 idiomas ni las 97 variantes.
- 41.873.598 bytes.
- Licencia CC0-1.0.
- SHA-256: 93b98ffd37a3cf122fc7737831bea294c0f0bcee0339ad202a9fb5f43634596f.
- Versión de importación: 2026-12-09.
- Los textos se mantienen en staging privado temporal; el staging se elimina tras cargar las filas en memoria. El informe no incluye frases.

Tatoeba se utiliza solo como supervisión de siguiente carácter y superficie lingüística. No se convierte en corpus narrativo propio ni en etiquetas gold de personajes, eventos, referencias o causalidad.

## Muestreo por idioma, variante y fuente

Se modificó el generador autoregresivo para asignar el presupuesto primero por pareja exacta idioma/variante y rotar las fuentes dentro de cada pareja. Una variante con material propio y CC0 no recibe el doble de muestras que otra que solo tiene material original. Se publican métricas agregadas por locale, fuente y pareja locale-fuente para verificar el presupuesto real consumido.

La primera ejecución con Tatoeba detectó una regresión: el muestreo por fuente anterior podía asignar más muestras a los locales con dos fuentes. El test reservado de esa ejecución fue peor que el DATA-77-only previo (cross-entropy 4,2422; perplexity 69,56; accuracy de siguiente carácter 12,92 %, frente a 4,1628; 64,25; 16,70 %). **No se acepta como mejora.** Se corrigió el round-robin para seleccionar exactamente una muestra por locale y alternar las fuentes dentro del locale. La nueva ejecución con techo fijo por locale, Wikisource y ventanas UTF-8 está pendiente.

 
## Fuente documental larga: Wikimedia Wikisource

Se integró el manifiesto fijado `wikisource-ai-review-manifest-2026-12-08.json`, con 35 páginas candidatas y cobertura de los 30 idiomas base. Para limitar solicitudes y evitar sobrecargar la API pública, el entrenamiento selecciona una página fijada por idioma (30 páginas), valida IDs de página/revisión y licencia de transcripción, y espera 5 segundos entre solicitudes.

- Las obras subyacentes tienen revisión de dominio público por obra para la jurisdicción declarada en el manifiesto.
- Las transcripciones utilizadas llevan licencia CC BY-SA 4.0 y se conserva atribución por título, autor, URL, licencia, page ID y revision ID.
- La revisión es asistida por IA y basada en evidencia; no equivale a certificación jurídica humana.
- Los textos se guardan en un directorio temporal fuera del repositorio, se cargan en memoria y se eliminan al terminar. El informe conserva metadatos de atribución y un hash agregado, nunca el texto fuente.
- La fuente se usa solo para entrenamiento documental auxiliar; no se reclasifica como corpus original DATA-30 ni como anotación gold.

La primera ejecución con 35 páginas alcanzó la preparación, pero el experimento BPE se detuvo porque algunos libros superaban el límite de bytes por documento; además hubo respuestas HTTP 429 transitorias. Se corrigió seleccionando 30 páginas y usando una espera de 5 segundos. El tokenizador ahora toma hasta cuatro ventanas UTF-8 distribuidas por documento largo, en vez de rechazarlo, y conserva cuotas por locale/fuente.

## Correcciones adicionales de muestreo y preparación

- El límite de entrenamiento es ahora un techo fijo por locale exacto: `floor(maxSamples / locales)`. Los locales con menos material aportan lo disponible; los de mayor volumen no pueden superar el mismo techo. No se duplican ejemplos artificialmente.
- Las fuentes rotan dentro de cada locale y el informe registra muestras por locale, fuente y pareja locale-fuente.
- Los documentos originales largos se muestrean a lo largo de todo el documento e incluyen objetivo EOS; las frases Tatoeba con límite explícito toman posiciones interiores distribuidas.
- El tokenizador BPE registra documentos originales seleccionados, secuencias/ventanas y documentos truncados, además de bytes por locale/fuente.

Una prueba anterior con el mínimo disponible de todos los locales redujo el entrenamiento a 5.141 muestras y empeoró el test (cross-entropy 4,70); ese límite global se descartó. El techo fijo por locale conserva el material de los locales con más datos sin permitir que excedan el presupuesto común. La nueva ejecución debe confirmar si el cambio mejora el test.

### Microprueba de ventanas UTF-8

Se verificó localmente el algoritmo de ventanas con un documento japonés sintético de 32.400 bytes y un límite de 256 bytes por documento: produjo cuatro ventanas de 63 bytes (252 bytes totales), todas decodificables como UTF-8 estricto. Esto valida que la selección no corta secuencias multibyte; no sustituye la ejecución del tokenizador sobre el corpus completo.

## Tokenizador híbrido Unicode + byte-BPE

Se añadió un experimento independiente:
- Tokens iniciales de puntos de código Unicode vistos durante entrenamiento.
- Respaldo UTF-8 byte-level para puntos de código no vistos.
- Fusiones BPE deterministas y vocabulario compartido.
- Cuotas de bytes equilibradas por locale y fuente.
- Reconstrucción exacta de texto NFC y pruebas con scripts CJK, árabe, tamil, cirílico, diacríticos y emoji.
- Comparación de presupuestos de 64 y 256 fusiones; la selección usa exclusivamente calibración. El test reservado se evalúa solo para el candidato elegido.

Primera comparación real (antes de la corrección final del muestreo autoregresivo; el tokenizador sí usa cuotas locale/fuente):
- Candidato elegido en calibración: 256 fusiones, vocabulario de 2.128 tokens.
- Media de test en 97 variantes: 0,7852 tokens por punto de código, 2,0521 bytes por token y 2,28 % de puntos de código con respaldo de bytes.
- El candidato de 64 fusiones obtuvo 0,8684 tokens por punto de código en calibración; 256 fusiones obtuvo 0,7738.
- La media global mejora la compresión frente al baseline de un token por punto de código, pero no todos los scripts mejoran: chino tradicional/simplificado, japonés y coreano aún presentan expansión y mayor uso de bytes. Los resultados anteriores se obtuvieron antes de añadir Wikisource y deben repetirse con el nuevo corpus; por ello el tokenizer no se integra todavía en el modelo neuronal.

Estos valores miden eficiencia de tokenización, no calidad de predicción ni comprensión. La arquitectura neuronal sigue usando el modelo de caracteres como referencia hasta un A/B de lenguaje con el mismo presupuesto y las mismas particiones.

## Próximos pasos

1. Completar el smoke actual con el round-robin locale/fuente corregido y comparar el test contra DATA-77-only con igual semilla, presupuesto y particiones.
2. Revisar muestras consumidas por fuente y por locale; si CC0 no mejora el test, reducirlo o excluirlo del entrenamiento generativo, conservándolo solo para evaluación de superficie.
3. Aumentar cobertura externa de los 10 idiomas ausentes de Tatoeba mediante fuentes con licencia explícita; no inferir variantes regionales.
4. Mejorar cobertura de caracteres chinos, japoneses y coreanos con más datos autorizados y probar 512/1.024 fusiones solo si la calibración lo justifica.
5. Integrar el tokenizer en una cabeza autoregresiva BPE pequeña y comparar perplexity, loss y generalización por idioma/variante frente al baseline de caracteres. No reemplazar el baseline sin mejora reproducible.
6. Mantener adquisición, preparación, tokenizer, arquitectura, entrenamiento y evaluación separados por fuente, licencia, split, locale, semilla y hash.

## Límites

- No se afirma comprensión narrativa a partir de pérdida de siguiente carácter ni de clasificación de intenciones.
- No se afirma cobertura completa de Tatoeba: la fuente solo aporta 20 idiomas en esta importación.
- El tokenizer híbrido es experimental y aún no alimenta la red neuronal.
- No se modifica el inventario DATA-30 ni se fusiona ningún cambio fuera de carpeta 2.
