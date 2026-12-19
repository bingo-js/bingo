---
bingo: patch
---

Errors are now printed with their nested `cause`s and `AggregateError` errors, and with only the most relevant stack frames. Set `DEBUG=bingo` to show full stack traces.

- Templates that throw something other than a standard `Error`, such as a string, are now reported as failures. They were previously reported as successes.
- `runTemplate()` no longer prints all properties of failed requests, which could include an authorization token.
- Errors importing a template or config file now include the file's path.
