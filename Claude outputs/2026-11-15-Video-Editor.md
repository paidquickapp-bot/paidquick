# 2026-11-15 Video Editor (Reels fork, run Sat Nov 14 ~11:50 PM - Sun 12:50 AM ET)
Status: PARTIAL - 8 of 20 Reels built (Mon 11/16 + Tue 11/17). Wed-Fri (12) not built: HeyGen spend cap for this run (~200 credits) reached.
Go: William, live Nov 14 ~11:45 PM ET ("make all the reel"), method B per briefs/2026-11-13 Creative brief.md.

## Files (founder-videos/week-nov16-reels/: <id>.mp4, -cover.png, -caption.txt)
| Content ID | Length | Size | Screens | My QA |
|---|---|---|---|---|
| 20261116-en-reel-painter-estimate-deposit | 34.3 s | 6.7 MB | real (tutorial captures) | PASS |
| 20261116-es-reel-painter-estimate-deposit | 37.7 s | 7.6 MB | real + "Este panel solo está en inglés" | PASS (long) |
| 20261116-en-reel-cleaner-estimate-deposit | 29.9 s | 9.6 MB | generic + example-amount card | needs William OK |
| 20261116-es-reel-cleaner-estimate-deposit | 35.5 s | 8.2 MB | generic + example-amount card | needs William OK |
| 20261117-en-reel-cleaner-deposit-balance | 35.1 s | 7.3 MB | generic + example-amount cards | needs William OK |
| 20261117-es-reel-cleaner-deposit-balance | 38.1 s | 8.4 MB | generic + example-amount cards | needs William OK |
| 20261117-en-reel-painter-deposit-balance | 35.2 s | 7.4 MB | real | PASS |
| 20261117-es-reel-painter-deposit-balance | 40.5 s | 7.6 MB | real | PASS (long) |

## Evidence
- Contact sheets: qa-evidence/2026-11-15/cs-<id>.jpg (10 frames each).
- faster-whisper (small) word check vs script: 0.91-0.98 match. Differences are number formatting ("1,850" vs "1 850", "7" vs "seven") and ASR slips ("Book to" for "Booked a" in R3, "prueba" for "aprueba" in R2, "regista/registre" for "registra"); captions use the script text aligned to the voice timing.
- Loudness: -13.4 to -13.8 LUFS integrated (target -14). All MP4 < 10 MB, 1080x1920, 25 fps.
- Spanish in William's cloned voice ("William in a suite"): works; whisper transcribes the Spanish cleanly (I can't judge accent by ear; William should listen to one).

## How built
HeyGen (Chrome, William's account): look "Professional in white shirt" (PaidQuick logo), voice "William in a suite", portrait, full script per Reel (8 videos). Cloud: hook band + finished-result card on frame 1, Step/PRO screens with presenter picture-in-picture during steps, burned captions, name label "William · Founder, PaidQuick", end card (logo, "Make your free invoice"/"Haz tu factura gratis", PaidQuickApp.com or paidquickapp.com/es). Screens: frames from founder-videos/20261117-en-tut-painter-deposit-balance.mp4 (Maria Lopez example, $1,850/$600/$1,250) and video-tools/v2/assets. No records created in PaidQuick.

## Credits
HeyGen: 181 credits used (22+24+19+22+22+24+22+26). Balance before 1,641 -> ~1,460 after (computed; usage page did not reload at the end).

## Deviations / limitations
- Cleaner Reels: no real cleaner $340/$100/$240 screens exist; making them would create records, so they use generic app screens (trade picker, approved estimate, Record payment) plus clearly labeled "Example job" amount cards. Marked needs-William-OK.
- Lengths 30-40 s vs brief 28-34 s (Spanish runs longer; end card adds 1.6 s).
- Wide screen captures (invoice link, confirm deposit) are small on a phone.
- No AI line on screen or in captions (William Nov 11/12); platform AI labels stay ON (noted in caption files).
- backup-reels/ untouched (no recorded approval).
- Raw HeyGen downloads remain in runway-inbox/ (8 files, Nov 15).
- The Mac went offline at the end of the run: trackers/content-calendar.csv rows and trackers/blockers.csv were NOT updated, and this report may not be in reports/ (it was prepared in the session).

## Next actions
1. William: listen to one Spanish Reel; OK or reject the 4 cleaner Reels; approve ~270 more HeyGen credits for Wed-Fri (12 Reels).
2. Chief of Staff: re-QA the 8 files before the Sunday 1:19 PM approval.
3. Calendar: set painter rows qa-passed and cleaner rows "needs William OK", with file paths (pending, device offline).
