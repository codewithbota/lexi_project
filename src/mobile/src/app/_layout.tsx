// LEX-33, LEX-36, LEX-41: root layout. Shows the login screens to guests and the app to signed-in users.
import { Stack } from 'expo-router';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { colors } from '@/constants/colors';
import { AuthProvider, useAuth } from '@/features/auth/AuthProvider';

export default function RootLayout() {
  return (
    <AuthProvider>
      <RootNavigator />
    </AuthProvider>
  );
}

function RootNavigator() {
  const { session, isLoading } = useAuth();

  if (isLoading) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  const isSignedIn = session !== null;

  return (
    <Stack screenOptions={{ headerShown: false }}>
      {/* Screens for signed-in users. New screens (library, reader, dictionary) go here. */}
      <Stack.Protected guard={isSignedIn}>
        <Stack.Screen name="index" />
        <Stack.Screen name="add-material" />
        <Stack.Screen name="paste-text" />
        <Stack.Screen name="lesson/[id]" />
        <Stack.Screen name="notes/[lessonId]" />
      </Stack.Protected>

      {/* Screens for guests */}
      <Stack.Protected guard={!isSignedIn}>
        <Stack.Screen name="sign-in" />
        <Stack.Screen name="sign-up" />
      </Stack.Protected>
    </Stack>
  );
}

const styles = StyleSheet.create({
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.background },
});
