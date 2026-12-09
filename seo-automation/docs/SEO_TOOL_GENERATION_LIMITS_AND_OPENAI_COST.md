# ZeOrbit SEO Tool — Daily Generation Limits, Reset Timing & Paid OpenAI Cost

**Document owner:** ZeOrbit SEO / Engineering  
**Last updated:** 8 December 2026 (IST)  
**Audience:** ZeOrbit team (shareable — anyone with the link)  
**Status:** Live production facts from the SEO tool VPS + provider rate-limit headers  

---

## 1. Executive summary

| Topic | Current reality |
| --- | --- |
| Can we generate unlimited blogs? | **No** — limited by the AI writer quota |
| Practical blogs / day (quality) | **~100–150 / day** |
| Best case (few retries) | **~200 / day** |
| Hard API request ceiling (primary model) | **1,000 requests / day** |
| Why content sometimes looks bad / inaccurate | Writer APIs hit **rate limits / quota** → tool used to fall back to a **fixed template** |
| OpenAI paid path | Needs **billing credits** to take traffic when free writers throttle |
| Fix for scale + accuracy | Add OpenAI credits **or** upgrade Groq |

---

## 2. Per-day generation limit (what we have today)

The SEO tool does **not** have a separate ZeOrbit “posts per day” switch.  
The limit comes from the **AI providers** the backend calls.

### Active writer stack (as of 8 Dec 2026)

| Provider | Role in tool | Status |
| --- | --- | --- |
| **Groq** (`qwen/qwen3.8-27b`) | Primary free writer | **Working** — this is the daily ceiling |
| **Gemini** | Backup | **Quota exceeded** |
| **OpenAI** (`gpt-4o-mini`) | Paid quality writer | Needs **credits** on the billing account |

### Groq free-tier caps (primary model)

| Limit type | Cap |
| --- | --- |
| Requests per day (RPD) | **1,000** |
| Tokens per day (TPD) | **200,000** |
| Tokens per minute (TPM) | **8,000** |
| Output tokens per minute (OTPM) | **~1,000** (this causes mid-burst 429 waits) |

### Practical blogs per day

One blog uses roughly **~850–2,000 tokens** and often **1–3 API calls** (write + expand + retry).

| Scenario | Est. blogs / day |
| --- | --- |
| Practical working day (recommended planning number) | **100–150** |
| Smooth run, few retries | **~200** |
| Heavy testing / many 429 retries | **~80–100** |
| Absolute request ceiling if every call is perfect | **~250–500** (tokens usually hit first) |

**Pace:** about **1 solid post per minute**. Faster bursts trigger short waits (~15–30 seconds).

Bulk generation is intentionally **1 city at a time** so we do not burn the free minute budget and ship identical template posts.

---

## 3. When does the limit reset?

There are **two** resets:

### A) Per-minute bucket (TPM / OTPM)
- Resets on a **rolling minute**
- If you see “writer is busy” / 429 during a burst → wait **~15–30 seconds** and continue
- This is **not** a daily lock

### B) Daily request counter (RPD)
- Cap: **1,000 requests / day** on the primary Groq model
- Resets on Groq’s **rolling daily window** (not always calendar midnight)
- Exact next reset time is shown by Groq’s live header `x-ratelimit-reset-requests`

**How to read it on any day:**  
Ask engineering to check the live header, or wait until the daily remaining count jumps back near **1000/1000**.

**Example from production (8 Dec 2026 evening IST):**  
Daily remaining was ~**999/1000** after a recent window refresh — meaning the daily counter had just (or was about to) reset. Always re-check the live header for the exact next time.

Tokens-per-day (**200,000**) follows the same daily window family and is usually what caps quality output first.

---

## 4. Paid OpenAI cost — how much?

The tool is already wired for OpenAI **`gpt-4o-mini`**.

### Official OpenAI standard pricing (public list)

| Metric | Price |
| --- | --- |
| Input | **$0.15 / 1M tokens** |
| Output | **$0.60 / 1M tokens** |
| Cached input | **$0.075 / 1M tokens** |

