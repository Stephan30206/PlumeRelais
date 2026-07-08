import { Redirect, Tabs, useRouter } from 'expo-router';
import { TouchableOpacity } from 'react-native';
import { useAuthStore } from '../../lib/store/authStore';
import { COLORS, SPACING } from '../../constants/colors';
import { Feather } from '@expo/vector-icons';

export default function TabsLayout() {
  const { session, loading } = useAuthStore();
  const router = useRouter();

  if (loading) return null;
  if (!session) return <Redirect href="/(auth)/login" />;

  return (
    <Tabs screenOptions={{
      tabBarStyle: {
        backgroundColor: COLORS.surface,
        borderTopColor: COLORS.border,
        borderTopWidth: 0.5,
        paddingBottom: 8,
        height: 64,
      },
      tabBarActiveTintColor: COLORS.primary,
      tabBarInactiveTintColor: COLORS.textMuted,
      headerStyle: { backgroundColor: COLORS.bg },
      headerTintColor: COLORS.text,
      headerShadowVisible: false,
      headerRight: () => (
        <TouchableOpacity
          onPress={() => {}}
          style={{ marginRight: SPACING.md }}
        >
          <Feather name="bell" size={24} color={COLORS.primary} />
        </TouchableOpacity>
      ),
    }}>
      <Tabs.Screen name="index"
        options={{ title: 'Histoires',
          tabBarIcon: ({ color, size }) => <Feather name="book-open" size={size} color={color} /> }} />
      <Tabs.Screen name="explore"
        options={{ title: 'Explorer',
          tabBarIcon: ({ color, size }) => <Feather name="compass" size={size} color={color} /> }} />
      <Tabs.Screen name="profile"
        options={{ title: 'Profil',
          tabBarIcon: ({ color, size }) => <Feather name="user" size={size} color={color} /> }} />
    </Tabs>
  );
}
