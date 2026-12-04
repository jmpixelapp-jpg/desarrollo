# Instrucciones para agentes — Motor Literario

## Lectura obligatoria
Antes de adquirir, descargar o procesar textos de terceros, leer [PROJECT_PERMISSIONS.md](PROJECT_PERMISSIONS.md) y [DATA-154](2/docs/DATA_154_OWNER_AUTH_TEST_ONLY_PUBLIC_DOMAIN_CORPUS.md).

## Regla vigente e invariable
El propietario autorizó obtener escritos reales de Internet **exclusivamente para pruebas**. Solo se admiten obras cuyo dominio público esté verificado para la jurisdicción aplicable o transcripciones digitales CC0 1.0 verificables. Esta regla restringe y sustituye la política anterior de uso externo más amplio. No volver a solicitar el permiso general para este mismo alcance.

Está permitido buscar, descargar, preparar y ejecutar pruebas unitarias, de integración, extremo a extremo y regresión con esos escritos.

Está prohibido entrenar o ajustar modelos/perfiles/recursos aprendidos, crear benchmarks/holdouts/gold, incorporar estos textos a runtime/producción/COMPRENSIÓN-30 o presentarlos como corpus original propio.

## Controles obligatorios
- Verificar por separado los derechos de la obra y de la transcripción digital exacta. No admitir CC BY, CC BY-SA, ODC-BY, NC, ND ni licencias desconocidas bajo esta autorización.
- Registrar proveedor, edición/versión, URL HTTPS, título/creador, idioma y tag exactos, licencia y evidencia, jurisdicción cuando aplique, fecha, transformaciones y SHA-256.
- No inferir un tag regional desde el idioma base ni contar textos externos como cobertura DATA-30 propio.
- Mantener los textos completos en almacenamiento privado fuera de Git. Publicar solo métricas agregadas sin texto, datos personales, IDs ni rutas privadas.
- Mantener deshabilitados todos los workflows y comandos de entrenamiento externo. Los importadores de prueba deben rechazar licencias no admitidas y no generar modelos.
- Si una fuente queda bloqueada, continuar con otras fuentes compatibles sin debilitar validaciones.

## Secuencia de entrega
Primero completar y demostrar adquisición/preparación de escritos propios en 30/30 idiomas y 97/97 tags según sus puertas de calidad. Solo después puede comenzar COMPRENSIÓN-30. El corpus externo de pruebas no satisface ninguna de esas puertas.