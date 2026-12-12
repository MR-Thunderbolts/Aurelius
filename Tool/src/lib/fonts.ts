export async function ensureBrandFontsReady(): Promise<boolean> {
  if (typeof document === 'undefined' || !('fonts' in document)) {
    return false;
  }

  try {
    await Promise.all([
      document.fonts.load('400 16px "Oxygen"'),
      document.fonts.load('700 48px "Oxygen"'),
      document.fonts.load('400 16px "JetBrains Mono"'),
      document.fonts.load('700 16px "JetBrains Mono"'),
    ]);
    await document.fonts.ready;
    return true;
  } catch {
    try {
      await document.fonts.ready;
    } catch {
      // ignore fallback
    }
    return false;
  }
}

