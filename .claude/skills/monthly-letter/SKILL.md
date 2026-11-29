---
name: monthly-letter
description: Write and store the monthly letter, a short plain-language summary of one month's spending. Use when the user says "Write my monthly letter for November 2026" (any month and year, also given as 2026-11), or the Arabic "اكتب رسالتي الشهرية لشهر نوفمبر 2026", or asks for a monthly letter or month summary letter.
---

Write the letter from the Floosy MCP tools. The web app never writes letters. It only shows the stored one.

## Steps
1. Read the month from the request ("November 2026" or "2026-11" becomes `2026-11`). If missing or unclear, ask.
2. Call `get_flags`. If `letter` is off, tell the user and stop. Offer `set_flag` only if they ask, and confirm first.
3. Call `letter_inputs` with `month`. It returns numbers only: totals, `biggest_changes` against the month before, and regret totals. Use category names, never ids. If the month has no data, say so and stop.
4. Pick the language: the language of the user's request (English or Arabic). `lang` is `en` or `ar`.
5. Write the letter (rules below). Show the draft in the chat.
6. Ask: "Store this letter for <month>?" Wait for a clear yes. Call `store_letter` (`month`, `lang`, `body`) only after that. Edit the draft and ask again if the user wants changes. A stored letter for the same month and language is replaced.
7. After storing, say it will show on Overview, Monthly letter card.

## Letter rules
- Plain text only: no markdown, headings, bold or lists. Paragraphs split by a blank line. At most 4000 characters; aim for 80 to 150 words.
- Tone: warm, calm, second person ("you"). Never judge or scold. Short sentences, no jargon.
- Three short paragraphs: (1) what changed against last month, (2) what grew most and the likely reason, (3) exactly one concrete suggestion.
- Round numbers ("about 15,000 EGP"), never to the cent.
- Use category names and display names only. Never quote SMS text, card numbers or merchant ids.
- Arabic: plain modern standard Arabic, same three paragraphs, Western digits, amounts like "16,200 جنيه".
- Only state what `letter_inputs` shows. If the reason for a rise is not in the data, say "it may be" or leave it out.

## Example (made-up numbers)
```
Your spending in November was about 21,000 EGP, a little under October.

Groceries grew the most, up about 1,800 EGP. It may be the holiday shopping.

One idea: set a weekly grocery limit near 1,200 EGP and check it on Fridays.
```
