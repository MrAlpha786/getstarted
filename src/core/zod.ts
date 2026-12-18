import { z } from 'zod/v4';

// Extension pages forbid `eval`, which Zod otherwise uses to speed up validation. Schemas must be
// built after this, so every one takes `z` from here.
z.config({ jitless: true });

export { z };
