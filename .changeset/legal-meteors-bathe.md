---
bingo-testers: minor
---

Input "Args" are now referred to as "Props". `testInput` now expects a `props` value for the input context in place of `args`,

```diff
it('forwards props to the input', () => {
- const actual = testInput(inputDoubler, { args: { value: 2 } });
+ const actual = testInput(inputDoubler, { props: { value: 2 } });

  expect(actual).toEqual(4);
});
```
