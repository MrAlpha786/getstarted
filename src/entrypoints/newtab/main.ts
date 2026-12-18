import { mount } from 'svelte';
import '@/app/app.css';
import App from '@/app/App.svelte';
import { userConfig } from '@/core/config.svelte';
import { theme } from '@/features/theme/theme.svelte';

// Load saved data first, so the page never flashes the defaults.
await Promise.all([userConfig.load(), theme.load()]);

mount(App, { target: document.getElementById('app')! });
