import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import { useAuth } from '../../src/lib/auth';

export default function TabsLayout() {
  const { role } = useAuth();
  const icon = (name: keyof typeof Ionicons.glyphMap) => ({ color, size }: { color: any; size: number }) => <Ionicons name={name} color={color} size={size} />;
  return (
    <Tabs screenOptions={{ tabBarActiveTintColor: '#4f46e5' }}>
      <Tabs.Screen name="index" options={{ tabBarButtonTestID: "tab-index", title: 'My Todos', tabBarIcon: icon('list') }} />
      <Tabs.Screen name="create" options={{ tabBarButtonTestID: "tab-create", title: 'Create', tabBarIcon: icon('add-circle') }} />
      <Tabs.Screen name="profile" options={{ tabBarButtonTestID: "tab-profile", title: 'Profile', tabBarIcon: icon('person') }} />
      <Tabs.Screen name="admin" options={{ tabBarButtonTestID: "tab-admin", title: 'Admin', tabBarIcon: icon('shield-checkmark'), href: role === 'SUPER_ADMIN' ? undefined : null }} />
    </Tabs>
  );
}
