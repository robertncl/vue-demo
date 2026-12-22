# Security policy

## Supported versions

Only the latest commit on `master` is supported.

## Reporting a vulnerability

Please report it privately, not in a public issue:
[open a private report](https://github.com/robertncl/vue-demo/security/advisories/new).

Include what an attacker could do, the steps to reproduce it, and the commit you tested.

## Scope

Wanderlog is a demo that runs entirely in the browser. It has no backend, accounts or payments, and
everything you save stays in your browser's `localStorage`. Examples of what is in scope: script
injection through a link or saved data, a way around the Content-Security-Policy, and a vulnerable
dependency that reaches the built app.
