export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const PHONE_REGEX = /^[+]?[\d\s().-]{7,20}$/;
export const PIN_CODE_REGEX = /^[A-Za-z0-9\s-]{4,10}$/;

export function isValidEmail(email: string): boolean {
  return EMAIL_REGEX.test(email.trim());
}

export function isValidPhone(phone: string): boolean {
  return PHONE_REGEX.test(phone.trim());
}

export function isValidPinCode(pin: string): boolean {
  return PIN_CODE_REGEX.test(pin.trim());
}

export function isPositiveNumber(value: number | string): boolean {
  const num = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(num) && num > 0;
}

export function validateImageFile(
  file: File,
  maxBytes = 5 * 1024 * 1024,
  allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml']
): string | null {
  if (!allowedTypes.includes(file.type)) {
    return `Unsupported file type for ${file.name}. Allowed: JPG, PNG, WEBP, SVG.`;
  }
  if (file.size > maxBytes) {
    return `${file.name} exceeds the ${(maxBytes / (1024 * 1024)).toFixed(0)} MB limit.`;
  }
  return null;
}
