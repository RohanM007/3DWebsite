# Moonlight Sonata soundtrack assets

Ludwig van Beethoven's *Piano Sonata No. 14 in C-sharp minor, Op. 27 No. 2*, first movement, is performed by Bernd Krueger. The full source OGG is included. [Recording source on Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Beethoven_Moonlight_1st_movement.ogg) · [CC BY-SA 2.0 Germany](https://creativecommons.org/licenses/by-sa/2.0/de/deed.en).

The interactive soundtrack uses edited sections of this recording under the same licence. The nine MP3 edits listed below are absent from this checkout. When an edit is unavailable, the site uses the full OGG as continuous background music.

## Required files

Export stereo MP3 files at a consistent sample rate, loudness, room sound, and piano position. Keep true peak at or below -1 dBTP and aim for a moderate integrated loudness (approximately -18 to -16 LUFS). Do not add a second melody at a clip boundary.

| File | Musical role | Playback contract |
| --- | --- | --- |
| `memory-1-opening.mp3` | Delicate opening phrase | Seamless whole-file loop |
| `memory-2-continuation.mp3` | Natural continuation | Seamless whole-file loop |
| `memory-3-espressivo.mp3` | More expressive passage | Seamless whole-file loop |
| `memory-4-anticipation.mp3` | Building anticipation | Seamless whole-file loop |
| `music-box-fuller.mp3` | Fuller transition passage | Seamless whole-file loop |
| `proposal-crescendo.mp3` | Arrangement that rises toward the question | One shot with a peak at about 3.05 seconds and a tail of at least 0.55 seconds for the handoff |
| `proposal-gentle-loop.mp3` | Soft sustained waiting passage | Seamless whole-file loop; stable dynamics, no crescendo on repeat |
| `ending-yes-resolution.mp3` | Warm, hopeful resolution | One shot with its complete natural decay included |
| `ending-talk-reflection.mp3` | Quiet, thoughtful variation | One shot with its complete natural decay included |

Check each loop's decoded seam for clicks, encoder padding and rhythmic gaps. Memory and music-box transitions use 1.65 seconds of overlap. Proposal transitions and endings use up to 0.55 seconds. Audition each join for clashing harmony or overlapping melodies. The proposal crescendo, gentle loop, and both endings are edits of the source recording for this story.

The filenames and deployment-safe base path are configured in `src/pianoAudio.js`. Vite copies this folder to `dist/audio/moonlight/`, including on GitHub Pages when `base` is configured.

