<h1 align="center">input-from-file</h1>

<p align="center">Bingo input that reads a file or list of files as text.</p>

<p align="center">
	<a href="https://app.codecov.io/gh/bingo-js/bingo/tree/main?components%5B0%5D=input-from-file" target="_blank"><img alt="Code Coverage" src="https://img.shields.io/codecov/c/github/bingo-js/bingo?label=%F0%9F%A7%AA%20coverage&component=input-from-file" /></a>
	<a href="https://github.com/bingo-js/bingo/blob/main/LICENSE.md" target="_blank"><img alt="License: MIT" src="https://img.shields.io/badge/%F0%9F%93%9D_license-MIT-21bb42.svg"></a>
	<a href="https://npmx.dev/package/input-from-file" target="_blank"><img alt="Package version on npmx" src="https://npmx.dev/api/registry/badge/version/input-from-file?label=%F0%9F%93%A6%20npmx" /></a>
</p>

```shell
pnpm add input-from-file
```

```ts
import { inputFromFile } from 'input-from-file';

await take(inputFromFile, { filePath: 'data.txt' });
```

`input-from-file` provides two Bingo inputs:

- `inputFromFile` allows you to provide a single file path and it returns the contents of that file as a string.
- `inputFromFiles` provides two ways to retrieve a list of files: a list of specific file paths or a list of glob patterns to match against. The contents of the resulting files will be returned as a string array.

## `inputFromFile`

`inputFromFile` takes a single prop, `filePath`, of type `string`.

It reads the `filePath` from disk and returns either:

- [`Error`](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Error): If an error was caught reading the file
- `string`: The text contents of the file

## `inputFromFiles`

`inputFromFiles` accepts two different ways of retrieving files:

- `filePaths: string[]` - the specific list of file paths that you want to retrieve.
- `globPatterns: string[]` - a list of glob patterns to match files against.

It reads the files matching the provided prop and returns either:

- [`Error`](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Error): If an error was caught reading any of the files
- `string[]`: The text contents of the matched files

## Additional Reading

- Check out **[create.bingo > Templates > Concepts > Inputs](https://create.bingo/build/details/inputs)** for more documentation on Inputs.
