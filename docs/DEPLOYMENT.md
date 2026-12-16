# Deployment

How a deployment puts OpenNDX on the network: which paths callers reach through an API gateway, what stays internal, and where data integrators fit. [Deploy with Helm](../deploy/helm/openndx/README.md) sets the services up.

![A deployment of OpenNDX. Data consumer apps, citizens and operators reach it only through API gateways. The API gateway, the public entry point, routes to the Consent Portal, to ThunderID's OIDC discovery, sign-in, token and sign-out endpoints, to the Orchestration Engine's POST /public/graphql and to the Consent Engine's /api/v1. The management API gateway routes the Portal Backend's /api/v1/* for operators and member staff, who use the ondx CLI. Nothing routes to the Policy Decision Point, PostgreSQL or the OpenTelemetry backend. The Orchestration Engine sends sub-queries to the data providers: one that serves GraphQL itself, one behind a data integrator it runs, and several behind a data integrator the exchange runs.](diagrams/deployment.svg)

## What to expose

Expose OpenNDX only through API gateways, and route only these paths. The Orchestration Engine's, Consent Engine's and Portal Backend's READMEs say why their other routes stay internal.

| Path                                                  | Service                                                             | Called by                                                                | Gateway                |
| ----------------------------------------------------- | ------------------------------------------------------------------- | ------------------------------------------------------------------------ | ---------------------- |
| `POST /public/graphql`                                | [Orchestration Engine](../cmd/oe/README.md#security-and-deployment) | Data consumer apps                                                       | API gateway            |
| The web app                                           | [Consent Portal](../portals/apps/consent/README.md)                 | Citizens' browsers                                                       | API gateway            |
| `/api/v1/*`                                           | [Consent Engine](../cmd/ce/README.md#security-and-deployment)       | The Consent Portal, in the citizen's browser                             | API gateway            |
| OIDC discovery, sign-in, token and sign-out endpoints | [ThunderID](../thunderid/README.md)                                 | Consumer apps, citizens and operators                                    | API gateway            |
| `/api/v1/*`                                           | [Portal Backend](../cmd/pb/README.md#security-and-deployment)       | Operators and member staff, with the [`ondx` CLI](../cmd/ondx/README.md) | Management API gateway |

- ThunderID's OIDC discovery document is `/.well-known/openid-configuration` at its public URL. The Consent Portal and `ondx` read ThunderID's other endpoints from it.
- The management API gateway keeps the Portal Backend's access rules apart from the public ones. It can be a gateway of its own or a host of its own on the same gateway.
- Refuse `PUT /users/me` at the gateway that exposes ThunderID ([Refuse self-service attribute changes](../deploy/helm/openndx/README.md#refuse-self-service-attribute-changes)).
- Route nothing to the Policy Decision Point, the Consent Engine's `/internal` API, PostgreSQL or the OpenTelemetry backend. The PDP and the `/internal` API don't authenticate their callers.

## Data integrators

OpenNDX queries every provider over GraphQL. A data integrator serves a provider's data as GraphQL in front of a system that doesn't, such as a REST or SOAP API: it answers each sub-query by calling that system.

- The Orchestration Engine sees a data integrator as the provider. The provider's `url` in the OE's configuration points at the integrator, which serves the schema registered for that provider and accepts the authentication set for it ([Add a data provider](../cmd/oe/PROVIDER_CONFIGURATION.md)).
- A provider can run its own data integrator in front of its system. The exchange can run one for several providers: one endpoint can serve several schemas, with an entry for each in the OE's configuration ([step 2](../cmd/oe/PROVIDER_CONFIGURATION.md#2-add-the-provider-to-configyaml)).
- The Orchestration Engine calls providers and data integrators directly, not through the API gateways. The Helm chart's network policies limit only inbound traffic ([Network policies](../deploy/helm/openndx/README.md#network-policies)).
- The sample Identity Registry ([dev/](../dev/README.md)) is a REST API, `identity-registry-api`, behind a data integrator, `identity-registry-adapter`.
