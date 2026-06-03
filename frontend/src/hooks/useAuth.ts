import { useEffect } from 'react';
import { useAuthStore } from '../store/authStore';

// Persisted in localStorage so the same device keeps the same ID across reloads.
// Use incognito/private windows to simulate different players in dev.
function getOrCreateUserId(): number {
  const stored = localStorage.getItem('munchkin_mock_id');
  if (stored) return Number(stored);
  const id = Math.floor(Math.random() * 9_000_000) + 1_000_000;
  localStorage.setItem('munchkin_mock_id', String(id));
  return id;
}

const USER_ID = getOrCreateUserId();

export function useAuth() {
  const { isAuthenticated, setAuth } = useAuthStore();

  useEffect(() => {
    if (isAuthenticated) return;
    setAuth(
      { id: USER_ID, first_name: `Player${USER_ID % 10000}`, username: `player${USER_ID}`,
        photo_url: `https://api.dicebear.com/7.x/adventurer/svg?seed=${USER_ID}` },
      `user:${USER_ID}`,
    );
  }, [isAuthenticated, setAuth]);

  return useAuthStore();
}
