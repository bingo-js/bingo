---
bingo: patch
---

Errors are now printed with their nested `cause`s and `AggregateError` errors, and with up to three relevant stack frames each. Set `DEBUG=bingo` to show full stack traces.

- Templates that throw a non-`Error` value or an `Error` from another realm, such as a `node:vm` context, are now reported as failures. They were previously reported as successes.
- `runTemplate()` no longer prints all properties of failed requests, which could include an authorization token.
- Errors importing a config file now include the file's path.
- Invalid `--mode` values and other errors thrown while starting the CLI are now printed as regular errors, rather than crashing.
