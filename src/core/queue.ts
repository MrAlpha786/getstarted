/**
 * Runs jobs one after the other, so that each starts from what the one before left. The jobs that
 * read, change and save the same thing, from a button or from a command, must go through one.
 * A job that fails does not stop those after it.
 */
export function createQueue() {
	let last: Promise<unknown> = Promise.resolve();
	return <T>(job: () => Promise<T>): Promise<T> => {
		const run = last.then(job);
		last = run.catch(() => {});
		return run;
	};
}
