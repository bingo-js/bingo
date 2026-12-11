---
bingo: minor
---

Input "Args" are now referred to as "Props". All input-related types with "Args" in the name have been changed to use "Props", including:

- `InputWithProps`
- `InputWithoutProps`
- `InputContextWithProps`
- `InputContextWithoutProps`
- `InputProducerWithProps`
- `ProvidedInputProps`
- `InputDefinitionWithProps`
- `InputDefinitionWithoutProps`

Additionally, `createInput` now accepts a `props` property in place of `args` for defining the input's schema, and the context object passed to `produce` includes the passed in values as `props` instead of `args`.

```diff
const inputDoubler = createInput({
- args: {
+ props: {
    value: z.number(),
  },
- produce({ args }) {
-   return args.value * 2;
+ produce({ props }) {
+   return props.value * 2;
  },
});
```
