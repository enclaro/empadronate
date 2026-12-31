# Empadronate

[Empadronate](https://empadronate.com) es una guía cívica educativa, independiente y no oficial. No es un organismo gubernamental ni brinda asesoramiento legal.

Si vivís fuera de la Argentina, la guía te ayuda a distinguir dos pasos: actualizar el domicilio del DNI y comprobar si figurás en el padrón. Busca el consulado por jurisdicción, no por cercanía, y te orienta para pedir turno o elegir el voto por correo.

La guía no pide tu número de DNI, no reserva turnos ni confirma tu inscripción. Esos trámites se hacen en los sitios oficiales.

## Requisitos

- Python 3.11+
- uv
- `rsvg-convert`
- Node 24+
- Chromium

## Compilación y uso local

Generá el sitio estático en una carpeta vacía y servilo en local:

```bash
uv run scripts/build.py dist
python3 -m http.server 8080 --directory dist --bind 127.0.0.1
```

La guía abre en español. Usá `?lang=en` para abrirla en inglés o `?lang=es` para español. Cambiar de idioma conserva la conversación sin guardar respuestas ni búsquedas en la URL. Si actualizás los requisitos de una oficina, revisá también `data/instructions.en.json`.

## Pruebas

```bash
node --test tests/*.mjs
uv run tests/browser.py dist/index.html
uv run tests/languages.py dist
```

La web se genera a partir de `src/index.html.in`, `js/`, `assets/`, `css/` y `data/`. Para alojar una copia, publicá solo `dist/`. Los contadores de uso solo se activan en el dominio original. El código del contador y el esquema sin datos están en `analytics/`.

## Comunidad

Consultá [CONTRIBUTING.md](CONTRIBUTING.md), [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md) y [SECURITY.md](SECURITY.md).

## Licencias y créditos

- **Software:** licencia MIT ([LICENSE](LICENSE)).
- **Datos mundiales adaptados:** [GeoNames](https://www.geonames.org/), con nombres normalizados y coordenadas redondeadas, bajo [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- **Tipografía:** Instrument Sans ([assets/fonts/OFL.txt](assets/fonts/OFL.txt)).
- **Datos oficiales:** conservan sus propios términos.

## Vista previa animada

Para publicar, generá `dist/` en una carpeta limpia con `uv run scripts/build.py dist --web`. La versión web carga el mismo programa desde un archivo local con integridad verificada. Sin `--web` el HTML sigue siendo autónomo.

Para volver a generar el video de seis segundos, ejecutá `uv run scripts/share_motion.py` con Chromium y FFmpeg instalados. Los clientes que no leen `og:video` pueden usar la imagen JPEG de `og:image`.
