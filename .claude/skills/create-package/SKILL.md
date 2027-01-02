---
name: create-package
description: Add a new package to the bingo monorepo (bingo-js/bingo), covering its files, dependencies, registration, docs, changeset, and checks. Use whenever the user asks to create, add, scaffold, or extract a package in this repo's `packages/` directory. For an `input-from-*` package, start with the `create-input` skill, which uses this one.
---

# Create a package in this repo

## 1. Settle the basics

A new package has a public name and its own releases, so first check that the code doesn't belong in an existing one. If the request doesn't settle these, ask before creating anything:

- **Name:** `bingo-<name>` for libraries, `input-from-<resource>` for Inputs, and `@bingo/<name>` for private, internal packages.
- **Published or private:** private packages skip some steps below.
- **Public API:** what it exports, and which existing packages will use it.

## 2. Create the files

Copy `package.json`, `README.md`, `tsconfig.json`, and `tsdown.config.ts` from the closest existing package, rather than writing them from memory, so versions and settings match the rest of the repo:

| New package                               | Copy from                                                  |
| ----------------------------------------- | ---------------------------------------------------------- |
| Doesn't use other Bingo packages          | `packages/bingo-fs`                                        |
| Shares types or values with Bingo         | `packages/bingo-testers`                                   |
| An Input                                  | `packages/input-from-file`, as described in `create-input` |
| Private, used from source by the monorepo | `packages/build`, which has no `tsdown.config.ts`          |

Don't copy `CHANGELOG.md`. Changesets creates it with the first versioned release.

Then edit the copies:

- **`package.json`:**
  - Replace the old name in `name` and `repository.directory`, and write a new `description`.
  - Point `homepage` at the package's docs page. Inputs use `https://www.create.bingo`.
  - Set `version` to `0.0.0`. The changeset sets the first real version.
  - Replace the dependencies, as described below.
  - Ask the user whether to change `contributors`.
- **`tsconfig.json`:** set `references` to every workspace package the source or tests import, except `@bingo/build`. Remove it if there are none. Keep `"types": ["node"]` and the `@types/node` dev dependency only if the code uses Node.js APIs or globals.
- **`tsdown.config.ts`:** no changes for a package with one entry point. For a `bin`, see `packages/bingo`.
- **`README.md`:** replace every use of the old name, including those in the badge URLs. Keep the heading, badges, and closing docs link, and rewrite the rest.

Put the source in `src/`, with one main export per file, named after it, and its test beside it. Export the public API by name from `src/index.ts`. `export *` is a lint error, relative imports end in `.ts`, and `isolatedDeclarations` means exports need explicit types.

### Dependencies

- **`dependencies`:** what the package uses internally, with a caret range such as `^1.2.3`.
- **`peerDependencies`:** Bingo packages, and `zod`, when users pass their types or values in or get them back. Also add workspace peers to `devDependencies`.
- **`devDependencies`:** always `@bingo/build`, plus anything only used in tests. Pin outside packages to an exact version.
- Use `workspace:^` for every package in this repo, in all three.
- If another package already uses a dependency, use the same version.

## 3. Register it

- **`tsconfig.json`** (root): add `{ "path": "./packages/<name>" }` to `references`, next to related packages. Without it, `pnpm typecheck` skips the package.
- **`codecov.yml`:** for a published package, add a component with its name and path, in alphabetical order. The README's coverage badge depends on it.

The workspace, Vitest, tsdown, and Knip find new packages by themselves. Only add to `knip.config.ts` if Knip reports something that's wrong.

Run `pnpm install` to link the package and update `pnpm-lock.yaml`. The lockfile change belongs in the PR. If the install also changed `.claude/skills/.gitignore`, restore that file.

## 4. Document it

Skip this for private packages. Inputs are documented in their README instead, as described in `create-input`.

- Add a page in `packages/site/src/content/docs/`: `build/packages/<name>.mdx` for a general package, or under `engines/<engine>/` for one that belongs to a templating engine. Follow the layout of a page already there.
- Add the page to the sidebar in `packages/site/astro.config.ts`.
- Point the README's closing link at the page.

## 5. Add a changeset

Skip this for private packages. Otherwise, add a file in `.changeset/` with a `minor` bump, which releases the package as `0.1.0`:

```markdown
---
'bingo-example': minor
---

Added `bingo-example`: a short description of what it does.
```

If existing packages changed too, such as when code moved out of one, give each its own changeset.

## 6. Check it

Run these from the repo root and fix what they report:

```shell
pnpm format
pnpm build
pnpm typecheck
pnpm lint
pnpm lint:spelling
pnpm knip
pnpm knip --strict
pnpm dedupe --check
pnpm test run packages/<name>/ --coverage --coverage.include="packages/<name>/src/**"
```

- Filter tests by path, as above, not with `--project`, which makes the coverage report empty.
- If `pnpm lint` reports errors in `packages/site`, run `pnpm --filter=site prebuild` first.
- If you changed the site, also run `pnpm site:build`, which checks its links.

Then run `git status` and make sure only the files you meant to change are listed.

## 7. Tell the user how to do the first release

Skip this for private packages. The release workflow uses npm trusted publishing, which can only be set up for a package that's already on npm. So the user has to publish the first release themselves. Don't run the publish command for them.

Give them these steps, with the real package name filled in. They need to be done after the package's PR is merged, but before the next "Version Packages" PR is, or the release workflow will fail to publish the new package.

1. On an up-to-date `main`, publish it locally. This releases `0.0.0`, and the workflow then releases `0.1.0` from the changeset.

   ```shell
   npm login
   pnpm install
   pnpm build
   pnpm --filter <name> publish
   ```

2. In the package's settings on npmjs.com, add a trusted publisher for GitHub Actions:
   - **Organization or user:** `bingo-js`
   - **Repository:** `bingo`
   - **Workflow filename:** `release.yml`
   - **Environment:** leave empty
   - **Allowed actions:** `npm publish`, not `npm stage`
