/**
 * Convierte lo que escribe una persona en un enlace válido:
 * "www.iglesia.cl" → https, un correo → mailto, un teléfono → tel.
 * Acepta también "#contacto" y "/pagina". Devuelve null si no se entiende.
 */
export function toHref(raw: string): string | null {
  const value = raw.trim();
  if (!value) return '';
  if (/^(#|\/(?!\/))\S*$/.test(value)) return value;
  if (/^https?:\/\/[^\s/]+\S*$/i.test(value) || /^(mailto|tel):\S+$/i.test(value)) return value;
  if (/^[^\s@:/]+@[^\s@:/]+\.[^\s@:/]+$/.test(value)) return `mailto:${value}`;
  if (/^\+?[\d\s()-]{7,}$/.test(value)) return `tel:${value.replace(/[\s()-]/g, '')}`;
  if (/^[\w-]+(\.[\w-]+)+([/?#]\S*)?$/.test(value)) return `https://${value}`;
  return null;
}
