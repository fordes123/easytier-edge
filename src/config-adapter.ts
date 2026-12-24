import { env } from 'cloudflare:workers';

import { EasyTierRuntime } from '../EasyTier/easytier-js/runtime/dist/runtime.js';
import { encodeRuntimeConfig } from '../EasyTier/easytier-js/runtime/dist/config.js';

import type {
	CreateRuntimeOptions,
	RuntimeAdapter
} from '../EasyTier/easytier-js/runtime/dist/adapter.js';

const booleanFlags = [
	'private_mode',
	'relay_all_peer_rpc',
	'disable_relay_data',
	'disable_relay_kcp',
	'disable_relay_quic',
	'enable_relay_foreign_network_kcp',
	'enable_relay_foreign_network_quic'
] as const;

const stringFlags = [
	'relay_network_whitelist',
	'foreign_relay_bps_limit',
	'instance_recv_bps_limit'
] as const;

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

	const lines = [
		encodeRuntimeConfig(config),
		'disable_kcp_input = true',
		'disable_quic_input = true'
	];

	for (const flag of booleanFlags) {
		const value = settings[flag.toUpperCase()];
		if (value === undefined) continue;

		const literal =
			value === 'true' || value === 'false'
				? value
				: JSON.stringify(value);

		lines.push(`${flag} = ${literal}`);
	}

	for (const flag of stringFlags) {
		const value = settings[flag.toUpperCase()];
		if (value === undefined) continue;

		lines.push(`${flag} = ${JSON.stringify(String(value))}`);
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
