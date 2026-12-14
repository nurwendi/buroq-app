import 'react-native-gesture-handler';
import { registerRootComponent } from 'expo';
import './src/utils/BackgroundService';
import './src/utils/ChatNotifications';

import App from './App';
import apiClient from './src/api/client';
import { installErrorReporter } from './src/utils/errorReporter';

// Laporkan error JS yang tidak tertangani ke server (-> log & Sentry). Ikuti alamat server yang dipilih pengguna.
installErrorReporter('admin-app', () => String(apiClient.defaults.baseURL || ''));

// registerRootComponent calls AppRegistry.registerComponent('main', () => App);
// It also ensures that whether you load the app in Expo Go or in a native build,
// the environment is set up appropriately
registerRootComponent(App);
