import { tryCatchError } from '../utils/tryCatch.ts';

export const tryImportWithPredicate = async <T>(
  importer: (moduleName: string) => Promise<object>,
  moduleName: string,
  predicate: (value: unknown) => value is T,
  typeName: string,
): Promise<Error | T> => {
  const templateModule = await tryCatchError(importer(moduleName));
  if (templateModule instanceof Error) {
    return new Error(`Could not import ${moduleName}: ${templateModule.message}`, {
      cause: templateModule,
    });
  }

  if (!('default' in templateModule)) {
    return new Error(`${moduleName} should have a default exported ${typeName}.`);
  }

  const value = templateModule.default;
  return predicate(value)
    ? value
    : new Error(`The default export of ${moduleName} should be a ${typeName}.`);
};
