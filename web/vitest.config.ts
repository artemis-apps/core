import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: {
    alias: [
      {
        // jsdom has no canvas: the mascot renders through an inert stand-in.
        find: /^open-bot-avatar\/dom$/,
        replacement: fileURLToPath(
          new URL('./test/support/mock-open-bot-avatar.ts', import.meta.url),
        ),
      },
    ],
  },
  test: {
    environment: 'jsdom',
    // The platform packages: the design system imports its pictures (SVG files), which Vite
    // resolves and Node does not.
    server: { deps: { inline: [/@ismou-workspace\//] } },
    setupFiles: ['./test/support/setup.ts'],
  },
});
