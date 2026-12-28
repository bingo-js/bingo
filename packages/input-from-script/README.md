<h1 align="center">input-from-script</h1>

<p align="center">Bingo input that runs a script.</p>

<p align="center">
	<a href="https://github.com/bingo-js/bingo/blob/main/LICENSE.md" target="_blank"><img alt="License: MIT" src="https://img.shields.io/badge/license-MIT-21bb42.svg"></a>
	<a href="https://npmx.dev/package/input-from-script" target="_blank"><img alt="Package version on npmx" src="https://npmx.dev/api/registry/badge/version/input-from-script?style=shieldsio" /></a>
	<a href="https://app.codecov.io/gh/bingo-js/bingo/tree/main?components%5B0%5D=input-from-script" target="_blank"><img alt="Test coverage" src="https://img.shields.io/codecov/c/github/bingo-js/bingo?label=test%20coverage&component=input-from-script" /></a>
</p>

```shell
pnpm add input-from-script
```

```ts
import { inputFromScript } from 'input-from-script';

await take(inputFromScript, { command: 'npm whoami' });
```

## Options

`inputFromScript` takes a single argument, `command`, of type `string`.

It runs the `command` with [`execa`](https://www.npmjs.com/package/execa) and returns either:

- [`Error`](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Error): If an error was caught running the script
- `Result`: The type from `execa`, including the `stdout` property

See **[create.bingo > Templates > Concepts > Inputs](https://create.bingo/build/details/inputs)** for more documentation on Inputs.
