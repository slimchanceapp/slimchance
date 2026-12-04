// The app's environment variables (SvelteKit 3). Both are public by design:
// the Supabase project's address and its publishable key, which ships in
// every browser bundle (data is guarded by row-level security, not by this
// key). Static, so they are inlined at build time as before.
import { defineEnvVars } from '@sveltejs/kit/env';

export const variables = defineEnvVars({
	PUBLIC_SUPABASE_URL: { public: true, static: true },
	PUBLIC_SUPABASE_PUBLISHABLE_KEY: { public: true, static: true }
});
