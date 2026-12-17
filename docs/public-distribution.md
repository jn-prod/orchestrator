# Public static distribution

## Hosting model

The public entry point is a static GitHub Pages site built from `site/` in this repository. The repository remains the source of truth for agent definitions and the discovery contract.

GitHub Pages distributes documents; it does not run the Orchestrator runtime. There is no hosted MCP endpoint, dynamic API, credential proxy or server-side execution environment.

## Public endpoints

- `/`: human-readable entry point.
- `/llms.txt`: instructions for LLM clients.
- `/agents.json`: versioned agent registry.
- `/.well-known/agent.json`: discovery metadata.
- `/agents/{id}.json`: declarative agent definition.
- `/schemas/agent.schema.json`: agent definition contract.
- `/schemas/registry.schema.json`: registry contract.

## Agent definition model

Each agent definition declares:

- `contexts`: domain repositories and their public entry points.
- `capabilities`: capability repositories, catalogues and individual skills.
- `tools`: client-provided tools that may be required or optional.
- `policy`: intended default-deny behavior and permission requirements.

Definitions are descriptive configuration. They do not grant tool access and cannot enforce permissions by themselves. A client runtime must validate the definition, resolve only trusted sources, enforce the policy and obtain approval before consequential operations.

## Read, write and execution

### Public reads

Public context and skills can be fetched over HTTPS from GitHub Pages, raw GitHub content URLs and public repository APIs.

### Writes

Writing to GitHub requires an authenticated client integration. Grant the narrowest permissions needed for the operation. Do not expose access tokens in prompts, browser code, agent definitions, repository files or Pages artifacts.

The declared `github.write` permission defaults to `require-approval`. The client must enforce this requirement; the static site cannot.

### Code execution

Code execution requires a runtime supplied by the client, such as a local process, sandbox or an explicitly configured execution tool. The static site does not execute downloaded code.

## Repository ownership

- Orchestrator owns the registry, schemas, definitions and orchestration contracts.
- Gluten owns its domain knowledge and domain-specific skills.
- Capacities owns its reusable frontend and design-system skills.

The registry links to these repositories; it does not vendor or duplicate their contents.

## Deployment

The GitHub Actions workflow validates the registry on pull requests and deploys `site/` on pushes to `main`.

One-time repository setup:

1. In **Settings → Pages**, select **GitHub Actions** as the build and deployment source.
2. Add `agents.nicolasjouanno.com` as the custom domain if it is not already configured.
3. Configure the DNS record using GitHub Pages' current custom-domain instructions.
4. Enforce HTTPS once GitHub Pages has issued the certificate.

The `site/CNAME` file declares the intended custom domain. DNS and repository Pages settings are external configuration and are not changed by this repository workflow.
