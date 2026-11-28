import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base './' + HashRouter => works on GitHub Pages under ANY repository name.
export default defineConfig({ plugins: [react()], base: './' });
