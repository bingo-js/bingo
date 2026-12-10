<h1 align="center">input-from-script</h1>

<p align="center">Bingo input that runs a script.</p>

<p align="center">
	<a href="https://app.codecov.io/gh/bingo-js/bingo/tree/main?components%5B0%5D=input-from-script" target="_blank"><img alt="Code Coverage" src="https://img.shields.io/codecov/c/github/bingo-js/bingo?label=%F0%9F%A7%AA%20coverage&component=input-from-script" /></a>
	<a href="https://github.com/bingo-js/bingo/blob/main/LICENSE.md" target="_blank"><img alt="License: MIT" src="https://img.shields.io/badge/%F0%9F%93%9D_license-MIT-21bb42.svg"></a>
	<a href="https://npmx.dev/package/input-from-script" target="_blank"><img alt="Package version on npmx" src="https://npmx.dev/api/registry/badge/version/input-from-script?label=%F0%9F%93%A6%20npmx" /></a>
</p>

```shell
pnpm add input-from-script
```

```ts
import { inputFromFetch } from 'input-from-script';

await take(inputFromFetch, { resource: 'npm whoami' });
```

## Options

`inputFromScript` takes a single argument, `command`, of type `string`.

It runs the `command` with [`execa`](https://www.npmjs.com/package/execa) and returns either:

- [`Error`](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Error): If an error was caught running the script
- `Result`: The type from `execa`, including the `stdout` property

See **[create.bingo > Templates > Concepts > Inputs](https://create.bingo/build/details/inputs)** for more documentation on Inputs.
