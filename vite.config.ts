import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

const crossOriginIsolationHeaders = {
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Cross-Origin-Embedder-Policy': 'credentialless',
}

// Vite 8 bundles with rolldown, where Rollup's object form of `manualChunks` is gone.
// The equivalent is one `codeSplitting` group per vendor chunk, matched on package ids.
const vendorGroup = (name: string, packages: string[]) => ({
  name,
  test: (id: string) => {
    const modulePath = id.replace(/\\/g, '/')
    return packages.some((pkg) => modulePath.includes(`/node_modules/${pkg}/`))
  },
})

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    headers: crossOriginIsolationHeaders,
  },
  preview: {
    headers: crossOriginIsolationHeaders,
  },
  build: {
    rollupOptions: {
      output: {
        codeSplitting: {
          groups: [
            vendorGroup('webcontainer-vendor', ['@webcontainer/api']),
            vendorGroup('ui-vendor', [
              'lucide-react',
              '@radix-ui/react-dialog',
              '@radix-ui/react-dropdown-menu',
              '@radix-ui/react-popover',
              '@radix-ui/react-switch',
            ]),
            vendorGroup('app-vendor', [
              '@tanstack/react-query',
              'dompurify',
              'i18next',
              'nanoid',
              'react-hook-form',
              'react-i18next',
              'zod',
              'zustand',
            ]),
          ],
        },
      },
    },
  },
})
