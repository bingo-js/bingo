import {
  type AnyShape,
  type Creation,
  type InferredObject,
  produceTemplate,
  type Template,
  type TemplateSettingsArgs,
} from 'bingo';
import type { BingoSystem } from 'bingo-systems';

import { createMockSystems } from './createMockSystems.ts';

export interface TestProductionSettingsBase {
  system?: Omit<Partial<BingoSystem>, 'take'>;
}

export interface TestTemplateProductionSettings<
  OptionsShape extends AnyShape,
> extends TestProductionSettingsBase {
  options: InferredObject<OptionsShape>;
}

export async function testTemplate<OptionsShape extends AnyShape, Refinements>(
  template: Template<OptionsShape, Refinements>,
  ...args: TemplateSettingsArgs<OptionsShape, TestTemplateProductionSettings<OptionsShape>>
): Promise<Partial<Creation>>;
export async function testTemplate(
  template: Template,
  settings: Partial<TestTemplateProductionSettings<AnyShape>> = {},
): Promise<Partial<Creation>> {
  const { system } = createMockSystems(settings.system);

  return await produceTemplate(template, { ...settings, ...system });
}
