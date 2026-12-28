// Prints what a Bingo template's package really exports and lets users configure.
// Copy this file to the root of the template's package before running it: that's
// what lets Node.js resolve the package by its own name, the way users import it.
import { readFile } from 'node:fs/promises';

const { bin, exports: entries, name } = JSON.parse(await readFile('package.json', 'utf8'));
const configPrefix = name.replace(/^@/, '').replaceAll('/', '-');
const entryPaths =
  entries && typeof entries === 'object' && Object.keys(entries).some((key) => key.startsWith('.'))
    ? Object.keys(entries).filter((key) => !/\*|\.json$/.test(key))
    : ['.'];

const exported = new Map();
let template;

for (const entryPath of entryPaths) {
  const specifier = name + entryPath.slice(1);
  for (const [key, value] of Object.entries(await import(specifier))) {
    exported.set(
      value,
      key === 'default' ? `default from '${specifier}'` : `import { ${key} } from '${specifier}'`,
    );
    if (key === 'createConfig') {
      template = value({}).template;
    }
  }
}

const describeExport = (value) => exported.get(value) ?? 'NOT EXPORTED';

const describeSchemas = (shape = {}) =>
  Object.entries(shape).map(([key, schema]) => {
    const { $schema: _, ...json } = schema.toJSONSchema({ unrepresentable: 'any' });
    const optional = schema.safeParse(undefined).success ? '?' : '';
    return `  ${key}${optional}: ${JSON.stringify(json)}`;
  });

console.log(`CONFIG FILE ${configPrefix}.config.*`);
console.log(`SKILL NAME ${configPrefix.toLowerCase().replaceAll(/[^a-z\d]+/g, '-')}-config`);
console.log(`BIN ${JSON.stringify(bin)}`);
console.log(['\nEXPORTS', ...exported.values()].join('\n'));

if (!template) {
  throw new Error(`No createConfig is exported from: ${entryPaths.join(', ')}`);
}

const isBlockFlag = (key) => template.presets && /^(?:add|exclude)-/.test(key);
const options = Object.entries(template.options).filter(([key]) => !isBlockFlag(key));
console.log(['\nOPTIONS', ...describeSchemas(Object.fromEntries(options))].join('\n'));

if (template.presets) {
  console.log(`\nBASE ${describeExport(template.base)}`);

  for (const preset of template.presets) {
    console.log(`\nPRESET ${preset.about.name}: ${preset.about.description ?? ''}`);
  }

  // Exported Blocks can be added even if the template doesn't list them, which also means no flags.
  const exportedBlocks = [...exported.keys()].filter(
    (value) => typeof value === 'function' && 'produce' in value,
  );

  for (const block of new Set([...template.blocks, ...exportedBlocks])) {
    const blockName = block.about?.name;
    const presets = template.presets.filter((preset) => preset.blocks.includes(block));
    const flag = Object.keys(template.options).find(
      (key) =>
        key.startsWith('exclude-') &&
        template.options[key].unwrap().description === `whether to exclude the ${blockName} block`,
    );

    console.log(`\nBLOCK ${blockName}: ${block.about?.description ?? ''}`);
    console.log(`  ${describeExport(block)}`);
    console.log(`  presets: ${presets.map((preset) => preset.about.name).join(', ') || 'none'}`);
    console.log(`  flag: ${flag ? `--${flag}` : 'none'}`);
    console.log(`  has intake: ${Boolean(block.intake)}`);
    console.log(['  props:', ...describeSchemas(block.props)].join('\n  '));
  }
} else {
  console.log('\nNot a Stratum template: it has no Base, Presets, or Blocks.');
}
