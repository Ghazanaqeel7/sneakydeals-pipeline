# Sneaky Deals playbook

The rules Claude follows when picking stories and writing titles, hooks and scripts. Claude rewrites this file every
Monday from the research bot's data (`docs/research/`) and our own videos' numbers. The owner can edit it too.

Confidence labels: **[proven]** = our own videos show it · **[signal]** = the niche shows it (research bot) ·
**[start]** = starting assumption, not tested yet.

_Last updated: 28 Dec 2026 (early signal from 20 videos; no new uploads since 6 Dec; long-form paused by the owner)._

## Topics
- [signal] "Ordinary person beats a big company with a loophole" stories break out hardest (Pudding Guy ~100x, Worst Trade Ever ~1,900x on small channels).
- [signal] Famous US brands in the title (Coca-Cola, Pepsi, McDonald's, Disney) show up again and again in the hit Shorts.
- [signal] For long videos: "rise and fall" / "whatever happened to" nostalgia brands (Sears, Toys "R" Us, Blockbuster) win for small channels.
- [start] Brand rivalries (Pepsi vs Coca-Cola) pull extra comments.

## Owner instructions
_Pasted by the owner via the dashboard Inbox. Claude follows these from now on and never removes or rewrites them in the weekly rewrite; only the owner can edit/delete a line here._
- [owner 19 Nov 2026] Long-video pacing: change what is on screen every 3 to 5 seconds (clippings, kinetic typography, motion graphics, new visuals) to keep watch time up.
- [owner 19 Nov 2026] Voiceover pace for long videos: about 130 to 145 words per minute, crisp and energetic, not rushed; background music pulled well below the voice (about -22 to -26 dB under voice, voice near -14 to -16 LUFS).
- [owner 22 Nov 2026] Rejected job 013 (Kodak) as boring/"bikar" — too many number/chart-style scenes, not enough character/scene storytelling. Long videos must lead with cast/character scenes like the Shorts (same cartoon cast, acting out the story); charts/stats/maps/timelines are now a rare 1-2 scene accent only, never the main visual language. See `docs/longform_guide.md` "Format"/"Attention rules" (revised 22 Nov 2026).
- [owner 23 Nov 2026] Long-form paused until further notice — January target takes priority, focus all effort on Shorts. `config.longform_enabled` set to `false` (calendar items marked `format: "long"` are made as Shorts instead per the existing rule in `PIPELINE.md` step 5, with the long idea kept in `long_later`). Shorts cadence raised to **2 uploads/day** at two US-spread times: `config.publish_times_pkt` = `["05:00", "17:00"]` (05:00 PKT ≈ 7 PM US Eastern the evening before — evening/prime-time US viewers; 17:00 PKT ≈ 7 AM US Eastern same day — US morning/commute viewers). `pipeline_buffer` raised from 2 to 4 to keep enough Shorts ready ahead at double the daily consumption rate. Do not re-enable long-form or revert the publish schedule without the owner saying so.

- [signal 23 Nov] Hook "famous giant + rigged / secret / hidden trick" (McDonald's Monopoly 1.7K, Disney swamp 1.4K) beat obscure names and ordinary-person stories (Pudding 389, Piggly Wiggly 719). Early signal, n=2 each.
- [signal 23 Nov] Pace vs goal: ~1-2K views/day vs ~222K needed. Biggest lever next week: only the most famous US brands, one hidden-trick hook each, 2 uploads/day.
- [signal 30 Nov] Famous brand + weird/secret twist holds the top (Monopoly 1.7K, Pringles 1.5K, Red Bull 1.4K, Disney 1.4K); every Short since 2-a-day starts ~1.1-1.5K. Pace ~1.2-2.6K/day vs 222K needed (~90x gap). Change most likely to close it: one more famous brand per week with a closing follow-ask line, since subs are only 16.
- [signal 4 Dec] Early signal: both 2 Dec uploads are far below normal on YouTube after 1+ day (Starbucks 12, Microsoft 111 views vs our usual 1.1-1.5K). Cause unknown (n=2), so no rule yet.
- [signal 14 Dec] The 2, 5 and 6 Dec uploads got 14-179 views (except Amazon 1.2K) versus the usual 1.1-1.5K, and nothing was published after 6 Dec because 3 approved jobs are stuck. Check delivery (thumbnail, slot) before blaming topics; n=3.
- [signal 21 Dec] No upload for 15 days, so no new evidence; the channel's lever is clearing the stuck buffer (015/019/021/024), not changing topics.
- [signal 28 Dec] Still no upload (22 days, ~1 view/day vs ~222K/day needed). Biggest change for next week: clear the 4 stuck buffer jobs so a new script and an upload can happen every day again.

## Titles
- [start] Brand + shocking action, no year, ≤ 60 characters (e.g. "Pepsi's Ad Showed a Fighter Jet. He Sent $700,000.").
- [signal] Hit titles are short. "Why…" / "How…" openers and one CAPS word (SECRET, GENIUS) show up often. (Exact shares: dashboard → Research → Trends.)
- [start] Use words people actually search (dashboard → Research → Title check).
- [signal 13 Nov] "Secretly" + fake-names hook (Disney swamp) had ~1,360 views at day 1 vs Pepsi submarines 222 (~6x), like rate 3.2% vs 1.8%. Both jumped on the evening of 12 Nov, so part of it may be channel-wide.

## Hooks (first 1.5 s)
- [proven by owner feedback, video 001] Brand name + the shock in the first words. Never open with a date.
- [start] Leave a question open ("Seventeen of them.").

## Length and pacing
- [signal] The business-story Shorts that broke out in our first scan were all under 60 s. Keep 45-60 s until our own numbers say otherwise.

## Instagram (Reels on @sneakydealstv)
- [start] First caption line = hook with the brand name, under 125 characters; captions are searchable, so use the words people search.
- [start] 3-5 precise hashtags (Instagram allows max 5): brand/topic + niche (#businesshistory) + #sneakydeals.
- [start] End with a question + "follow for a new sneaky deal every day".

- [signal 3 Dec] Red Bull (1.6K views) and Domino's (1.5K) reached ~10x our usual ~150 Instagram views; both are a famous brand's promise that ended up costing it (n=2).

## Facebook (Sneaky Deals Page)
- [start] Short brand + shock title; description ends with a question to pull comments; 0-3 hashtags.

## What to avoid
- Memes, politics, war, non-US-market stories (they show up in searches but are not our audience).
- Copying a competitor's script, title or angle — topics yes, their words no.
