# DATA-197 — entrenamiento privado combinado de corpus externos autorizados

**Fecha:** 5 de diciembre de 2026.  
**Estado:** implementación en validación automatizada; el entrenamiento combinado real queda pendiente del workflow DATA-197.

## Objetivo

Unificar en una sola ejecución privada las fuentes aprobadas por DATA-185 y la fuente danesa aprobada por DATA-196. Cada entrada se audita de forma independiente antes de copiar sus documentos a un workspace combinado. No se relajan licencias, no se habilitan nuevas fuentes y no se mezclan textos externos con el corpus original propio.

- DATA-185: cinco obras individuales PD/PD/CC0 aprobadas para desarrollo y perfil estadístico privado.
- DATA-196: Project Gutenberg eBook 13175, *Ved Vejen*, Herman Bang, danés, con su licencia, atribución y alcance específico de entrenamiento privado.

## Implementación

- Orquestador: `scripts/train-combined-authorized-development-profile.mjs`.
- Auditoría exportada DATA-196: `auditProjectGutenbergDanish()`.
- Entrenador: reutiliza DATA-194 (n-gramas Unicode 1/2/3 con claves SHA-256).
- Pruebas: `tests/combined-authorized-development-profile.test.mjs`.
- Workflow: `.github/workflows/area2-data197-combined-authorized-training.yml`.
- Workspace combinado privado: `2/.private-combined-development-corpus/` (ignorado por Git).

## Flujo ejecutable

1. Ejecuta la auditoría offline de DATA-185: comprueba catálogo allowlist, manifiestos, bytes/hash y el perfil previo.
2. Ejecuta la auditoría offline de DATA-196: comprueba identidad del eBook 13175, licencia, hashes bruto/preparado y diagnósticos.
3. Copia solo los directorios fuente auditados, sin enlaces simbólicos ni tipos especiales y con límites de archivos/bytes.
4. Reentrena un perfil combinado desde cero en workspace privado. DATA-194 incluye solo fuentes con observación completa, cero omisiones y ajuste consistente de idioma, escritura y dirección.
5. Vuelve a auditar el perfil y graba un índice local de políticas, procedencia, idiomas candidatos, exclusiones, hash del perfil y cobertura base, sin reproducir el contenido.
6. Publica en CI solo métricas agregadas y elimina los tres workspaces temporales al finalizar.

## Límites de entrenamiento y uso

El resultado es una línea base estadística ortográfica, no un modelo neuronal y no modifica pesos de un LLM. El perfil no guarda texto, fragmentos ni n-gramas literales: solo frecuencias y hashes de n-gramas. Los recursos conservan su licencia y atribución en manifiestos privados.

Todos los usos quedan limitados a desarrollo/entrenamiento estadístico interno: runtime=false, product=false, gold=false y redistribution=false. El resultado no acredita escritos originales propios, no cuenta como cobertura G-DATA-30 y no habilita COMPRENSIÓN-30. No infiere variantes regionales: cada fuente acredita únicamente su tag base exacto.

Las fuentes mixtas o incompletas no se fuerzan al entrenamiento. Se conservan en la lista de exclusión junto con códigos de razón.

## Uso local

Primero adquirir los workspaces privados por separado:

```bash
npm --prefix 2 run acquire:authorized-development-corpus -- --sources all --workspace 2/.private-development-corpus
npm --prefix 2 run acquire:project-gutenberg-danish-development -- --workspace=2/.private-pg-danish-corpus
```

Después entrenar el perfil unificado:

```bash
npm --prefix 2 run train:combined-authorized-development-profile -- \
  --data185-workspace=2/.private-development-corpus \
  --data196-workspace=2/.private-pg-danish-corpus \
  --workspace=2/.private-combined-development-corpus
```

Auditarlo sin descargar otra vez:

```bash
npm --prefix 2 run audit:combined-authorized-development-profile -- \
  --workspace=2/.private-combined-development-corpus
```

Los tres workspaces contienen textos externos y deben permanecer privados, fuera de Git y de carpetas públicas.

## Validación real

El workflow DATA-197 vuelve a adquirir ambos conjuntos desde sus fuentes autorizadas, verifica las auditorías offline y produce un perfil combinado en staging efímero. El informe debe registrar número de fuentes candidatas, idiomas base, fuentes incluidas/excluidas, códigos de razón, fuentes/idiomas entrenados, puntos de código, hash del perfil y resultado de auditoría.

La integración queda demostrada solo cuando el workflow concluye correctamente; los tests sintéticos o el código incorporado no cuentan como entrenamiento real.

## Próximos pasos

1. Pasar las pruebas DATA-197 y la suite completa de Área 2.
2. Ejecutar las seis adquisiciones reales dentro del workflow y revisar exclusiones/idiomas.
3. Confirmar que el perfil combinado se audita y que se borran los workspaces efímeros.
4. Ampliar el catálogo solo con recursos individualmente revisados, priorizando idiomas sin fuente de desarrollo aprobada.
5. Mantener bloqueada la interpretación COMPRENSIÓN-30 hasta demostrar adquisición de escritos originales en los 30 idiomas y 97 variantes.
