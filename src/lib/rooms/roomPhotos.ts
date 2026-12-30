export const REAL_ROOM_PHOTO_NUMBERS = new Set([
  '1',
  '2',
  '3',
  '4',
  '5',
  '7',
  '8',
  '9',
  '10',
  '11',
  '12',
  '14',
  '15',
  '16',
  '18',
  '19',
  '20',
  '21',
  '22',
  '24',
  '26',
  '27',
  '28',
  '29',
]);

export function normalizeRoomFotos(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item): item is string => typeof item === 'string')
    .map((item) => item.trim())
    .filter((item) => item.length > 0);
}

export function getDefaultRoomPhotos(numero: string): string[] {
  const normalized = String(numero ?? '').trim();
  if (REAL_ROOM_PHOTO_NUMBERS.has(normalized)) {
    return [`/images/habitaciones/hab-${normalized}.jpg`];
  }
  if (normalized === '6') {
    return ['/images/habitaciones/hab-4.jpg'];
  }
  if (normalized === '23') {
    return ['/images/habitaciones/hab-22.jpg'];
  }
  return ['/images/habitaciones/hab-1.jpg'];
}

export function getRoomPhotos(
  numero: string,
  customFotos?: string[] | null
): string[] {
  const validCustom = normalizeRoomFotos(customFotos);
  if (validCustom.length > 0) {
    return validCustom;
  }
  return getDefaultRoomPhotos(numero);
}

export function getRoomCoverPhoto(
  numero: string,
  customFotos?: string[] | null
): string {
  return getRoomPhotos(numero, customFotos)[0];
}
