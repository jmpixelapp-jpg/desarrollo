# Fixture oficial IANA — Language Subtag Registry

**Archivo:** `language-subtag-registry.txt`  
**Fecha declarada por la fuente:** `2026-11-18`  
**SHA-256 UTF-8:** `8ac4e58567593c96e9e6d66e2017dbb8d3953dbcb42fe32ecd3b3fccdfdaba7b`  
**Tamaño UTF-8 comprobado:** 732.254 bytes  
**Registros:** 9.298  
**Licencia de los datos:** CC0 1.0 (dedicación a dominio público según declaración conjunta IANA/IETF).

## Fuente y procedencia

- Fuente normativa canónica: https://www.iana.org/assignments/language-subtag-registry/language-subtag-registry
- Política de uso: https://www.iana.org/help/licensing-terms (declaración IANA/IETF del 10-11-2021).
- Copia fuente utilizada para materializar el fixture: `ythril-network/Ythril`, commit inmutable `2c45e21e9cc0e190387f56ac8a301991e3ed2b29`, ruta `scripts/data/language-subtag-registry.txt`. Ese repositorio documenta la copia como texto del registro IANA sin modificaciones y publica el mismo SHA-256.
- Comprobación independiente del endpoint canónico en esta sesión: File-Date `2026-11-18`, cabecera, registros iniciales y cola `zh-yue` coincidentes; el endpoint oficial mostró 49.334 líneas. La huella SHA-256 fue recalculada sobre los bytes UTF-8 de la copia consultada.

## Recuento esperado por tipo

| Tipo | Registros |
|---|---:|
| language | 8.276 |
| extlang | 258 |
| script | 225 |
| region | 305 |
| variant | 141 |
| grandfathered | 26 |
| redundant | 67 |
| **Total** | **9.298** |

## Alcance y confianza

Este archivo es un **fixture de conformidad reproducible**, no una biblioteca de terceros ni un requisito de runtime. La aplicación no descarga ni actualiza nada. La prueba compara bytes, fecha, SHA-256, total y categorías; ejecuta el parser y la auditoría de metadatos sobre cada registro.

La copia fue obtenida mediante un mirror inmutable y se contrastaron marcas visibles con el endpoint IANA en vivo. Ese procedimiento no equivale a una firma digital del archivo ni prueba criptográficamente la cadena de adquisición del mirror. Por eso el JSON `trust-anchor.json` es un pin de prueba revisado y versionado, **no un manifiesto autenticado de release**. Para producción, el host debe obtener el registro desde IANA por canal TLS validado y proteger el manifiesto mediante firma o configuración de build confiable.

No se copian implementaciones, paquetes ni código del repositorio espejo. Solo se conserva el registro protocolar, cuyo uso IANA/IETF está dedicado a CC0 1.0.
