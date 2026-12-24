# EasyTier-Edge

[English](README.md) · [简体中文](README.zh-CN.md)

[![CI](https://github.com/fordes123/easytier-edge/actions/workflows/ci.yml/badge.svg)](https://github.com/fordes123/easytier-edge/actions/workflows/ci.yml)

> [!WARNING]
> This project has migrated to EasyTier's official JavaScript implementation. Redeployment is required due to changes in the configuration format.
> The previous Rust implementation has been archived in the [legacy](https://github.com/fordes123/easytier-edge/tree/legacy) branch and is no longer maintained.

A Cloudflare Workers WebSocket relay using the official [EasyTier JavaScript Cloudflare adapter](https://github.com/EasyTier/EasyTier/tree/main/easytier-js/cloudflare).

## Deploy

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/fordes123/easytier-edge)

Before deployment, configure the network using variables and secrets. `NETWORK_SECRET` is required:

- `NETWORK_SECRET`: Required secret specifying the network password.
- `LOCAL_PRIVATE_KEY`: Optional secret specifying the X25519 private key. Secure Mode is enabled when provided (recommended).
- `NETWORK_NAME`: Optional variable specifying the network name. Defaults to `edge`.
- `PRIVATE_MODE`: Optional variable restricting access from unauthorized external networks. Defaults to `false` (enabling is recommended).

Connect a client with the same configuration:

```sh
easytier-core --network-name '<network-name>' --network-secret '<network-secret>' -p 'wss://<worker-domain>/'
```

## License

LGPL-3.0. See [THIRD_PARTY_NOTICES](THIRD_PARTY_NOTICES.md) for upstream attribution.
