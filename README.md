# Surrounded

[Play on GitHub Pages](https://mindlesstruffle.github.io/the-slippery-slope/).

Take the floor inside a ring of ink-drawn spectators as a faceless, suited debater. Meet your contact on the street and click through three whispered lines before the crowd assembles. Face seven challenges from the audience. The camera starts wide, follows a heckler rising out of the crowd, then snaps into their line. Tap the dialogue to finish its letter-by-letter reveal. Delivering a counter cuts to the suited debater and their reply. Name the fallacy in their argument to deliver your rebuttal. Each daily debate uses seven distinct primary fallacies. Endless mode rotates through eight audience-led cases. A spotlight follows the speaker in the tiered audience. A landed counter sends a reaction through the rows before the camera settles on your reply. Reduced motion goes directly to the speaking figure. Names, aliases, alternative answers and unambiguous typos earn credit.

After seven exchanges, the final tally counts your points and reveals the highest-tier answers you actually landed. Correct counters score once per exchange. Common answers earn 10 points, Uncommon 20, and Rare 35. Each exchange explicitly lists its accepted interpretations. Rarity is game scoring, not a measurement of how frequently a fallacy occurs. Existing saves start with 10 points per previously correct answer.

Daily rotation follows the local calendar date. Both modes save progress in this browser. Debate saves use a separate key from the earlier standalone statement game.

Run `node preview.mjs` or double-click `preview.cmd`, then open http://127.0.0.1:8948/. GitHub Pages serves `docs/` from `main`.

Adapted from [Krillion Studio](https://github.com/mindlesstruffle/krillion-studio). VT323 is distributed under the included Open Font License.
## Voice and sound

The game streams a recorded Kokoro voice line when its speaker takes the floor. Open mic synthesizes generated lines in the same five Kokoro voices. Its first generated line downloads a speech model to the browser. Voices and effects have independent switches in the game menu. A bottom-center mute button follows the active speaker. Both preferences persist in this browser.

## Open mic (experimental Endless)

Write a counter in ordinary language. OpenRouter grades the explanation against the current argument and writes the crowd's next line using the conversation so far. Each counter earns up to 20 points across four model-selected criteria, plus the highest accepted fallacy rarity. The review shows the four scores, one strength, one improvement, and chips for each identified flaw. An interrupted request leaves the answer available to retry.

Open mic sends the counter and recent debate turns to the proxy. The server constructs the grading prompt from the case and uses a server-selected list of free OpenRouter models. Only the verdict, coaching, and next line return to the game.

For localhost, set `OPENROUTER_API_KEY` in the environment or in the ignored `.dev.vars` file alongside `preview.mjs`, then run `node preview.mjs` using Node 22 or later. GitHub Pages serves only `docs/`.

For production, authenticate Wrangler and run `npx wrangler deploy --secrets-file .dev.vars`. Set `productionEndpoint` in `docs/proxy-config.js` to the deployed HTTPS Worker URL followed by `/api/debate` before publishing the frontend. The Worker restricts browser origins to the game's GitHub Pages origin and applies per-client and shared rate limits. Provider availability and quotas still apply.

The production frontend uses https://surrounded-open-mic.pages.dev/api/debate. The Cloudflare Pages function in proxy-edge forwards requests through its DEBATE service binding to the Worker. To update this gateway, run npx --package=wrangler@4.80.0 wrangler pages deploy public --branch main from proxy-edge.
