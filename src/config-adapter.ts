import { env } from 'cloudflare:workers';

import { EasyTierRuntime } from '../EasyTier/easytier-js/runtime/dist/runtime.js';
import { encodeRuntimeConfig } from '../EasyTier/easytier-js/runtime/dist/config.js';

import type {
	CreateRuntimeOptions,
	RuntimeAdapter
} from '../EasyTier/easytier-js/runtime/dist/adapter.js';

const BOOLEAN_VARS = [
	'PRIVATE_MODE',
	'RELAY_ALL_PEER_RPC',
	'DISABLE_RELAY_DATA',
	'DISABLE_RELAY_KCP',
	'DISABLE_RELAY_QUIC',
	'ENABLE_RELAY_FOREIGN_NETWORK_KCP',
	'ENABLE_RELAY_FOREIGN_NETWORK_QUIC'
];

const STRING_VARS = [
	'RELAY_NETWORK_WHITELIST',
	'FOREIGN_RELAY_BPS_LIMIT',
	'INSTANCE_RECV_BPS_LIMIT'
];

const states = [
	'created',
	'starting',
	'running',
	'stopping',
	'stopped'
] as const;

function encodeConfig(config: CreateRuntimeOptions['config']): string {
	const settings = env as typeof env &
		Partial<Record<string, string | boolean>>;

	const lines = [encodeRuntimeConfig(config)];

	if (typeof settings.HOSTNAME === 'string') {
		lines.unshift(`hostname = ${JSON.stringify(settings.HOSTNAME)}`);
	}

	for (const name of [...BOOLEAN_VARS, ...STRING_VARS]) {
		const value = settings[name]?.toString();
		if (value === undefined) continue;

		const isBoolean = BOOLEAN_VARS.includes(name) && (value === 'true' || value === 'false');
		lines.push(`${name.toLowerCase()} = ${isBoolean ? value : JSON.stringify(value)}`);
	}

	if (settings.LOCAL_PRIVATE_KEY) {
		lines.push(
			'',
			'[secure_mode]',
			'enabled = true',
			`local_private_key = ${JSON.stringify(settings.LOCAL_PRIVATE_KEY)}`
		);
	}

	return lines.join('\n') + '\n';
}

export async function createEasyTierRuntime(
	options: CreateRuntimeOptions
): Promise<RuntimeAdapter> {
	const module =
		typeof options.module === 'function'
			? await options.module()
			: options.module;

	const runtime = new EasyTierRuntime(
		module,
		encodeConfig(options.config),
		options.connectWebSocket,
		options.onEvent
	);

	try {
		await runtime.ready;
	} catch (error) {
		await runtime.stop().catch(() => {
		});
		throw error;
	}

	return {
		async connectTcp() {
			throw new Error('TCP data plane is unavailable');
		},

		async listenTcp() {
			throw new Error('TCP data plane is unavailable');
		},

		async status() {
			const health = await runtime.health();
			return {
				state: states[health.state],
				connections: health.connections
			};
		},

		close: () => runtime.stop(),
		canAcceptWebSocket: () => runtime.canAcceptWebSocket(),
		acceptWebSocket: (socket, metadata) =>
			runtime.acceptWebSocket(socket, metadata)
	};
}
