---
name: bingo-create-config-skill
description: Generate or update the agent skill that a Bingo template ships to its own users, teaching their agents to write that template's config file. Use in a repository that builds a template with bingo or bingo-stratum when asked to add a config skill, document createConfig for agents, or refresh that skill after the template's options, refinements, Presets, or Blocks change. Not for writing a config file in a repository that only uses a template.
---

# Create a config skill for a template

Only a template knows what can be configured in it, so each template ships its own config skill.
You'll inspect the template in this repository, then write `skills/<name>/SKILL.md` for the people who use it.

Its readers have the published package, not this repository.
Describe only what they can import, and never point them to source files here.

## 1. Inspect the template

1. Build the package if its `exports` point to built files, so that you don't inspect stale output.
2. Copy [`inspect-template.mjs`](./inspect-template.mjs) from this skill's directory to the root of the template's package, next to its `package.json`.
3. Run it with `node inspect-template.mjs`, saving the output outside the repository, then delete the copy.

It prints the config file's name, the skill's name, every export, the options, and any Presets and Blocks with their Props.
Trust it over the template's docs, which may name exports that were since renamed or import them from the wrong entry point.
If `publishConfig.exports` is set, check that it has the same entry points as `exports`.

If `createConfig` isn't exported, users can't write a config file at all.
Stop and suggest exporting `template.createConfig` to the template's author, rather than writing a skill that can't work.
The export and the template's `bin` must share one copy of the template: Bingo compares them by identity, so bundling the template separately into each entry point breaks every config file.

Then read the source for what the script can't tell you:

- **Which options are inferred.** Look at `prepare()`, on the template or its Base. Inferred options usually don't belong in a config file.
- **Options shown as `{}` or without a `type`.** These often have a Zod transform. Bingo doesn't parse options from config files, so document the type _after_ the transform.
- **Refinements of non-Stratum templates.** They're only a type, given to `createTemplate`. Check how `produce()` uses each one.
- **What Props do**, when their names aren't enough.

## 2. Write the skill

Follow [`template.md`](./template.md), filling in its `<placeholders>` and removing the sections that don't apply:

| Template                             | Sections to remove                                                                                      |
| ------------------------------------ | ------------------------------------------------------------------------------------------------------- |
| Stratum, with an exported Base       | None                                                                                                    |
| Stratum, without an exported Base    | "Custom Blocks"                                                                                         |
| Not Stratum, with refinements        | "Presets", "Blocks", "Extensions", and "Custom Blocks". Describe the template's own refinements instead |
| Not Stratum, without any refinements | The same, and don't mention `refinements`                                                               |
| Another engine built on Bingo        | As for not Stratum, using that engine's own terms for its refinements                                   |

Use the name the script printed, such as `mfaith-create-config` for `@mfaith/create`, for both the directory and the `name` at the top of `SKILL.md`.
A generic name such as `config` would clash with other packages' skills.

Get these right, because they're easy to get wrong:

- **Copy import specifiers exactly.** `createConfig` may come from a different entry point than the Blocks.
- **List Preset names in the form the `preset` option accepts**, such as `everything`, not `Everything`. Its type is only `string`, so type checking won't catch a wrong one.
- **Keep Blocks that are `NOT EXPORTED` out of examples.** Config files can't add, exclude, or extend them. List their `--add-*` or `--exclude-*` flags, which are the only way to turn them on or off.
- **Mark the Blocks that have an `intake`.** Extensions replace what those Blocks read from existing files, rather than adding to it.
- **Write examples for real needs**, with this template's own Blocks and options. Use an exported Block with Props for Extensions, and a Block that's in no Preset for `add`, if there is one.
- **Annotate exports if the template sets up `isolatedDeclarations`**, using types that it exports, such as `const config: Config = createConfig(...)`.
- **Keep any existing custom sections** when updating a skill, unless they're now wrong.

Keep `SKILL.md` short enough to read in full.
If there are more than about 15 options and Blocks, put their tables in a `reference.md` next to it and link to that.
Give each Prop's name and shape, but summarize large nested types instead of copying them.

## 3. Ship it

Add `"skills/"` to `files` in the template's `package.json`, unless an existing entry already covers it.
If there's no `files`, check that no ignore file excludes `skills/`.

Then tell the author how users get the skill, and offer to add it to the template's docs:

- The template must be a direct dependency, such as with `pnpm add -D <package>`. pnpm doesn't link the skills of transitive dependencies, or of packages run with `pnpm dlx` or `pnpm create`.
- They need pnpm 12.11 or later, and to run `pnpm approve` to allow the package's skills. See <https://pnpm.io/agent-skills>.
- Config files need that dependency anyway, and to be run with the installed copy's `bin`. A copy downloaded by `pnpm dlx` or `pnpm create` is rejected as "not the same object" as the one the config file imports.

## 4. Check it

1. Copy each example into a temporary directory inside the package, where the package can import itself by name. Type-check them with the template's own `tsconfig.json` settings, then delete the directory.
2. Import each example config with Node.js too, to catch exports that only exist as types.
3. Check that every option, Preset, and Block in the skill is in the script's output, and that nothing exported is missing.
4. Run the package manager's pack command, and check that the tarball includes the skill.

Don't test by running the template in its own repository: it would overwrite files there, and may change settings on GitHub.

## Keeping it up to date

The skill is published with the template, so it always matches the installed version, but only if it's updated in the same change as the template.
Rerun this skill whenever options, refinements, Presets, Blocks, Props, or exports are added, renamed, or removed.
Compare the script's new output with the existing skill, and change only what differs.
Suggest adding that step to the repository's contributing docs or agent instructions.
