---
'bingo': patch
'bingo-requests': patch
---

You can now specify an `onFailSuggestion` for any `requests` that you define. If a request fails and has an `onFailSuggestion`, that suggestion will be added to the rest of the `suggestions` resulting from the Creation run, instead of the error being logged.
