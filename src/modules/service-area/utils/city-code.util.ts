export function generateCityCode(cityName: string): string {
  const normalized = cityName
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '');

  return normalized.slice(0, 3);
}