module github.com/specforge/specforge/apps/api

go 1.22

require github.com/specforge/specforge/packages/sdd-core v0.0.0

replace github.com/specforge/specforge/packages/sdd-core => ../../packages/sdd-core

require github.com/specforge/specforge/packages/sandbox-providers v0.0.0

replace github.com/specforge/specforge/packages/sandbox-providers => ../../packages/sandbox-providers
