import { widgetConfigs } from '@/widgets/configs';
import { latestMigrationId } from './migrations';
import type { UserConfig } from './schema';

const defaultConfig: UserConfig = {
	version: import.meta.env.APP_VERSION,
	migrationId: latestMigrationId,
	colorScheme: 'classic',
	widgets: Object.fromEntries(
		widgetConfigs.map(({ id, defaults }) => [id, { config: structuredClone(defaults) }])
	)
};

export default defaultConfig;
