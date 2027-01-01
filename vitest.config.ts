import { defineConfig } from 'vitest/config'

// Unit tests in Node. They do not load the SvelteKit plugin; #lib/*
// resolves through package.json imports.
export default defineConfig({
  test: {
    reporters: ['dot'],
    watch: false,
    include: ['src/**/*.test.ts'],
  },
})
