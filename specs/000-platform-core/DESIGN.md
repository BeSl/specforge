# DESIGN: SpecForge Platform Core

## Architecture overview

SpecForge consists of:

- Web UI
- API service
- Worker service
- PostgreSQL
- Redis/NATS
- Git provider abstraction
- Sandbox provider abstraction

## Main modules

| Module | Responsibility |
|---|---|
| SDD Core | Stage model, artifacts, stale rules |
| Git Providers | GitHub/GitLab operations |
| Sandbox Providers | Docker/Daytona runtime lifecycle |
| Worker | async jobs and command execution |
| Web UI | friendly control plane |

## Sandbox provider interface

Required methods:

- CreateEnvironment
- StartEnvironment
- StopEnvironment
- RebuildEnvironment
- DestroyEnvironment
- StreamLogs
- RunCommand
- GetPreviewEndpoints
- GetResourceUsage

## Git provider interface

Required methods:

- ConnectRepository
- ReadFile
- WriteFile
- CreateBranch
- CommitChanges
- CreatePullRequest
- GetChecks

## Stale propagation

When an artifact changes:

- determine artifact stage
- find downstream stages
- mark dependent artifacts stale
- show stale reason in UI
- allow regenerate/rerun/waive actions
