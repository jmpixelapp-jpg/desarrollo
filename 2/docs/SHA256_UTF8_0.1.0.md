# SHA-256 UTF-8 propio — 0.1.0

**ID:** `2-OWN-SHA256-UTF8-001`  
**Código:** `src/sha256-utf8.ts`  
**API:** `sha256Utf8(text)`, `utf8ByteLength(text)`

Implementación determinista propia de SHA-256 sobre UTF-8. Codifica escalares Unicode, combina pares sustitutos UTF-16 y sustituye unidades sustitutas aisladas por U+FFFD, como hace la codificación UTF-8 estándar. Calcula la longitud exacta en bytes y el digest hexadecimal de 64 caracteres.

No importa `node:crypto`, `TextEncoder`, paquetes ni servicios en runtime. Está destinada a comprobar el hash del texto canónico recibido por Área 2; no puede recalcular el hash de un archivo original que no recibe. La integridad del binario original sigue siendo responsabilidad del intake de Área 1.

Pruebas: vector SHA-256 de cadena vacía, vector de `abc`, comparación independiente con `node:crypto` en tests para idiomas/escrituras UTF-8, emoji, marcas combinantes y sustitutos aislados. El módulo no procesa ni almacena corpus.
