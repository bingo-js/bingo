---
bingo: patch
---

Added a new cli flag that can be used in conjunction with `--remote` to control the visibility setting for the created GitHub repo. The options are `public`, `private`, and `internal`, with `public` being the default.

| Value    | Access Level                                                                                                  | Availability & Use Case                                                                                                            |
| -------- | ------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| public   | Visible to anyone on the internet (including unauthenticated users). Anyone can view and fork the repository. | Available on all accounts. Ideal for open-source projects, public documentation, and portfolios.                                   |
| private  | Restricted exclusively to the repository owner and explicitly invited collaborators or teams.                 | Available on all accounts. Best for proprietary code, pre-release work, and personal projects.                                     |
| internal | Visible to all members of the same GitHub Enterprise account, but hidden from the public internet.            | Only available for organizations owned by a GitHub Enterprise account. Used for InnerSource practices and shared internal tooling. |
