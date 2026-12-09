---
title: Web Application Security
description: Nineteen web application security topics with defensive guidance.
authors:
  - Prasanna
tags:
  - cybersecurity
  - web-security
  - sql-injection
  - pentesting
---

{{< meta >}}

A topic-by-topic collection of web application security notes. Each page focuses on a vulnerability class and the corresponding defensive controls.

Practice only in intended training environments, and assess other systems only with explicit authorization.

## Topic Pages

{{< cards cols="2" >}}
{{< card link="/docs/06_tools/06.1_web/01-sql-injection/" title="SQL Injection" icon="code" subtitle="Safe database access and parameterized queries." >}}
{{< card link="/docs/06_tools/06.1_web/02-authentication/" title="Authentication" icon="key" subtitle="Identity verification, account recovery, and multi-factor authentication." >}}
{{< card link="/docs/06_tools/06.1_web/03-directory-traversal/" title="Directory Traversal" icon="folder-tree" subtitle="Secure file path handling and controlled file access." >}}
{{< card link="/docs/06_tools/06.1_web/04-os-command-injection/" title="OS Command Injection" icon="terminal" subtitle="Safe process invocation and careful input handling." >}}
{{< card link="/docs/06_tools/06.1_web/05-business-logic-issues/" title="Business Logic Issues" icon="adjustments" subtitle="Workflow validation and server-side business rules." >}}
{{< card link="/docs/06_tools/06.1_web/06-information-disclosure/" title="Information Disclosure" icon="eye" subtitle="Error handling and protection of sensitive data." >}}
{{< card link="/docs/06_tools/06.1_web/07-access-control/" title="Access Control" icon="key" subtitle="Authorization checks and the principle of least privilege." >}}
{{< card link="/docs/06_tools/06.1_web/08-file-upload-vulnerabilities/" title="File Uploads" icon="cloud" subtitle="Upload validation, storage, and safe file serving." >}}
{{< card link="/docs/06_tools/06.1_web/09-ssrf/" title="Server-Side Request Forgery" icon="globe" subtitle="Controls on server-initiated network requests." >}}
{{< card link="/docs/06_tools/06.1_web/10-xxe/" title="XML External Entities" icon="document-text" subtitle="Secure XML parsing and external-entity handling." >}}
{{< card link="/docs/06_tools/06.1_web/11-xss/" title="Cross-Site Scripting" icon="code" subtitle="Context-aware output encoding and browser protections." >}}
{{< card link="/docs/06_tools/06.1_web/12-csrf/" title="Cross-Site Request Forgery" icon="shield-check" subtitle="Request integrity and browser-cookie protections." >}}
{{< card link="/docs/06_tools/06.1_web/13-cors/" title="Cross-Origin Resource Sharing" icon="globe-alt" subtitle="Narrow, explicit cross-origin policies." >}}
{{< card link="/docs/06_tools/06.1_web/14-clickjacking/" title="Clickjacking" icon="eye" subtitle="Framing restrictions and interaction safeguards." >}}
{{< card link="/docs/06_tools/06.1_web/15-deserialization/" title="Deserialization" icon="document-text" subtitle="Safe data formats and strict input validation." >}}
{{< card link="/docs/06_tools/06.1_web/16-ssti/" title="Server-Side Template Injection" icon="code" subtitle="Safe template rendering and context-aware escaping." >}}
{{< card link="/docs/06_tools/06.1_web/17-web-cache-poisoning/" title="Web Cache Poisoning" icon="server" subtitle="Consistent cache keys and cache-control policy." >}}
{{< card link="/docs/06_tools/06.1_web/18-host-header-injection/" title="Host Header Injection" icon="server" subtitle="Host validation and trusted-proxy configuration." >}}
{{< card link="/docs/06_tools/06.1_web/19-request-smuggling/" title="HTTP Request Smuggling" icon="collection" subtitle="Consistent HTTP parsing across intermediaries." >}}
{{< /cards >}}

## Recommended Learning Path

1. Start with the overview for each topic.
2. Use the linked practice environments to reinforce the concepts.
3. Review prevention guidance and apply it to systems you own or are authorized to assess.
