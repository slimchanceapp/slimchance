import adapterAuto from '@sveltejs/adapter-auto';
import adapterStatic from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';
import { defineConfig } from 'vite';

// The app is already a fully client-side SPA (root +layout.ts sets
// prerender = true, ssr = false). For the web (Vercel) we keep adapter-auto
// with its default settings so the live deploy is completely unaffected.
// For the native Capacitor build we emit a static bundle (with relative asset
// paths, so it works when served from the app's local origin) that ships
// inside the app. Selected with BUILD_TARGET=capacitor.
const isCapacitor = process.env.BUILD_TARGET === 'capacitor';

export default defineConfig({
	plugins: [
		sveltekit({
			preprocess: vitePreprocess(),
			...(isCapacitor
				? { adapter: adapterStatic({ fallback: 'index.html', strict: false }), paths: { relative: true } }
				: {
						adapter: adapterAuto(),
						// The commit, when shipped through scripts/ship.sh, so the live check can
						// tell the site serves exactly what was verified (ENGINEERING.md).
						// Otherwise SvelteKit's own default: a name made up here would differ
						// between `vite build` and `vite preview`, and the preview wouldn't start.
						// No polling: the app has its own update check (stores/appUpdate.ts) and
						// nothing reads SvelteKit's `updated` (SvelteKit 3 polls hourly by default).
						version: { ...(process.env.APP_VERSION ? { name: process.env.APP_VERSION } : {}), pollInterval: 0 }
					})
		})
	]
});
