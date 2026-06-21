import { useAuthStore } from '../store/authStore';

/** Access token for authenticated API calls (backend JWT). */
export async function getAdminAccessToken(): Promise<string | null> {
  return useAuthStore.getState().adminUser?.access_token ?? null;
}

export async function verifyAdminToken(token: string): Promise<boolean> {
  try {
    const res = await fetch(
      `${import.meta.env.DEV ? '/api' : (import.meta.env.VITE_API_URL || 'http://localhost:3001/api')}/auth/me`,
      { headers: { Authorization: `Bearer ${token}` } }
    );
    return res.ok;
  } catch {
    return false;
  }
}
