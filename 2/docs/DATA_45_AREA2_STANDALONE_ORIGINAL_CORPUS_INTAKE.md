> **ACLARACIÓN NORMATIVA DATA-189 — 2026-12-06:** este workspace y CLI siguen destinados a escritos originales de autoría propia declarada; no se deben reclasificar como propios los corpus externos ni los textos asistidos por IA. La revisión lingüística humana mencionada en esta ficha no es un requisito vigente: el asistente de IA evalúa idioma, variante y calidad conforme a DATA-189. La evidencia de autoría, titularidad, derechos y privacidad se conserva como control separado. El esquema y el preflight que todavía exijan revisión lingüística humana deben migrarse; hasta entonces, describir ese estado como deuda técnica, no como norma del proyecto.

# DATA-45 — intake de originales autónomo en Área 2 (30 idiomas / 97 variantes)

**Paquete:** 0.12.96  
**Workspace:** `2/.private-source-intake/`  
**Catálogo:** `2/data/source-corpus-intake/target-registry.json`

El staging y el preflight originales ya no necesitan leer el registro ni los manifiestos de Área 1 para conocer los 30 idiomas y 97 tags. DATA-45 introduce un catálogo de alcance versionado en Área 2 que contiene solo configuración de objetivos, no documentos ni muestras.

## Ejecución autónoma

```sh
npm --prefix 2 run prepare:original-intake
npm --prefix 2 run audit:original-intake -- --project-id ID
```

Se crean 97 tags × 2 familias = 194 slots privados. Cada slot contiene un JSONL vacío y una plantilla de metadatos. El preflight lee el staging, verifica integridad, esquema, unicidad, derechos y privacidad declarados, y extrae señales con el módulo propio de Área 2. Ninguno de estos comandos requiere ni lee Área 1.

Se conserva `--area1-root` para compatibilidad explícita con workspaces anteriores; es mutuamente excluyente con `--catalog`. El valor predeterminado utiliza el registro local de Área 2.

## Límites y seguridad

El catálogo declara exactamente 30 códigos base y 97 tags BCP 47, sin muestras ni contenido lingüístico. El workspace sigue siendo privado e ignorado por Git. El preflight no autentica firmas; los revisores, titularidad, derechos y permisos siguen sujetos a evidencia independiente. Un recurso estructuralmente completo queda pendiente de revisión humana, nunca aprobado automáticamente.

No se generan documentos, autores, revisores, permisos ni firmas automáticamente. El intake productivo continúa en 0 documentos hasta recibir originales propios. Las pruebas emplean fixtures técnicas y no alteran gates ni liberan interpretación.
