// CLI
export { runBingoCli } from './cli/runBingoCli.ts';
export { runTemplateCli } from './cli/runTemplateCli.ts';
export type { CliStatus } from './cli/status.ts';

// Creators
export {
  createInput,
  type InputDefinition,
  type InputDefinitionWithoutProps,
  type InputDefinitionWithProps,
} from './creators/createInput.ts';
export { createTemplate } from './creators/createTemplate.ts';

// Preparation
export type { OptionError } from './preparation/optionErrors.ts';
export {
  type HasOptionsAndMaybePrepare,
  prepareOptions,
  type PrepareOptionsSettings,
} from './preparation/prepareOptions.ts';
export {
  type ResolvedOptions,
  resolveOptions,
  type ResolveOptionsSettings,
} from './preparation/resolveOptions.ts';

// Producers
export { produceTemplate, type ProduceTemplateSettings } from './producers/produceTemplate.ts';

// Runners
export { type ApplyCreationSettings, runCreation } from './runners/runCreation.ts';
export { runInput, type RunInputSettings } from './runners/runInput.ts';
export { runTemplate, type RunTemplateSettings } from './runners/runTemplate.ts';

// Runtime (Miscellaneous)
export { createSystemContext, type SystemContextSettings } from './contexts/createSystemContext.ts';
export { createSystemContextWithAuth } from './contexts/createSystemContextWithAuth.ts';
export { mergeCreations } from './mergers/mergeCreations.ts';
export { applyFilesToSystem } from './runners/applyFilesToSystem.ts';

// Types
export type { AboutBase } from './types/about.ts';
export type {
  CreateTemplateConfig,
  TemplateConfig,
  TemplateCreateConfigSettings,
} from './types/configs.ts';
export type { CreatedScript, CreatedScriptWithOptions, Creation } from './types/creations.ts';
export type {
  Input,
  InputContextWithoutProps,
  InputContextWithProps,
  InputProducerWithProps,
  InputWithoutProps,
  InputWithProps,
  ProvidedInputProps,
  TakeInput,
} from './types/inputs.ts';
export type { ProductionMode } from './types/modes.ts';
export type { LazyOptionalOption, LazyOptionalOptions, OptionsContext } from './types/options.ts';
export type { TemplateSettingsArgs } from './types/settings.ts';
export type { AnyOptionalShape, AnyShape, InferredObject } from './types/shapes.ts';
export type { SystemContext } from './types/system.ts';
export type {
  ContextLog,
  PromiseOrSync,
  RepositoryLocator,
  Template,
  TemplateAbout,
  TemplateContext,
  TemplateDefinition,
  TemplatePrepare,
  TemplatePrepareContext,
  TemplateProduce,
} from './types/templates.ts';

// Re-exports
export type { SystemRunner, SystemRunnerResult } from 'bingo-systems';
