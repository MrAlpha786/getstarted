import { createContext } from 'svelte';
import type { RegisteredWidget } from './registry';

/** The registered widgets, handed down so that features need not import them. */
export const [getWidgets, setWidgets] = createContext<RegisteredWidget[]>();
