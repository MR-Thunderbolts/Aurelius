# Aurelius Brand & Content Studio — D2 (Motion Graphics Engine)

**Documento de Especificación de Animación, Motor de Render y Exportación de Video**

**Versión:** 2.0 (D2 - Generador Dinámico de Loops y Micro-Interacciones de Marca)

**Entorno de Marca:** Aurelius (Arquitectura Romana Clásica × Terminal de Ingeniería de Software)

## 1. Visión y Objetivo de la Fase D2

La fase D2 expande el generador estático (D1) transformándolo en una herramienta de animación determinista para el equipo interno. Permite crear videos cortos, historias dinámicas, banners animados y loops para LinkedIn e Instagram Reels/Stories (`1080 × 1350`, `1080 × 1920`, `1584 × 396`), con renderizado fluido a 60 FPS en el cliente y exportación a video (`WebM` / `MP4`) sin requerir After Effects ni herramientas externas complejas.

La premisa central sigue siendo la misma: **guardarraíles estrictos**. Las animaciones no son transiciones genéricas ni efectos caóticos de red social; son micro-comportamientos calculados que reflejan la computación atómica de los nodos y la solemnidad de las columnas de arquitectura clásica.

## 2. Tipología de Movimiento Permitida ("Gramática de Movimiento Aurelius")

Toda animación dentro del estudio debe pertenecer a una de las siguientes 4 familias de movimiento cinético estipuladas:

| Efecto de Movimiento | Duración Canónica | Curva de Aceleración | Descripción Técnica y Uso de Marca |
| :--- | :--- | :--- | :--- |
| **01. Marble Scan (Barrido Lumínico)** | 3.0 s a 6.0 s (Loop) | `easeInOutSine` | Una onda luminosa continua recorre vertical u horizontalmente las columnas de nodos/mosaicos, encendiendo nodos en `Bolinus` (`#A57AFF`) y micro-destellos en `Áureo` (`#D29510`) sobre el fondo `Atrum` (`#262626`). |
| **02. Terminal Cursor & Stream (Reveal)** | 1.5 s a 4.0 s | `linear` o `steps(n)` | Los titulares en `Oxygen` y etiquetas en `JetBrains Mono` se tipean o revelan carácter por carácter acompañados del cursor parpadeante `_` (`color-bolinus`), con ritmo de consola SSH. |
| **03. Pixel Matrix Pulse (Respiración Atómica)**| 4.0 s a 8.0 s (Loop continuo) | `easeInOutQuad` | Variación armónica del radio y opacidad de los puntos del mosaico romano. Simula actividad de cómputo en segundo plano manteniendo el área central de lectura despejada. |
| **04. Kinetic Metric Count (Contador de Datos)** | 1.0 s a 2.5 s | `easeOutExpo` | Las métricas técnicas (`+45.2%`, `99.9%`, `v2.0.4`) se incrementan numéricamente desde 0 con efecto de rodillo de datos hasta fijarse en su valor nominal. |

## 3. Controles del Panel de Animación (UI D2)

Se añade una pestaña **Motion** en el panel inspector lateral:

```
+--------------------------------------------------------------+
| Panel Inspector: [ESTÁTICO (D1)] | [MOTION (D2)]             |
+--------------------------------------------------------------+
| [▶ REPRODUCIR]  [⏹ DETENER]  [LOOP: ON]   Progreso: 02.4s / 04.0s
|                                                              |
| Efecto de Fondo:                                             |
| [o] Marble Scan   [ ] Matrix Pulse   [ ] Disolución Cósmica  |
|                                                              |
| Slider Velocidad de Ciclo:       [----o----] 4.0s            |
| Slider Intensidad del Destello:  [------o--] 75%             |
| Slider Acento Áureo en Nodos:    [--o------] 20%             |
|                                                              |
| Animación de Texto:                                          |
| [o] Typewriter Cursor   [ ] Fade Stagger   [ ] Estático      |
|                                                              |
| Formato de Salida:                                           |
| (•) MP4 (H.264 / Canvas Capture)  ( ) WebM  ( ) GIF 60fps    |
| Resolución: [@1x Nativo] [@2x High-DPI]                     |
|                                                              |
| [ EXPORTAR VIDEO RENDERING... ]                              |
+--------------------------------------------------------------+
```

## 4. Pipeline Técnico de Captura y Exportación en el Cliente

Para evitar la necesidad de un servidor de render (Node Canvas / FFmpeg backend), la exportación se resuelve 100% en el navegador utilizando estándares web modernos:

1. **Reloj de Simulación Desacoplado (Frame-by-Frame Determinism):**
   * Durante la vista previa, la animación corre con `requestAnimationFrame(timestamp)`.
   * Durante el proceso de **Exportación**, se desacopla del tiempo real: el motor avanza cuadro por cuadro a intervalos matemáticos exactos ($\Delta t = 1/60\text{ s}$ para 60 FPS) pintando el `<canvas>` sincrónicamente.
2. **Codificación de Video:**
   * Utilización de la API nativa `MediaRecorder` sobre `canvas.captureStream(0)` (solicitando frames explícitos con `track.requestFrame()`) para generar contenedores `video/webm;codecs=vp9`.
   * Integración de `@ffmpeg/ffmpeg` (WebAssembly) en el cliente para transmuxear el WebM a `MP4 (H.264)` estándar, garantizando compatibilidad nativa con los uploads de LinkedIn e Instagram.
3. **Manejo de Memoria:**
   * Limpieza de buffers de frames y garbage collection forzado entre renders.
   * Barra de progreso con porcentaje real de frames renderizados (`[ RENDERING FRAME 142/240 — 59% ]`).

## 5. Integración de Componentes y Código Base de Animación

El motor de animación reutiliza las estructuras de coordenadas del fuste y capitel de las columnas de la landing page hero existente en Astro, extrayendo las fórmulas trigonométricas de onda:

$$\text{intensidad}(x, y, t) = \sin\left(\frac{y}{\lambda} - \omega t\right) \cdot \cos\left(\frac{x}{\lambda_x}\right)$$

Donde cada nodo proyecta su color base `Ostrum` / `Bolinus` e incrementa su brillo hacia blanco o destellos dorados `Áureo` al paso del frente de onda.