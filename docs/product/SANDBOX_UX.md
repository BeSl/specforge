# Sandbox UX

## Goal

The sandbox gives each feature an isolated, reproducible environment for running the project during development.

## User-facing language

Avoid low-level infrastructure language in the main UI.

Prefer:

- Sandbox is running
- Open preview
- Restart
- Rebuild
- Run tests
- View logs
- Snapshot

Avoid exposing by default:

- container namespace
- pod name
- runtime class
- cgroup
- iptables

## Minimum v1 features

- Start sandbox
- Stop sandbox
- Rebuild sandbox
- Stream logs
- Open web/API preview
- Run tests
- Show resource usage
- Destroy sandbox

## Android support in v1

Start with build/test lane:

- Gradle build
- unit tests
- lint
- assembleDebug
- artifact download

Emulator support is optional after web/API sandbox is stable.

## Excluded

- iOS simulator
- macOS app runtime
