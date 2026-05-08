# Security Model

## v1 security posture

SpecForge v1 is intended for local or trusted self-hosted deployments.

It is not yet a hardened public multi-tenant sandbox platform.

## Main risks

- Untrusted code execution
- Secret leakage into sandbox
- Host filesystem access
- Network abuse
- Git token misuse
- Agent command abuse

## v1 mitigations

- No privileged containers
- No host Docker socket mounting
- Resource limits
- Sandbox lifetime limits
- Explicit allowed commands
- Separate Git tokens per installation/user
- Audit log for sandbox and Git operations

## Future hardening

- gVisor / Firecracker isolation
- Kubernetes NetworkPolicy
- Per-sandbox service accounts
- Secret broker
- Egress policy
- Signed audit events
