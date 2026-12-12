const ACCEPTED_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp']);

export function loadImageFile(file: File): Promise<HTMLImageElement> {
  if (!ACCEPTED_TYPES.has(file.type)) {
    return Promise.reject(new Error('Formato no soportado. Usa PNG, JPG o WebP.'));
  }

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error(`No se pudo leer ${file.name}.`));
    reader.onload = () => {
      const result = reader.result;
      if (typeof result !== 'string') {
        reject(new Error(`Contenido inválido en ${file.name}.`));
        return;
      }
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error(`Error al decodificar ${file.name}.`));
      img.src = result;
    };
    reader.readAsDataURL(file);
  });
}

