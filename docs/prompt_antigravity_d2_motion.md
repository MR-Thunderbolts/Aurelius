### BRIEF & PROMPT TÉCNICO: IMPLEMENTACIÓN DE MOTOR MOTION GRAPHICS (FASE D2) — "AURELIUS BRAND & CONTENT STUDIO"

Hola equipo de Antigravity. Con la Fase D1 (piezas estáticas y guardarraíles de marca) establecida, procedemos a la implementación de la **Fase D2**: dotar al estudio de un motor cinético procedural para generar loops y animaciones cortas para LinkedIn e Instagram Reels/Stories (`1080 × 1350`, `1080 × 1920`, `1584 × 396`), con exportación directa a video en el cliente.

#### 1. REGLAS CINÉTICAS Y COMPORTAMIENTO DE MARCA (D2)

No incorporar animaciones estilo "plantilla de marketing". Todo el movimiento debe seguir la narrativa de **Aurelius**: la disciplina matemática de la arquitectura romana manifestada en computación de terminal.

* **Patrones de Movimiento Permitidos:**
  1. **Marble Scan (Escaner de Mármol Digital):** Barrido de ondas de luz verticales u horizontales a lo largo de las columnas romanas de nodos/mosaicos. Al pasar la onda, los puntos aumentan su radio y su brillo, virando de `Ostrum` (`#351B59`) / `Bolinus` (`#A57AFF`) hacia blanco con destellos estocásticos en `Áureo` (`#D29510`).
  2. **Terminal Typewriter & Cursor:** Los titulares en `Oxygen` y chips en `JetBrains Mono` se introducen mediante escritura de terminal con cursor titilante `_` (`color-bolinus`, ciclo de parpadeo a 530ms).
  3. **Atomic Matrix Pulse:** Variación armónica y suave del tamaño/opacidad de la grilla de puntos (loop sin salto o jitter).
  4. **Data Metric Counter:** Las métricas de sistema se incrementan progresivamente con curva `easeOutExpo`.

#### 2. ESPECIFICACIONES DE LA INTERFAZ (UI MOTION INSPECTOR)

* **Barra de Transporte:**
  * Botones `Play`, `Pause`, `Reset`.
  * Barra de scrubber temporal interactiva con timestamp exacto (`00:00.00 / 00:04.00`).
  * Toggle `Loop Playback`.
* **Sliders Paramétricos:**
  * `Duración del Loop` (2.0s a 8.0s).
  * `Velocidad de Barrido` (Sweep Speed).
  * `Densidad de Destellos Áureos` (0% a 50%).
  * `Modo de Texto`: *Estático*, *Typewriter*, o *Fade Escalado*.
* **Opciones de Exportación:**
  * Selector de contenedor: `MP4 (H.264)` y `WebM`.
  * Selector de tasa de cuadros: `30 FPS` o `60 FPS`.
  * Selector de resolución: `@1x` o `@2x (Ultra-sharp)`.

#### 3. ARQUITECTURA TÉCNICA DEL MOTOR DE RENDER Y VIDEO

* **Renderizado Determinista Cuadro a Cuadro:**
  * Desacoplar el renderizado de exportación de `Date.now()` o `requestAnimationFrame`.
  * Crear una función pura `renderFrame(ctx, frameIndex, totalFrames, config)` que calcule el estado matemático exacto del cuadro $N$. Esto garantiza que la exportación sea idéntica independientemente de la potencia de la GPU del usuario.
* **Pipeline de Codificación en el Cliente:**
  * Renderizar los cuadros en un `<canvas>` oculto en memoria.
  * Usar `canvas.captureStream(0)` junto a `MediaRecorder` para compilar los frames en un Blob de video.
  * Opcional/Recomendado: Para salida directa en `.mp4` compatible con cualquier red social, integrar el build ligero de `@ffmpeg/ffmpeg` (Wasm) para remuxear el stream a H.264 en un web worker en segundo plano sin congelar la interfaz.
* **Modal de Progreso:**
  * Mostrar feedback en tiempo real: barra de progreso, cuadro actual vs total (`FRAME: 180 / 240`) y tiempo restante estimado.

#### 4. ENTREGABLES ESPERADOS DE ANTIGRAVITY

1. Módulo de animación conectado al canvas existente de D1 (`useAureliusMotionEngine`).
2. Exportador de video en cliente con descarga automática (`aurelius-[preset]-[timestamp].mp4`).
3. Compatibilidad total de los presets (LinkedIn Banner animado, Social Portrait 4:5 loop y Story vertical 9:16).