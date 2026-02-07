import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  // Ensure that environment variables prefixed with VITE_ are exposed to the client-side code.
  // The API_BASE_URL will typically be defined in a .env file (e.g., VITE_API_BASE_URL=http://localhost:8000)
  // and accessed via import.meta.env.VITE_API_BASE_URL in the application.
  // No explicit 'define' needed here for API_BASE_URL as Vite handles VITE_ prefixed env vars automatically.
});