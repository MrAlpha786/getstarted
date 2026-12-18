import { createContext } from 'svelte';
import type { SettingsEntry } from './registry';

/** The registered widgets' settings, handed down so that features need not import the widgets. */
export const [getWidgetSettings, setWidgetSettings] = createContext<SettingsEntry[]>();
