# EasyTier-Edge

[English](README.md) · [简体中文](README.zh-CN.md)

[![CI](https://github.com/fordes123/easytier-edge/actions/workflows/ci.yml/badge.svg)](https://github.com/fordes123/easytier-edge/actions/workflows/ci.yml)

> [!WARNING]
> 本项目已迁移至 EasyTier 官方 JavaScript 实现，由于配置格式变更，需重新部署
> 旧版Rust实现归档于 [legacy](https://github.com/fordes123/easytier-edge/tree/legacy) 不再维护。

运行在 Cloudflare Workers 上的 EasyTier WebSocket 中继，使用[官方 EasyTier JavaScript Cloudflare 适配器](https://github.com/EasyTier/EasyTier/tree/main/easytier-js/cloudflare)。

## 部署

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/fordes123/easytier-edge)

部署前需要通过变量与密钥配置网络，其中 `NETWORK_SECRET` 是必须的：

- `NETWORK_SECRET`: 必填密钥，指定网络密码
- `LOCAL_PRIVATE_KEY`: 可选密钥，X25519 私钥，提供时将启用 Secure Mode (建议配置)
- `NETWORK_NAME`: 可选变量，指定网络名称，默认 `edge`
- `PRIVATE_MODE`: 可选变量，限制未经授权的外部网络接入，默认 `false` (建议配置)

完成后，客户端使用相同配置即可连接节点：

```sh
easytier-core --network-name '<network-name>' --network-secret '<network-secret>' -p 'wss://<worker-domain>/'
```


## 许可证

LGPL-3.0。上游归属信息见 [THIRD_PARTY_NOTICES](THIRD_PARTY_NOTICES.md)。
