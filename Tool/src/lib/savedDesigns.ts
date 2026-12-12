export interface SavedDesign {
  id: string;
  name: string;
  createdAt: number;
  json: string;
}

const DESIGNS_KEY = 'aurelius-studio:designs';
export const AUTOSAVE_KEY = 'aurelius-studio:autosave';

export function listDesigns(): SavedDesign[] {
  try {
    const raw = localStorage.getItem(DESIGNS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is SavedDesign =>
        Boolean(item) &&
        typeof item.id === 'string' &&
        typeof item.name === 'string' &&
        typeof item.createdAt === 'number' &&
        typeof item.json === 'string'
    );
  } catch {
    return [];
  }
}

export function saveDesign(name: string, json: string): SavedDesign[] {
  const current = listDesigns();
  const cleanName = name.trim() || `Diseño ${new Date().toLocaleDateString('es-ES')}`;
  const entry: SavedDesign = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name: cleanName,
    createdAt: Date.now(),
    json,
  };
  const next = [entry, ...current].slice(0, 30);
  try {
    localStorage.setItem(DESIGNS_KEY, JSON.stringify(next));
  } catch {
    // ignore storage quota errors
  }
  return next;
}

export function deleteDesign(id: string): SavedDesign[] {
  const next = listDesigns().filter((item) => item.id !== id);
  try {
    localStorage.setItem(DESIGNS_KEY, JSON.stringify(next));
  } catch {
    // ignore storage errors
  }
  return next;
}

export function writeAutosave(json: string): void {
  try {
    localStorage.setItem(AUTOSAVE_KEY, json);
  } catch {
    // ignore storage errors
  }
}

export function readAutosave(): string | null {
  try {
    return localStorage.getItem(AUTOSAVE_KEY);
  } catch {
    return null;
  }
}

