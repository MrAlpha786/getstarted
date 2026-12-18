import { widgetConfigs } from '@/widgets/configs';

/** What widgets keep outside the settings, by widget id. */
export async function exportFiles() {
	const files = await Promise.all(
		widgetConfigs.map(async (spec) => [spec.id, await spec.file?.get()] as const)
	);
	return Object.fromEntries(files.filter(([, value]) => value));
}

export async function importFiles(files: Record<string, unknown>) {
	for (const spec of widgetConfigs) {
		if (spec.file && Object.hasOwn(files, spec.id)) await spec.file.set(files[spec.id]);
	}
}
