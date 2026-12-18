export function languageKey(language) {
  return String(language ?? '').trim().toLocaleLowerCase();
}

export function languageLabel(language) {
  return String(language ?? '')
    .trim()
    .toLocaleLowerCase()
    .replace(/(^|\s)(\p{L})/gu, (_, gap, letter) => `${gap}${letter.toLocaleUpperCase()}`);
}

export const TixifyLanguages = [
  'Assamese',
  'Bengali',
  'Bhojpuri',
  'Bodo',
  'Chhattisgarhi',
  'Dogri',
  'English',
  'Gujarati',
  'Haryanvi',
  'Hindi',
  'Kannada',
  'Kashmiri',
  'Konkani',
  'Magahi',
  'Maithili',
  'Malayalam',
  'Manipuri',
  'Marathi',
  'Nepali',
  'Odia',
  'Punjabi',
  'Rajasthani',
  'Sanskrit',
  'Santali',
  'Sindhi',
  'Tamil',
  'Telugu',
  'Tulu',
  'Urdu',
];
