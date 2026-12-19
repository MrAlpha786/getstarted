/** Goes to an address in this tab, as a search does. Kept here so that tests can replace it. */
export const openUrl = (url: string) => window.location.assign(url);
