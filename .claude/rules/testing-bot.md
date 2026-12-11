---
paths:
  - "src/debug.ts"
  - "tests/**/*.spec.ts"
  - "playwright.config.ts"
---

# The `window.__nx` player bot and what makes e2e tests flaky

Part of CLAUDE.md, split out so it loads only when you work in this area. The owner set these rules: do not change them without asking.

- `src/debug.ts` — dev-only `window.__nx` with a player bot (walkTo, talkTo, auto); the e2e tests use it. Each game
  gets its own bot a moment after it starts, and the old one stays on `window` until then: a test that quits and
  picks Continue must wait for the new one (`idle` in soullocke.spec), or `waitIdle()` just runs out its 20 seconds.
  Two more things about the bot, each of which made a test fail now and then (2026-12-03):
  - `auto(true)` presses A on whatever is up, a menu included. Use it only where the first row of every menu that
    can come up is what you want. A menu that comes back by itself (the Friend Desk's room after a trade, with the
    cursor on "Trade Nixies") is answered before `auto(false)` can arrive: read on to it with `waitMenu(label)` or
    `menu(label)` instead, which press A through text and nothing else.
  - Wait for a walk before the next one (`await b.walkTo(..)`, not `void`), also when a scene interrupts it: it
    goes on afterwards. `waitIdle()` is true between two of its steps. Only the newest walk moves the player now
    (an older one gives up with false), and `talkTo` resolves when the talk is over, so start it with `void` and
    watch `top()` for what it opens.
