import 'react-native-gesture-handler';
import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { Provider as PaperProvider } from 'react-native-paper';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { StatusBar } from 'expo-status-bar';
import { LogBox, AppRegistry } from 'react-native';
import AppNavigator from './src/navigation/AppNavigator';
import { darkTheme } from './src/theme';

// Ignore specific warnings
LogBox.ignoreLogs([
  "Warning: The provided value 'ms-stream' is not a valid 'enum' value",
  "Warning: The provided value 'msi-ssim' is not a valid 'enum' value",
]);

function App() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <PaperProvider theme={darkTheme}>
          <NavigationContainer theme={darkTheme}>
            <StatusBar style="light" />
            <AppNavigator />
          </NavigationContainer>
        </PaperProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

AppRegistry.registerComponent('main', () => App);

export default App;