Source: [OpenAI API pricing](https://developers.openai.com/api/docs/pricing)

### Estimated cost per SEO blog (text only)

Typical ZeOrbit blog call ≈ **1,000–1,500 input** + **600–900 output** tokens.

| Volume | Approx. OpenAI text cost |
| --- | --- |
| **1 blog** | **~$0.0005 – $0.001** (well under **1¢**) |
| **100 blogs / day** | **~$0.05 – $0.10 / day** → **~$2 – $3 / month** |
| **150 blogs / day** | **~$0.08 – $0.15 / day** → **~$2.5 – $4.5 / month** |
| **500 blogs / day** | **~$0.25 – $0.50 / day** → **~$8 – $15 / month** |
| **1,000 blogs / day** | **~$0.50 – $1.00 / day** → **~$15 – $30 / month** |

### Suggested starter budget

| Goal | Suggested OpenAI credit load |
| --- | --- |
| Stable quality for normal ZeOrbit SEO volume | **$20 – $50** to start |
| Heavy bulk (many cities / day) | **$50 – $100 / month** |

**Important:** Images (if switched to paid image APIs) cost extra. Current posts often use stock/Pexels-style paths; that is separate from the OpenAI **text** cost above.

**Current blocker:** OpenAI billing needs credits before the paid path can take overflow traffic. Adding credits turns that path on without a code rewrite.

Billing: https://platform.openai.com/settings/organization/billing/overview

---

## 5. Why limits exist (detail)

1. **Free Groq is shared per organization**  
   All SEO tool users (admin, Srinithi, etc.) share one Groq org bucket.

2. **Each blog is several LLM calls**  
   Draft JSON → optional repair → optional expand → quality polish. Retries on 429 multiply usage.

3. **Output-token / minute is tiny on free tier**  
   Asking for large completions (historically 2200 tokens) exceeded the free OTPM (~1000) and forced failures.

4. **Paid / backup writers are not currently carrying load**  
   Gemini is over quota and OpenAI needs credits, so Groq is carrying almost all generation right now.

5. **Quality gates refuse silent junk (after Dec 8 fix)**  
   If the writer is down, the tool should fail with “writer is busy” instead of publishing the old identical template. That protects publish quality but makes the quota visible.

---

## 6. Why data / content is sometimes not accurate

This is the root cause behind the “same template / inaccurate / not ChatGPT-quality” feedback.

### What happens when writers fail

```
Generate blog
   → Groq (primary)
   → Gemini backup
   → OpenAI (when credits are available)
   → If all fail → emergency canned template (old behaviour)
```

### Why the content looks wrong

| Symptom the team sees | Real backend reason |
| --- | --- |
| Same body across many cities | Canned template with only the city name swapped |
| Generic “Discover expert …” meta | Template meta string, not model writing |
| Weak local SEO / thin detail | Model never ran; template is short and generic |
| Only a few of 20 bulk cities “good” | First cities got real model output; later cities hit 429 → template/fail |
| Keyword / city sometimes missing | Template or truncated model JSON before local-SEO guards |
| Images feel unrelated | Separate image path / stock fallback — not the text model |
| Quality varies hour to hour | Free quota / minute bucket — not “random AI mood” |

### What we already fixed (Dec 2026)

- Cap Groq output tokens so requests are not rejected as “too large”
- Wait + retry on 429 instead of instantly using the template
- Generate bulk cities one-at-a-time
- Do **not** quietly publish canned template as if it were AI copy
- Force city + keyword into body/meta when the model under-delivers
- Strip banned filler headings; rotate trust H2s

### What still requires business action

- **Add OpenAI credits** (fastest path to ChatGPT-comparable consistency)
- Or upgrade **Groq** beyond free tier for higher RPD/TPM

Until one of those is done, accuracy and uniqueness will still dip whenever Groq’s free minute/day buckets are empty.

---

## 7. Recommendations

1. **Plan publishing volume at 100–150 blogs/day** on free Groq.  
2. **Add $20–$50 OpenAI credits** so the tool can use `gpt-4o-mini` when Groq throttles — estimated **a few dollars per month** at current volume.  
3. Expect **short waits** during heavy bulk; that is the free OTPM ceiling, not a ZeOrbit bug.  
4. Treat “writer is busy” as **retry in 20–30 seconds**, not as “generate anyway with bad template.”  
5. Re-check reset time from live Groq headers on the day you need an exact clock time.

---

## 8. Quick glossary

| Term | Meaning |
| --- | --- |
| RPD | Requests per day |
| TPD | Tokens per day |
| TPM | Tokens per minute |
| OTPM | Output tokens per minute |
| 429 | Provider rate-limit / quota response |
| Canned / template draft | Emergency fixed copy used when no LLM responds |

---

*Prepared for ZeOrbit global sharing. Costs are public OpenAI list prices and may change; always confirm on OpenAI’s pricing page before budgeting.*
