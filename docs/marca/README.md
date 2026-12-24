# Manual de marca de Hackeruna

Una revista técnica escrita por quien construye. Este manual asegura que siempre se distinga la noticia del trabajo propio. La versión visual, con muestras y componentes, está en [`docs/diseno/Marca.html`](../diseno/Marca.html).

## Regla central

**Papel y tinta es periodismo. Cian lleno es trabajo de Juan.**

Si algo no es un proyecto, servicio o libro de Juan, nunca va sobre un fondo cian. Todo bloque promocional lleva su sello: "Proyecto de Juan", "Trabaja con Juan" o "Libro de Juan".

## Logo

- Símbolo: la cerradura, que ya estaba en el logo original. Archivos: [`simbolo.svg`](logo/simbolo.svg) y [`cerradura.svg`](logo/cerradura.svg).
- El nombre va siempre en mayúsculas, en Archivo expandida (ancho 112 a 125), peso 900.
- Espacio libre: el ancho de la cerradura por cada lado.
- Tamaño mínimo: 120 px con nombre, 16 px solo el símbolo.
- No se gira, no lleva degradado y no cambia el cian por otro color.
- Se retiran el portátil del logo original y la "H" con degradado.

## Color

El contraste sigue la fórmula WCAG; el mínimo para texto es 4,5:1. En el código son variables CSS de `src/styles.scss`.

| Variable | Uso | Claro | Oscuro |
|---|---|---|---|
| `--papel` | Fondo principal | `#F3F6F6` | `#0A1216` |
| `--papel2` | Secciones de apoyo | `#E4EBEC` | `#14212A` |
| `--tinta` | Texto y botones | `#0A1216` (17,4:1) | `#EAF1F2` (16,5:1) |
| `--gris` | Texto secundario | `#48565C` (7,0:1) | `#A3B2B8` (8,7:1) |
| `--linea` | Líneas y bordes | `#BFCBCE` | `#2C3D46` |
| `--cian` | Trabajo de Juan | `#19C3E6` (9,0:1 con tinta) | `#3AD0EF` (10,3:1 con tinta) |
| `--enlace` | Enlaces y foco | `#00607A` (6,5:1) | `#5AD7F2` (11,2:1) |
| `--alerta` | Solo fallas de seguridad | `#B3240D` (6,1:1) | `#FF8D77` (8,4:1) |

**Nunca texto blanco sobre cian**: da 2,1:1 y no se lee. Sobre cian siempre va tinta `#0A1216`, también en modo oscuro.

## Tipografía

Tres familias libres, alojadas en `public/fonts`. Cada una tiene un solo trabajo.

- **Archivo condensada** (ancho 75, peso 800): titulares.
- **Archivo expandida** (ancho 125, peso 900): solo el nombre de la marca.
- **Archivo normal** (ancho 100, pesos 400 a 700): menús, botones, fechas e interfaz.
- **Source Serif 4**: lectura de artículos, de 19 a 21 px, interlínea 1,62 y líneas de hasta 66 caracteres.
- **JetBrains Mono**: solo código real, nunca como adorno.

| Nivel | Clase | Móvil | Desktop | Interlínea |
|---|---|---|---|---|
| Portada | `.t0` | 38 px | 86 px | 0,98 |
| Sección | `.t1` | 34 px | 68 px | 1,0 |
| Noticia | `.t2` | 26 px | 38 px | 1,08 |
| Menor | `.t3` | 20 px | 24 px | 1,16 |
| Interfaz | `body` | 17 px | 17 px | 1,5 |

Mínimo absoluto: 14 px.

## Retícula

Doce columnas que se apilan (`.g12` y `.c3` a `.c9`).

| Pantalla | Ancho | Margen | Comportamiento |
|---|---|---|---|
| Móvil | 320 a 760 px | 18 a 30 px | Una columna, menú desplegable, botones a todo el ancho |
| Tablet e iPad vertical | 761 a 1000 px | 30 a 40 px | Una columna con pares de seis, menú completo |
| iPad horizontal y laptop | 1001 a 1440 px | 40 a 56 px | Doce columnas |
| Desktop grande | Desde 1440 px | 56 px | Contenido centrado a 1440, fondos a todo el ancho |

Espacios: 4, 8, 12, 20, 28, 44, 72 y 104 px. Esquinas rectas y sin sombras. Zona táctil mínima de 44 px y foco visible en todos los controles.

## Imágenes

- Cada noticia lleva su imagen, al lado o debajo del titular, completa y **sin texto encima**.
- En listas: miniatura de 1200×630 a la derecha del titular. En el artículo: a todo el ancho, debajo del título.
- Imágenes nuevas: mejor una ilustración o captura que no repita el titular.
- Proyectos: una captura real del producto, con marco de tinta de 2 px.
- Si falta la imagen, se muestra la cerradura.
- Fotos de personas y pantallas reales. Sin bancos de imágenes ni robots genéricos.
- Plantillas de portada de 1200×630: [noticia](../diseno/PortadaNoticia.html), [seguridad](../diseno/PortadaSeguridad.html) y [proyecto](../diseno/PortadaProyecto.html).

### Iconos y vistas previas

`scripts/brand-images.cjs` genera los iconos de la app (`public/icons`), las pantallas de inicio de iPhone y iPad y las imágenes para compartir (`src/assets/share`). Si cambia un dibujo, cambia también el nombre del archivo: WhatsApp y los móviles guardan el anterior.

La imagen de una noticia debe pesar menos de 550 KB; si pesa más, el sitio comparte una versión reducida.

## Movimiento

Demostración en [`docs/diseno/Movimiento.html`](../diseno/Movimiento.html). Todos los efectos avanzan y retroceden con el scroll.

1. **La cerradura se abre** (`.portal`): firma de la marca, para bloques de trabajo propio.
2. **La gravedad se comprime** (`.cifra`): solo en seguridad.
3. **El archivo crece** (`.crece`): barras por año.
4. **Las noticias entran en orden** (`.sube`).
5. **Progreso de lectura** (`.prog`): solo en artículos.

Es CSS nativo, sin librerías. El estado base es el final, así que sin soporte se ve todo. Con movimiento reducido no se mueve nada. Nunca se altera la velocidad ni la dirección del scroll.

## Voz

Directa, técnica y en segunda persona. Primero el dato que cambia algo para quien lee.

| Así sí | Así no |
|---|---|
| El try/catch no te salva: actualiza a 26.15.1 | Descubre la increíble vulnerabilidad que revoluciona Node.js |
| Cuesta lo mismo, pero rompe tu API | Una nueva era de la inteligencia artificial |
| Conecto tus sistemas con Claude o ChatGPT | Soluciones innovadoras de vanguardia |
| Enviar mensaje | ¡Vamos allá! |

El nombre del producto se escribe siempre **MiTimbra** (mitimbra.com).
