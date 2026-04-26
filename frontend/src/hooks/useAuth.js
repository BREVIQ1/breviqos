import { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getMe } from '../api/auth.api';
import useAuthStore from '../store/authStore';

export function useAuth() {
  const store = useAuthStore();
  const rawUser = store.user;
  const user = rawUser?.data ? rawUser.data : rawUser;
  const { accessToken, login, logout } = store;

  const { data, isLoading: queryLoading } = useQuery({
    queryKey: ['me'],
    queryFn: getMe,
    enabled: !!accessToken,
    retry: false,
    staleTime: 5 * 60 * 1000, // 5 min — don't re-fetch constantly
  });

  useEffect(() => {
    const u = data?.data?.data?.user;
    if (u) {
      login({
        id: u.id,
        email: u.email,
        firstName: u.first_name,
        lastName: u.last_name,
        role: u.role,
        avatarUrl: u.avatar_url,
      }, accessToken);
    }
  }, [data]); // eslint-disable-line react-hooks/exhaustive-deps

  // If we already have a cached user from login, never block rendering
  const isLoading = queryLoading && !user;

  return { user, isLoading, isAuthenticated: !!user };
}
