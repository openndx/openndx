# Privacy and Data Protection

OpenNDX is an open-source data exchange framework that lets applications query data across many providers in a single request, while enforcing field-level access policies and obtaining consent from data owners where required. The [Lanka Software Foundation](https://opensource.lk/) (LSF) develops and maintains it.

This statement explains what data the software handles, how it is protected, who is responsible, and the steps to be followed to ensure protection. The [architecture page](docs/ARCHITECTURE.md) describes the components it names.

## Data OpenNDX handles

OpenNDX does not collect or keep the records it exchanges. They stay with the data providers that hold them. OpenNDX passes each field an application is authorized to see at the moment it is requested, and keeps no copy.

To work, a deployment handles the following data, some of it in systems the operator runs alongside OpenNDX:

- **Exchanged records, to answer queries.** Once a query passes the authorization and consent checks, the Orchestration Engine fetches the requested fields from the providers and passes them to the application. It stores none of them and logs none of their values.
- **Consent records, to enforce each data owner's decision and show it back to them.** Each holds the owner ID, the application, the names of the fields requested, the decision and its dates, but never the field values. The operator chooses which identifier is the owner ID. No API deletes a consent record, so each stays, whatever its status, until the operator deletes it in the database.
- **[Audit records](internal/audit/README.md), to show who asked for or changed what.** Each query's record holds the application, the names of the fields requested, the decisions and, where a field needs consent, the owner ID. It never holds a value from a provider's data. Error messages from providers are recorded as received, so providers should keep personal data out of them. Each change made through the Portal Backend records who made it. Audit records are kept only if the operator connects an OpenTelemetry backend.
- **Member details, to identify and contact member organizations.** The Portal Backend stores each member organization's name and, if given, a contact email address and phone number. Its API can change or clear the contact details. No API deletes a member, so each stays until the operator deletes it in the database.
- **Accounts.** These are held in the identity provider, ThunderID, not in OpenNDX.
- **Sign-in state.** The Consent Portal keeps the data owner's sign-in token in their own browser, for that session only.
- **Logs, for troubleshooting.** OpenNDX's services log events and errors. As on any website, the Consent Portal's web server records visitors' IP addresses.

## How personal data is protected

Protection is built into how OpenNDX works, so every data provider gets the same safeguards without building its own.

- **No central copy.** Records stay with the data providers that hold them. OpenNDX fetches only what a request needs and keeps nothing afterwards.
- **Field-level access.** Each field is public, restricted to approved applications, protected by consent, or both ([policy model](cmd/pdp/POLICY_MODEL.md)). An application receives only the fields it is authorized for; if a request asks for any other field, the whole request is refused.
- **Consent where required.** For consent-protected fields, the data owner sees which application is asking, and which fields it wants, before granting consent ([consent lifecycle](cmd/ce/CONSENT_LIFECYCLE.md)).
- **A recorded legal basis.** Access to a consent-protected field without consent is possible only through a [grant](cmd/pdp/POLICY_MODEL.md#consent-bypass) that records its legal basis. Every such access is flagged in the audit records.
- **A record of every release.** Each request is recorded in the audit system the operator connects, with the application, the fields requested and the outcome. Without one, no audit record is kept. Values from providers' data are never recorded.
- **Authenticated access.** Every request to the public APIs carries an access token whose signature, issuer, audience and expiry are [checked on arrival](internal/authn/README.md#token-checks), and administrative functions need specific permissions. The internal APIs check no token; instead, [network policies](deploy/helm/openndx/README.md#network-policies), switched on by default, limit each internal service to the services it needs.
- **Encrypted connections.** The services connect to their databases over TLS by default. The operator puts TLS in front of the services, which serve plain HTTP inside the deployment, and encrypts stored data on its own infrastructure.
- **Data stays where the operator puts it.** OpenNDX runs on infrastructure the operator chooses, in the country it chooses. The software sends no data to LSF or any third party.

## Who is responsible

Each deployment is run by an organization, the operator, on infrastructure and in a country it chooses. The operator is responsible for the personal data the deployment handles and for complying with the law that applies to it. Which law that is depends on where the deployment runs, for example the European Union's General Data Protection Regulation (GDPR) or a national data protection act.

The operator tells people, in its own privacy notice, what it does with their data, including the data it releases without asking them. That notice is what applies to the deployment; this statement describes the software, so the notice can be accurate.

Each data provider is responsible for the records it holds, and each consumer for the data it receives. The law that applies, and the agreements between the operator, the providers and the consumers, set each one's exact role.

LSF runs no deployment and has no access to any. OpenNDX sends no telemetry or analytics to LSF or any third party; it connects only to systems the operator configures.

## Before going live

Follow the [Helm chart's guide](deploy/helm/openndx/README.md). For personal data, these steps matter most:

- agree with each data provider which fields go to which applications, and on what legal basis;
- carry out a data protection impact assessment where the law requires one;
- send the [audit records](internal/audit/README.md#export) to an OpenTelemetry endpoint;
- [refuse ThunderID's `PUT /users/me`](deploy/helm/openndx/README.md#refuse-self-service-attribute-changes), through which a signed-in user can change their own owner ID;
- remove the [sample users](thunderid/README.md#entries-for-local-use-only);
- decide who may give applications access to fields: with the [bundled roles](cmd/pb/AUTHORIZATION.md#roles), any member can;
- limit who has direct access to the databases, the logs and the audit backend;
- set how long to keep consent records, audit records, accounts, logs and backups.

## Once the deployment is live

The operator also needs to:

- stay on a [supported version](SECURITY.md#supported-versions), so the deployment gets security fixes;
- review the [access grants](cmd/pdp/POLICY_MODEL.md#access-grants) and revoke those no longer needed: a field left out of an application's policy keeps its grant until the grant expires;
- report personal data breaches as the law requires.

## People's rights and contact

Data owners see their consents in the Consent Portal and can revoke an approval. The application's next query then needs a new consent while the field still requires one; a [consent bypass](cmd/pdp/POLICY_MODEL.md#consent-bypass) lifts that requirement for one application. OpenNDX can't take back what the application already received. To see, correct or delete other data about you, contact the organization that runs the deployment: the provider that holds a record corrects it. The law may also give you other rights, such as to object to or restrict the use of your data, and to complain to a data protection authority. The platform's own records can be [exported as JSON](docs/ARCHITECTURE.md#exporting-data).

Send questions about this statement to [contact@opensource.lk](mailto:contact@opensource.lk).
