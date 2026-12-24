import { createEasyTierCloudflare } from "@easytier/cloudflare";

const easytier = createEasyTierCloudflare<Env>({
	namespace: (env) => env.EASYTIER_CORE,
	config: (env) => ({
		networkName: env.NETWORK_NAME,
		networkSecret: env.NETWORK_SECRET,
		instanceName: "easytier-edge",
		encryption: true,
	}),
});

export class EasyTierCoreObject extends easytier.DurableObject {}
export default easytier;
