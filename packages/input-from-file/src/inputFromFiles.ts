import { type AnyShape, createInput, type InputWithProps } from 'bingo';
import { z } from 'zod';

export interface InputFromFilesPropsShape extends AnyShape {
  filePaths: z.ZodOptional<z.ZodArray<z.ZodString>>;
  globPatterns: z.ZodOptional<z.ZodArray<z.ZodString>>;
}

export interface InputFromFilePathsProps {
  filePaths: string[];
  globPatterns?: never;
}

export interface InputFromGlobPatternsProps {
  globPatterns: string[];
  filePaths?: never;
}

export type InputFromFilesProps = InputFromFilePathsProps | InputFromGlobPatternsProps;

export const inputFromFiles: InputWithProps<
  Promise<string[] | Error>,
  InputFromFilesPropsShape
> = createInput({
  props: {
    filePaths: z.array(z.string()).optional(),
    globPatterns: z.array(z.string()).optional(),
  },
  produce: async ({ props, fs }) => {
    try {
      const output: string[] = [];
      if (props.filePaths?.length) {
        for (const filePath of props.filePaths) {
          const fileContent = await fs.readFile(filePath);
          output.push(fileContent);
        }
      }
      if (props.globPatterns?.length) {
        const globbedFilePaths = await fs.glob(props.globPatterns);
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
