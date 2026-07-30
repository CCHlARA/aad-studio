# AAD Studio — Web

Onepager en dos idiomas (DE / EN) con switcher manual y detección automática del idioma del navegador en la primera visita. Sitio estático: sin build, sin dependencias, sin CDN externos.

## Cómo previsualizar

Desde la carpeta `web/`, levanta un servidor local:

```bash
python3 -m http.server 8080     # o:  npx serve .
```

Luego abre `http://localhost:8080/`. Te redirige a `/de/` o `/en/` según el navegador.

> No abras los HTML con doble click. Los paths relativos (`../assets/…`) necesitan un servidor; con `file://` da 404.

## Estructura

```
web/
├── index.html              ← detecta idioma y redirige a /de/ o /en/
├── de/
│   ├── index.html          ← versión alemana (canonical)
│   ├── impressum.html
│   ├── datenschutz.html
│   └── agb.html
├── en/                     ← mismos cuatro archivos en inglés
├── assets/
│   ├── css/styles.css      ← @font-face + tokens + componentes
│   ├── js/main.js          ← intro, switcher, scroll secrets, cookie
│   ├── fonts/              ← Inter + Barlow Condensed en woff2 (self-hosted)
│   ├── images/
│   ├── svg/
│   └── videos/
├── AAD-intro-preview.html      ← borradores de trabajo, no forman parte del sitio
├── AAD-intro-variante-2.html
└── AAD-menu-preview.html
```

## Estado actual

- ✅ Intro completa (línea viajera → DESIGN BEGINNT MIT EINER LINIE → logo AAD → SCROLL DOWN)
- ✅ **01 Auftritt**: video de ambiente + grid de construcción + logo AAD DESIGN STUDIO en SVG, que se dibujan al entrar en pantalla
- ✅ **02 Analog**: video loop de la ciudad (día → atardecer → día, 15 s)
- ✅ **03 Digital**: video loop
- ✅ Idiomas DE / EN con switcher y auto-detección
- ✅ Fuentes self-hosted → sin conexión a Google, DSGVO limpio
- ✅ Impressum / Datenschutz / AGB en ambos idiomas
- ✅ Cookie banner, `prefers-reduced-motion`, Schema.org, `hreflang`
- ✅ **El secreto AAD**: al hacer scroll por Auftritt/Analog/Digital se ilumina la letra correspondiente del logo del header

## Auftritt — cómo está montado

Tres capas dentro de un mismo marco 16:9 (`.auftritt-stage`), para que coincidan exactamente en cualquier tamaño de ventana:

1. `<video>` — ambiente generado con IA (focos, niebla, reflejo del piso). Sin logo ni grid.
2. `.ag-grid` — el grid de construcción en SVG, medido 1:1 sobre el archivo original de Andreas (`INFO_elements/AAD--Logo-Bühne__01-Grau.png`).
3. `.ag-logo` — el lockup AAD DESIGN STUDIO, los mismos trazos que usa la intro.

Ambos SVG se dibujan solos (`stroke-dasharray` + `pathLength="1"`) cuando la sección entra en viewport.

**Para reencuadrar el grid** solo se tocan tres variables en `styles.css`, bloque *01 · AUFTRITT*:

```css
.auftritt-stage {
  --art-h: 54%;      /* tamaño del grid, en % de la altura de la escena */
  --art-x: 49.05%;   /* centro del grid, horizontal */
  --art-y: 70.9%;    /* centro del grid, vertical */
}
```

Hay un override para móvil al final del mismo bloque.

## Publicación

Esta carpeta (`web/`) **es** la raíz del repositorio. El resto de `01_AAD/` (borradores .docx, material fuente, INFO_elements) se queda fuera a propósito.

Está configurado como **vista previa privada de cara a buscadores**:

- `<meta name="robots" content="noindex, nofollow">` en las 8 páginas
- `robots.txt` con `Disallow: /`

Es a posta: evita que Google indexe la URL de github.io y luego compita con `aadstudio.de`. **Al publicar en el dominio real hay que quitar las dos cosas** y volver a poner las rutas `canonical` / `hreflang` como absolutas (`https://www.aadstudio.de/de/` …), que ahora son relativas para funcionar en un subdirectorio.

### Caché

Los enlaces a `styles.css` y `main.js` llevan `?v=20260730a`. **Cada vez que cambies el CSS o el JS, sube ese número** en las 9 páginas; si no, los navegadores seguirán sirviendo la versión vieja y no verás tus cambios.

```bash
# subir la versión de golpe en todas las páginas
cd web && grep -rl '?v=20260730a' --include=*.html . | xargs sed -i '' 's/?v=20260730a/?v=20260731a/g'
```

## Pendiente

- 🔲 Rellenar los campos marcados en amarillo (`.legal__todo`) en Impressum / Datenschutz / AGB: USt-IdNr., hoster, plazos de pago, tarifa horaria, jurisdicción, fechas. Las AGB son un borrador: conviene que las revise un abogado.
- 🔲 Favicons + imagen Open Graph
- 🔲 Bildmarke gráfica de AMANDI en el footer (hoy solo va la wortmarke)
- 🔲 Confirmar con Supremo el título de la sección 01: el mockup dice `AUFTRITT = MARKE` (implementado), el docx v3 dice `MARKE = AUFTRITT`
- 🔲 `assets/videos/analog-city.mp4` (3,5 MB) ya no se usa — borrarlo antes del launch si no hace falta

## Peso de los medios

| Archivo | mp4 | webm |
|---|---|---|
| auftritt-loop | 1,2 MB | 0,5 MB |
| analog-loop | 3,5 MB | 2,2 MB |
| digital-loop | 0,8 MB | 0,3 MB |

Los navegadores modernos cargan el webm; Safari cae al mp4.

## Decisiones congeladas (v3 aprobada por Supremo)

- Tagline: *Design beginnt mit einer Linie.*
- Tonalidad: **du** (informal)
- AAD = Auftritt / Analog / Digital → conexión **implícita**
- Shop: **AMANDI**
- Fuentes: **Inter + Barlow Condensed** (SIL OFL)
- Paleta: blanco → gris → negro (industrial chrome)
