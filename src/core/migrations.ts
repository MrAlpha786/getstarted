import type { UserConfig } from './schema';

interface Migration {
	/** Increasing number; data with a lower `migrationId` gets this migration. */
	id: number;
	up: (config: UserConfig) => UserConfig;
}

// Append new migrations at the end. Never edit or reorder released ones.
const migrations: Migration[] = [{ id: 30250820, up: (config) => config }];

export const latestMigrationId = migrations.at(-1)!.id;

export const needsMigration = (config: UserConfig) => (config.migrationId || 0) < latestMigrationId;

export function migrate(config: UserConfig, appVersion: string): UserConfig {
	const pending = migrations.filter((migration) => migration.id > (config.migrationId || 0));
	return pending.reduce(
		(current, migration) => ({
			...migration.up(current),
			version: appVersion,
			migrationId: migration.id
		}),
		config
	);
}
