export const API_URL = 'http://localhost:8080/api';

export function readErrorMessage(error: { error?: { message?: string }; status?: number }, fallback: string): string {
  if (error?.error?.message) {
    return error.error.message;
  }
  if (error?.status === 0) {
    return 'Le serveur est inaccessible. Vérifiez que les services sont démarrés.';
  }
  return fallback;
}
