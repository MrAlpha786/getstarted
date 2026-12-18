export interface SearchEngine {
	id: string;
	name: string;
	url: string;
}

const google: SearchEngine = {
	id: 'google',
	name: 'Google',
	url: 'https://www.google.com/search?q='
};

export const searchEngines: SearchEngine[] = [
	google,
	{ id: 'duckduckgo', name: 'DuckDuckGo', url: 'https://duckduckgo.com/?q=' },
	{ id: 'bing', name: 'Bing', url: 'https://www.bing.com/search?q=' },
	{ id: 'yahoo', name: 'Yahoo', url: 'https://search.yahoo.com/search?p=' },
	{ id: 'brave', name: 'Brave', url: 'https://search.brave.com/search?q=' },
	{ id: 'startpage', name: 'Startpage', url: 'https://www.startpage.com/sp/search?query=' }
];

export const getSearchEngine = (id: string) =>
	searchEngines.find((engine) => engine.id === id) ?? google;
