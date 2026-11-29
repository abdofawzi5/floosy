# iPhone Shortcut: "Hey Siri, cash 50 taxi"

Saves one cash expense through the RPC `add_cash_shortcut` (migration `017_cash_shortcut.sql`).

**Status:** migration 017 is **applied** (live since 2026-11-29). The owner steps below remain: token, hash, flag, Shortcut.
**Risk:** there is no rate limit. A leaked token can add many rows (each at most EGP 20,000) until you rotate it.

## Contract
- `POST https://<project>.supabase.co/rest/v1/rpc/add_cash_shortcut`, callable by anon with the publishable key.
- Body: `{"p": {"token": "<TOKEN>", "amount": "50", "description": "taxi"}}`. No other keys are allowed.
- `amount`: more than 0, at most 20000, at most 2 decimals. `description`: 1 to 80 characters.
- Reply: `{"id": "manual:...", "amount": 50.00}`.
- The `cash_shortcut` flag in Settings must be on, or the call is refused.
- Category comes from your existing rules on the description. No match: uncategorised (it shows in the weekly check-in).

## Owner steps (once, and again to rotate)
1. On the Mac: `openssl rand -hex 32`. This is the token. Never put it in the repo.
2. `printf %s '<TOKEN>' | shasum -a 256`. Copy the first field (64 hex characters).
3. In the Supabase SQL editor run:
   `insert into private.config (key, value) values ('shortcut_token_sha256','<hash>') on conflict (key) do update set value = excluded.value;`
4. In Settings, turn on the **Cash shortcut** flag.
5. Build the Shortcut below. The token lives only inside the Shortcut.

## Build the Shortcut (name it "cash")
1. **Dictate Text** (stop after a pause) -> `Dictated Text`.
2. **Split Text** `Dictated Text` by Spaces.
3. **Get Item from List**: First Item -> `Amount`. (Say the number first: "50 taxi".)
4. **Get Item from List**: Items in the list from 2nd to last, then **Combine Text** with a Space -> `Words`.
5. **Get Contents of URL**:
   - URL: `https://<project>.supabase.co/rest/v1/rpc/add_cash_shortcut`
   - Method: POST
   - Headers: `apikey` = `<PUBLISHABLE_KEY>`, `Content-Type` = `application/json`
   - Request Body: JSON, one field `p` (Dictionary) with `token` = `<TOKEN>`, `amount` = `Amount`, `description` = `Words`.
6. **Get Dictionary Value** `amount` from the result, then **Show Result** / **Speak Text**: "Saved 50 cash".
   On an error the reply has a `message` field (e.g. "cash shortcut is off"); show it instead.

Project URL and publishable key are in `web/config.js` (not copied here).

## Turn it off
- Quick: turn off the **Cash shortcut** flag in Settings. Calls are refused at once.
- Hard: `delete from private.config where key = 'shortcut_token_sha256';`

## Rotate (phone lost, or token exposed)
Repeat the owner steps with a new token. The old token stops working as soon as step 3 runs. Edit the Shortcut with the new token.

## Do not
- Share the Shortcut by iCloud link or export it: the token is inside it.
- Reuse the sync token. The function refuses it.
- Commit the token, hash input, or a Shortcut file.
