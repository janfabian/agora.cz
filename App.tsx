import React from 'react';
import { View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import {
  useFonts,
  IBMPlexSans_400Regular,
  IBMPlexSans_500Medium,
  IBMPlexSans_600SemiBold,
  IBMPlexSans_700Bold,
} from '@expo-google-fonts/ibm-plex-sans';
import {
  IBMPlexMono_400Regular,
  IBMPlexMono_500Medium,
  IBMPlexMono_600SemiBold,
} from '@expo-google-fonts/ibm-plex-mono';

import { colors } from './lib/theme';
import { AuthProvider, useAuth } from './lib/auth';
import type { RootStackParamList } from './navigation/types';
import AuthEmailScreen from './screens/AuthEmailScreen';
import AuthOtpScreen from './screens/AuthOtpScreen';
import CaptureScreen from './screens/CaptureScreen';
import AnalyzingScreen from './screens/AnalyzingScreen';
import CaptureErrorScreen from './screens/CaptureErrorScreen';
import SpecScreen from './screens/SpecScreen';
import MyRequestsScreen from './screens/MyRequestsScreen';

const Stack = createNativeStackNavigator<RootStackParamList>();

function RootNavigator() {
  const { session, loading } = useAuth();

  if (loading) {
    return <View style={{ flex: 1, backgroundColor: colors.bg }} />;
  }

  return (
    <Stack.Navigator
      screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }}
    >
      {session ? (
        <>
          <Stack.Screen name="MyRequests" component={MyRequestsScreen} />
          <Stack.Screen name="Capture" component={CaptureScreen} />
          <Stack.Screen name="Analyzing" component={AnalyzingScreen} />
          <Stack.Screen name="Spec" component={SpecScreen} />
          <Stack.Screen name="CaptureError" component={CaptureErrorScreen} />
        </>
      ) : (
        <>
          <Stack.Screen name="AuthEmail" component={AuthEmailScreen} />
          <Stack.Screen name="AuthOtp" component={AuthOtpScreen} />
        </>
      )}
    </Stack.Navigator>
  );
}

export default function App() {
  const [loaded] = useFonts({
    IBMPlexSans_400Regular,
    IBMPlexSans_500Medium,
    IBMPlexSans_600SemiBold,
    IBMPlexSans_700Bold,
    IBMPlexMono_400Regular,
    IBMPlexMono_500Medium,
    IBMPlexMono_600SemiBold,
  });

  if (!loaded) {
    return <View style={{ flex: 1, backgroundColor: colors.bg }} />;
  }

  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <AuthProvider>
        <NavigationContainer>
          <RootNavigator />
        </NavigationContainer>
      </AuthProvider>
    </SafeAreaProvider>
  );
}
