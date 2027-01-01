export function getApiBaseUrl(): string {
  const raw = import.meta.env.VITE_API_BASE_URL;
  if (!raw || typeof raw !== 'string' || !raw.trim()) {
    throw new Error(
      'Не задана переменная окружения VITE_API_BASE_URL. Укажите адрес API партнёра в .env.',
    );
  }
  return raw.trim().replace(/\/+$/, '');
}
