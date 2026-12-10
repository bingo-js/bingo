<h1 align="center">input-from-file-json</h1>

<p align="center">Bingo input that reads a file as JSON.</p>

<p align="center">
	<a href="https://app.codecov.io/gh/bingo-js/bingo/tree/main?components%5B0%5D=input-from-file-json" target="_blank"><img alt="Code Coverage" src="https://img.shields.io/codecov/c/github/bingo-js/bingo?label=%F0%9F%A7%AA%20coverage&component=input-from-file-json" /></a>
	<a href="https://github.com/bingo-js/bingo/blob/main/LICENSE.md" target="_blank"><img alt="License: MIT" src="https://img.shields.io/badge/%F0%9F%93%9D_license-MIT-21bb42.svg"></a>
	<a href="https://npmx.dev/package/input-from-file-json" target="_blank"><img alt="Package version on npmx" src="https://npmx.dev/api/registry/badge/version/input-from-file-json?label=%F0%9F%93%A6%20npmx" /></a>
</p>

```shell
pnpm add input-from-file-json
```

```ts
import { inputFromFileJson } from 'input-from-file-json';

await take(inputFromFileJson, { filePath: 'data.json' });
```

## Options

`inputFromFileJson` takes a single argument, `filePath`, of type `string`.

It reads the `filePath` from disk and returns either:

- [`Error`](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Error): If an error was caught reading or parsing the file
- `unknown`: The result of running `JSON.parse` on the file's text contents

See **[create.bingo > Templates > Concepts > Inputs](https://create.bingo/build/details/inputs)** for more documentation on Inputs.
