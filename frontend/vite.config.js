import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// https://vitejs.dev/config/
export default defineConfig(({ command, mode }) => {
  // Load env file based on `mode` in the current directory
  const env = loadEnv(mode, process.cwd(), '')
  
  return {
    plugins: [
      tailwindcss(),
      react()
    ],
    define: {
      // Make all environment variables available to the client
      // This is safe for the Firebase and Supabase configuration
      // as these keys are meant to be public in client-side code
      'process.env': env
    }
  }
})
