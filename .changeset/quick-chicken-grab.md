---
'bingo': patch
'bingo-stratum': patch
---

You can now specify an `onFailSuggestion` for any `scripts` that you defined. If a script fails and has an `onFailSuggestion`, that suggestion will be added to the rest of the `suggestions` resulting from the Creation run. This is useful for providing fallback guidance to users if their environment doesn't support a particular script.
