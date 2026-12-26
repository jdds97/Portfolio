// @ts-check
import { defineConfig } from 'astro/config';

// https://docs.astro.build/en/reference/configuration-reference/
export default defineConfig({
	site: process.env.SITE_URL || 'https://jdds97.github.io',
	base: process.env.BASE_PATH || '/',
	compressHTML: true,
	build: { inlineStylesheets: 'always' },
	// The CSS minifier moves animation-timeline into the animation shorthand, and browsers then drop the whole rule.
	vite: { build: { cssMinify: false } },
});
