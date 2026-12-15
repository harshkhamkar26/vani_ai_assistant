# Multilingual Test Set Results (`/tests/multilingual`)

- **Runner Provider:** `mock` (`vani-mock-v1`) — deterministic local verification (no live LLM API key configured in `.env`).
- **Score:** **10 / 10** structural & invariant checks passed.

| ID | Category | Input (truncated) | Output (truncated) | Detected | Result | Notes |
| :--- | :--- | :--- | :--- | :--- | :---: | :--- |
| `ml-01-hinglish-professor` | Hinglish / code-mixed input | Sir kal assignment submit nahi kar paunga because thoda… | Dear Professor, I won't be able to submit the assignment tomorrow… | `hi-Latn+en` | **PASS** | Passed under mock adapter; re-verify semantic nuance with live LLM key. |
| `ml-02-hinglish-preserve-friend` | Code-mixing preserved (Friend) | kal assignment submit nahi kar paunga because thoda pen… | Yaar, kal assignment submit nahi kar paunga kyunki thoda kaam pen… | `hi-Latn+en` | **PASS** | Passed under mock adapter; re-verify semantic nuance with live LLM key. |
| `ml-03-marathi-translit` | Transliterated input (Marathi-English) | Udya office la yeu shakanar nahi because gharche urgent… | Hello, I won't be able to make it tomorrow due to an urgent famil… | `mr-Latn+en` | **PASS** | Passed under mock adapter; re-verify semantic nuance with live LLM key. |
| `ml-04-pure-hindi-devanagari` | Pure native-language input (Hindi) | क्या आप कृपया मेरा रेज़्यूमे देख सकते हैं? | Hello, क्या आप कृपया मेरा रेज़्यूमे देख सकते हैं? | `hi-Deva` | **PASS** | Passed under mock adapter; re-verify semantic nuance with live LLM key. |
| `ml-05-mixed-scripts` | Mixed scripts (Devanagari + English) | Sir कल का lecture miss हो गया because of train delay, n… | Dear Professor, Sir कल का lecture miss हो गया because of train de… | `hi-Deva+en` | **PASS** | Passed under mock adapter; re-verify semantic nuance with live LLM key. |
| `ml-06-short-fragment-intent` | Very short fragment (Intent Mode) | tell professor need two more days project | Hi Professor, I'm making steady progress on the project, though I… | `en` | **PASS** | Passed under mock adapter; re-verify semantic nuance with live LLM key. |
| `ml-07-long-text` | Very long text | Hi team, I wanted to share a detailed update on the Q4 … | Hi team. | `en` | **PASS** | Passed under mock adapter; re-verify semantic nuance with live LLM key. |
| `ml-08-emoji-slang-genz` | Emoji and Gen Z slang | bhai client keeps asking free changes 😩 idk how to say … | To clarify clearly: bhai client keeps asking free changes 😩 idk h… | `hi-Latn+en` | **PASS** | Passed under mock adapter; re-verify semantic nuance with live LLM key. |
| `ml-09-sensitive-emotional` | Sensitive / emotional message (polarity preservation) | My grandmother was admitted to the hospital last night … | Hello, My grandmother was admitted to the hospital last night and… | `en` | **PASS** | Passed under mock adapter; re-verify semantic nuance with live LLM key. |
| `ml-10-english-to-hindi` | Any-to-any (English -> Hindi Devanagari) | Sir, I have some pending work so I cannot submit the as… | आदरणीय सर, वायरल बुखार और कुछ बाकी काम के कारण मैं कल असाइनमेंट ज… | `en` | **PASS** | Passed under mock adapter; re-verify semantic nuance with live LLM key. |
