import QRCode from 'qrcode';

const WA_TEMPLATE_KEY = 'fotoku_wa_message_template';
const OPERATOR_WA_NUMBER_KEY = 'fotoku_operator_wa_number';
export const DEFAULT_WA_TEMPLATE = 'Halo {name}, terima kasih sudah foto di Fotoku 😊';

/**
 * Clean and normalize phone number for WhatsApp wa.me links.
 * E.g., '0812-3456-7890' -> '6281234567890'
 */
export function normalizePhoneNumber(phone: string, defaultCountryCode = '62'): string {
  // Remove all non-digits
  let cleaned = phone.replace(/\D/g, '');

  if (cleaned.startsWith('0')) {
    cleaned = defaultCountryCode + cleaned.slice(1);
  }

  return cleaned;
}

/**
 * Get configured operator WhatsApp phone number
 */
export function getOperatorWhatsAppNumber(): string {
  if (typeof window === 'undefined') return '';
  return localStorage.getItem(OPERATOR_WA_NUMBER_KEY) || '';
}

/**
 * Save configured operator WhatsApp phone number
 */
export function saveOperatorWhatsAppNumber(phone: string): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(OPERATOR_WA_NUMBER_KEY, phone.trim());
}

/**
 * Get stored WhatsApp message template
 */
export function getWhatsAppTemplate(): string {
  if (typeof window === 'undefined') return DEFAULT_WA_TEMPLATE;
  return localStorage.getItem(WA_TEMPLATE_KEY) || DEFAULT_WA_TEMPLATE;
}

/**
 * Save WhatsApp message template
 */
export function saveWhatsAppTemplate(template: string): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(WA_TEMPLATE_KEY, template.trim());
}

/**
 * Format message with customer details
 */
export function formatWhatsAppMessage(template: string, customerName?: string): string {
  const name = customerName?.trim() || 'Kak';
  return template.replace(/{name}/g, name);
}

/**
 * Build session WhatsApp click-to-chat URL for customer completion QR code.
 * Opens chat to the operator number with prefilled session code.
 * Example: "Hi Fotoku! Saya ingin mengambil foto saya.\nKode sesi: FK-7A29"
 */
export function buildSessionWhatsAppUrl(sessionCode: string, operatorPhone?: string): string {
  const phone = operatorPhone || getOperatorWhatsAppNumber();
  const text = `Hi Fotoku! Saya ingin mengambil foto saya.\nKode sesi: ${sessionCode}`;
  const encodedText = encodeURIComponent(text);

  if (!phone) {
    return `https://wa.me/?text=${encodedText}`;
  }

  const normalized = normalizePhoneNumber(phone);
  return `https://wa.me/${normalized}?text=${encodedText}`;
}

/**
 * Build click-to-chat WhatsApp URL
 */
export function buildWhatsAppUrl(
  phone?: string,
  customerName?: string,
  customTemplate?: string
): string {
  const template = customTemplate || getWhatsAppTemplate();
  const message = formatWhatsAppMessage(template, customerName);
  const encodedMsg = encodeURIComponent(message);

  if (!phone) {
    // If no phone is provided, URL with pre-filled text that user can select any chat for
    return `https://wa.me/?text=${encodedMsg}`;
  }

  const normalized = normalizePhoneNumber(phone);
  return `https://wa.me/${normalized}?text=${encodedMsg}`;
}

/**
 * Generate a high-contrast QR Code Data URL for scanning
 */
export async function generateQRCodeDataUrl(text: string): Promise<string> {
  return QRCode.toDataURL(text, {
    width: 320,
    margin: 2,
    color: {
      dark: '#000000',
      light: '#ffffff',
    },
    errorCorrectionLevel: 'M',
  });
}
