const CUSTOM_PORTRAITS_KEY = 'erro_critico_custom_portraits_v1';
const MAX_STORED_PORTRAITS = 30;
const TARGET_SIZE = 240;

interface StoredPortraitMap {
  [id: string]: string;
}

function readMap(): StoredPortraitMap {
  try {
    const raw = localStorage.getItem(CUSTOM_PORTRAITS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeMap(map: StoredPortraitMap): boolean {
  try {
    const keys = Object.keys(map);
    if (keys.length > MAX_STORED_PORTRAITS) {
      const trimmed: StoredPortraitMap = {};
      for (const key of keys.slice(keys.length - MAX_STORED_PORTRAITS)) {
        trimmed[key] = map[key];
      }
      localStorage.setItem(CUSTOM_PORTRAITS_KEY, JSON.stringify(trimmed));
      return true;
    }
    localStorage.setItem(CUSTOM_PORTRAITS_KEY, JSON.stringify(map));
    return true;
  } catch {
    return false;
  }
}

export function getCustomPortrait(portraitId: string): string | null {
  if (!portraitId.startsWith('upload_')) return null;
  const map = readMap();
  return typeof map[portraitId] === 'string' ? map[portraitId] : null;
}

export function saveCustomPortrait(dataUrl: string): string | null {
  const random = Math.random().toString(36).slice(2, 10);
  const stamp = Date.now().toString(36);
  const id = `upload_${stamp}_${random}`.slice(0, 36);
  const map = readMap();
  map[id] = dataUrl;
  const ok = writeMap(map);
  return ok ? id : null;
}

export function resizeImageFileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('Selecione um arquivo de imagem válido (JPG, PNG ou WebP).'));
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      reject(new Error('A imagem é muito grande. Escolha um arquivo de até 15 MB.'));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Não foi possível ler a imagem selecionada.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Formato de imagem não suportado.'));
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = TARGET_SIZE;
        canvas.height = TARGET_SIZE;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Não foi possível processar a imagem.'));
          return;
        }

        // Center-crop square covering the portrait frame
        const side = Math.min(img.width, img.height);
        const sx = (img.width - side) / 2;
        const sy = Math.max(0, (img.height - side) * 0.25);

        ctx.fillStyle = '#ECEEF2';
        ctx.fillRect(0, 0, TARGET_SIZE, TARGET_SIZE);
        ctx.drawImage(img, sx, sy, side, side, 0, 0, TARGET_SIZE, TARGET_SIZE);

        const dataUrl = canvas.toDataURL('image/jpeg', 0.8);
        resolve(dataUrl);
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}
