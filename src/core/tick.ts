/** Calls back now, and then as each second or minute begins. Rests while the tab is hidden. */
export function tick(everySecond: boolean, callback: (time: Date) => void) {
	const step = everySecond ? 1000 : 60_000;
	let timer: ReturnType<typeof setTimeout>;
	const run = () => {
		clearTimeout(timer);
		if (document.hidden) return;
		callback(new Date());
		timer = setTimeout(run, step - (Date.now() % step));
	};
	run();
	document.addEventListener('visibilitychange', run);
	return () => {
		clearTimeout(timer);
		document.removeEventListener('visibilitychange', run);
	};
}
