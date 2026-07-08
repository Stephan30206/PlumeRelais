import { Redirect, Stack } from 'expo-router';
import { useAuthStore } from '../../lib/store/authStore';
import { COLORS } from '../../constants/colors';

export default function AuthLayout() {
  const { session, loading } = useAuthStore();
  if (loading) return null;
  if (session) return <Redirect href="/(tabs)" />;

  return (
    <Stack screenOptions={{
      headerShown: false,
      contentStyle: { backgroundColor: COLORS.bg },
      animationEnabled: true,
    }}>
      <Stack.Screen name="welcome" options={{ presentation: 'card' }} />
      <Stack.Screen name="login" options={{ presentation: 'card' }} />
      <Stack.Screen name="register" options={{ presentation: 'card' }} />
    </Stack>
  );
}
