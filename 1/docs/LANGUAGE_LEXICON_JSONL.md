# JSONL léxico propio 1.0.0

Área 1 — Ingesta. Familia: lexicon. Política PROPIO-01: contenido original del equipo o encargado; no se incorporan datasets ni textos de terceros.

## Contrato de entrada

El validador comprueba JSONL UTF-8 sin BOM, salto de línea final, líneas no vacías, claves permitidas, idioma base de la lista de 30 idiomas, variantes incluidas en el lote, mínimo de 16 entradas por variante, identidad de cada entrada, campos léxicos no vacíos, IDs y conceptos únicos, autoría declarada del proyecto y la política no-third-party-dataset-used.

La reutilización de un mismo conceptId entre variantes diferentes está permitida. No se permite repetirlo en dos recursos que cubran la misma variante. El staging vuelve a leer los recursos lexicon previos, verifica su longitud y SHA-256 y compara las entradas antes de registrar un lote nuevo.

## Revisión

Las filas pueden quedar pending-native-speaker-review o approved-native-speaker-review. Una fila aprobada requiere al menos dos revisores distintos, una referencia de evidencia y una fecha UTC válida. El recurso del manifiesto tiene una aprobación doble independiente; no puede estar aprobado si quedan filas pendientes.

Los lotes actuales son borradores asistidos por IA. El validador no los transforma en corpus humano ni certifica que las traducciones, lemas o definiciones sean lingüísticamente correctos. La identidad y competencia real de las personas revisoras y la validez jurídica de la cesión requieren comprobación documental humana.

## Ejecución

El staging usa el comando npm --prefix 1 run stage:own-data. La auditoría usa npm --prefix 1 run audit:own-data. Ambos aplican el mismo contrato JSONL. El staging preserva bytes originales y conserva el SHA-256; la auditoría no promueve recursos ni corrige contenido.

## Estado

No se añadieron entradas ni se modificaron manifiestos. Los 48 registros léxicos existentes por idioma siguen pendientes de revisión nativa. No son corpus empírico ni gold. El cambio no aumenta cobertura ni modifica G-DATA-30.
