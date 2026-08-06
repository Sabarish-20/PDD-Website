import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      'lucide-react-native': 'lucide-react',
      'react-native': path.resolve(__dirname, 'src/utils/mockRN.js'),
      'react-native-svg': path.resolve(__dirname, 'src/utils/mockRN.js'),
      'expo-av': path.resolve(__dirname, 'src/utils/mockRN.js'),
      'expo-image-picker': path.resolve(__dirname, 'src/utils/mockRN.js'),
      'expo-document-picker': path.resolve(__dirname, 'src/utils/mockRN.js'),
    },
  },
  build: {
    outDir: 'dist',
  },
});
