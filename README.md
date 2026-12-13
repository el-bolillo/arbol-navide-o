# 🎄 Árbol de Navidad interactivo

Una pequeña experiencia navideña hecha con **HTML, CSS y JavaScript puro**: un árbol animado, nieve, música ambiental y tres regalos especiales que se desbloquean el **24, 25 y 26 de diciembre**. Cada uno muestra una fotografía con su propia canción.

## ▶️ Cómo abrirlo

- **Opción sencilla:** haz doble clic en `index.html`.
- **Recomendado** (sobre todo si lo subes a internet o lo pruebas en el celular): sírvelo con un servidor local, por ejemplo con la extensión *Live Server* de VS Code, o desde esta carpeta:
  ```bash
  python -m http.server 8000
  ```
  y abre `http://localhost:8000`.

## 📁 Estructura

```text
arbol navideño/
├── index.html        ← estructura y textos (frase principal, bienvenida)
├── style.css         ← diseño, colores y animaciones
├── script.js         ← lógica: fechas, regalos, música  (CONFIG al inicio)
└── assets/
    ├── fotos/   regalo1.jpg · regalo2.jpg · regalo3.jpg
    └── musica/  navidad.mp3 · regalo1.mp3 · regalo2.mp3 · regalo3.mp3
```

Solo copia tus archivos con esos nombres en `assets/fotos/` y `assets/musica/`. Si quieres usar otros nombres, cámbialos en `CONFIG`.

## ⚙️ Personalizar (todo en `script.js` → `CONFIG`)

| Opción | Para qué sirve |
| --- | --- |
| `ANIO` | Año de la Navidad (por defecto `2026`). Cambia solo este número para otro año. |
| `HORA_DESBLOQUEO` | Hora en que se abren los regalos (0 = medianoche). |
| `FECHA_SIMULADA` | Para probar: `"2026-12-25T10:00"`. Déjalo en `null` para usar la fecha real. |
| `MUSICA_AMBIENTAL` | Ruta de la música de fondo. |
| `VOLUMEN_AMBIENTAL` / `VOLUMEN_REGALOS` | Volúmenes iniciales (0 a 1). |
| `REGALOS[]` | Por cada regalo: `dia`, `mes`, `foto`, `cancion`, `enlace`, `textoEnlace`, `nombreCancion`, `etiqueta`, `titulo` y `mensaje`. |
| `FRASES_ESPERA` | Frases que aparecen al tocar un regalo que aún está bloqueado. |

La frase principal ("Feliz Navidad…") y el texto de bienvenida se editan directamente en `index.html`.

## 🧪 Probar los desbloqueos

1. En `script.js` pon `FECHA_SIMULADA: "2026-12-24T09:00"` → se abre el regalo 1.
2. Cambia a `"2026-12-25T09:00"` → regalos 1 y 2. `"2026-12-26T09:00"` → los tres.
3. Puedes simular un desbloqueo en vivo con `"2026-12-23T23:59:50"`: en 10 segundos verás cómo se abre el candado.
4. **Vuelve a dejarlo en `null` antes de compartirlo.** (Mientras esté activo aparece una etiqueta roja "Fecha simulada" en la esquina.)

## 🎵 Cómo funciona el audio

- La música ambiental empieza al pulsar **"Encender el árbol"** (los navegadores exigen un primer clic). Se puede pausar, reanudar y ajustar su volumen con el control de arriba a la derecha.
- Al abrir un regalo, la música ambiental se pausa con un fundido y suena **solo** la canción de ese regalo, desde el principio y en bucle mientras la foto está visible.
- Al cerrar la sorpresa, la canción se detiene por completo y la música ambiental vuelve (si estaba activa).
- Los volúmenes elegidos se recuerdan en el navegador.

> Nota: en iPhone/iPad Safari no permite cambiar el volumen desde una página web; ahí se usan los botones físicos del teléfono.
