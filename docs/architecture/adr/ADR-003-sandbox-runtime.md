# ADR-003: Sandbox runtime strategy

## Status

Accepted for v1 planning.

## Decision

Implement provider-based sandbox runtime.

Initial providers:

1. DockerSandboxProvider
2. DaytonaSandboxProvider later

Future providers:

- gVisor
- Firecracker
- Kubernetes-based isolated runtime
- WebContainers for JS-only projects

## v1 limitations

The first version is not a hardened public multi-tenant cloud. It targets controlled self-hosted or local deployments.
