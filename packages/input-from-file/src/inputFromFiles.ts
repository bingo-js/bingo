import { type AnyShape, createInput, type InputWithArgs } from 'bingo';
import { z } from 'zod';

export interface InputFromFilesArgsShape extends AnyShape {
  filePaths: z.ZodOptional<z.ZodArray<z.ZodString>>;
  globPatterns: z.ZodOptional<z.ZodArray<z.ZodString>>;
}

export interface InputFromFilePathsArgs {
  filePaths: string[];
  globPatterns?: never;
}

export interface InputFromGlobPatternsArgs {
  globPatterns: string[];
  filePaths?: never;
}

export type InputFromFilesArgs = InputFromFilePathsArgs | InputFromGlobPatternsArgs;

export const inputFromFiles: InputWithArgs<
  Promise<string[] | Error>,
  InputFromFilesArgsShape
> = createInput({
  args: {
    filePaths: z.array(z.string()).optional(),
    globPatterns: z.array(z.string()).optional(),
  },
  async produce({ args, fs }) {
    try {
      const output: string[] = [];
      if (args.filePaths?.length) {
        for (const filePath of args.filePaths) {
          const fileContent = await fs.readFile(filePath);
          output.push(fileContent);
        }
      }
      if (args.globPatterns?.length) {
        const globbedFilePaths = await fs.glob(args.globPatterns);
        for (const filePath of globbedFilePaths) {
          const fileContent = await fs.readFile(filePath);
          output.push(fileContent);
        }
      }

      return output;
    } catch (error) {
      return error instanceof Error ? error : new Error(error as string);
    }
  },
});
