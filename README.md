# Ismou

A platform of independent apps connected to a core. The core owns accounts, permissions, enrolled apps and authentication (OAuth 2.1 + OpenID Connect); apps get enrolled at runtime by an administrator, never know each other, and share entities through the core. Its documentation: [the SDK's `docs/`](https://github.com/ismou-workspace/sdk/tree/main/docs).

This repository is the core: its API (`api/`) and web client (`web/`), and its image, which is a whole Ismou.

## Install

One container, one volume:

```sh
docker run -d -p 8080:8080 -v ismou:/data -e PUBLIC_URL=https://ismou.example.com ghcr.io/ismou-workspace/core
```

Put a TLS proxy (Caddy, Traefik, Coolify…) in front of port 8080, open it and register: the first account administers the platform. Admin › Marketplace lists Ismou's own applications: install those you want, and add other repositories you trust. Ismou downloads each one, runs it under its own address (`https://ismou.example.com/apps/<id>`) and enrolls it.

**Applications on subdomains.** Each application can rather live on a subdomain (`https://contacts.ismou.example.com`): an origin of its own, safer. Point a wildcard DNS record (`*.ismou.example.com`) at the server, give the proxy a wildcard certificate (a DNS challenge) and pass every host to port 8080, then switch in Admin › Marketplace › Where installed apps live. Ismou checks that a subdomain reaches it before moving anything. With Caddy:

```
ismou.example.com, *.ismou.example.com {
  tls {
    dns <your DNS provider> <its API token>
  }
  reverse_proxy ismou:8080
}
```
Applications running on other servers enroll from their address, in Admin › Applications. [`deploy/docker-compose.yml`](deploy/docker-compose.yml) does the same, with Office's Document Server as an option. See [Marketplace](https://github.com/ismou-workspace/sdk/tree/main/docs/architecture/marketplace.md).

## Develop

Node 26 and pnpm 11.

```sh
pnpm install
pnpm dev
```

Runs the API (http://localhost:4000) and the web client (http://localhost:5173, which proxies the API) in watch mode. The first account registered administers the platform. An app runs next to it with its own `pnpm dev` (clone its repository), and enrolls from its address.

```sh
pnpm lint && pnpm typecheck && pnpm test
pnpm build && pnpm start   # the built server, PUBLIC_URL=http://localhost:4000
```

## Release

`git tag v0.2.0 && git push --tags`: the tag's workflow publishes `ghcr.io/ismou-workspace/core` at that version (and `latest`).

## License

[MIT](LICENSE)
