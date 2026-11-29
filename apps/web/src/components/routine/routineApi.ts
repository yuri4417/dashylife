export async function requestRoutine<T>(path: string, method = 'GET', body?: unknown): Promise<T> {
  const apiUrl = (import.meta as { env?: { VITE_API_URL?: string } }).env?.VITE_API_URL || '/api';
  const response = await fetch(`${apiUrl}/routine${path}`, {
    method,
    headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!response.ok) {
    const result = await response.json().catch(() => ({}));
    throw new Error(result.error || 'Não foi possível concluir a operação.');
  }
  return response.status === 204 ? undefined as T : response.json();
}
