# The Fourth Note · Inside the film

[Play the short](https://astra-in-code.jesus-is-god.chatgpt.site/) · [Complete edition](https://github.com/habbylabby737/astra-in-code/releases/download/v3.1.0/Astra-6.3-Complete.zip) · [Soundtrack and stems](https://github.com/habbylabby737/astra-in-code/releases/download/v3.1.0/Astra-Soundtrack.zip)

**Listen for the fourth note twice.** The first time, at about 17 seconds, the keeper starts talking over it. Watch the blue light in the fourth lamp. When the tower goes quiet, the answer finally gets through.

![Twelve frames from the lighthouse, the reply at sea and the particle portrait](Astra-storyboard.jpg)

## The invitation

After the film, try playing 1, 2 and 3, leaving a little space between them. Wait for the answering phrase. Return just its last note. For a different exchange, interrupt the answer.

[Listen to one performance](Astra-Night-Watch.mp3). The recording follows a visitor from the instrument, through the ring, to a sky that spells *Stay* and a flight across the bay. The sound comes from the browser’s stereo output.

![The instrument, the tower gallery, the walk through the ring, a flight and the tree](Astra-world.jpg)

[Save the postcard](Astra-postcard.png) · [See the Studio still](Studio-example.png) · [Download the Studio movie](Studio-example.mp4)

The last two examples use the [opening lighthouse image](../site/preview.jpg) as the input photograph. The Studio movie passes through a butterfly before the original image returns. A sky link can contain a word and a tune. It carries no portrait.

## How the film became an instrument

The glass lamps keep the same order and pitches on both sides of the cut. Each performance carries timing information, so a pause in the opening phrase can come back in the reply. The three voices in the second ending enter at different times. On the walk, each foot samples the actual heights and gaps between paving stones. Turning at the lighthouse moves the viewer around the gallery so the lantern stays beside the camera.

Some changes came from testing the story in pieces. Silent screenings exposed a moment where the reply was easy to miss. Audio-only passes helped tune the silence around it. Comparing alternate glances after “Hi” led to a smaller downward eye movement and softer lids. A player who clicked the same spot twice found that the walking button moved when the tower option appeared. The travel controls now stay in place as the phrase finishes.

## Inside the complete ZIP

The root contains the source, runtime, tests and build instructions. The extra folders below are in the release download.

| Folder | Contents |
| --- | --- |
| `films/` | Both 1080p editions with open captions |
| `soundtrack/` | Full mix, score, three aligned stems and the Studio theme, all in 24-bit stereo WAV |
| `stills/` | Forty full-resolution frames. The file number is the frame at 30 fps, starting at zero. |
| `extras/` | Storyboard, world views, postcard, interactive sound recording and Studio examples |
| `site/` | The playable world, [WebVTT captions](../site/dialogue.vtt), browser movie and portrait data |

The [source guide](../README.md) covers dependencies, credits and building the film. To check an unpacked complete edition on macOS, run `shasum -a 256 -c CHECKSUMS.sha256` from its root. On Linux use `sha256sum -c CHECKSUMS.sha256`. The separate `SHA256SUMS` file describes the original render paths.

## Recreate the extras

From the project root, with the dependencies in the [build instructions](../README.md) installed, run the following command to render the sound files. It also regenerates the captions and animation timing data.

```sh
.venv/bin/python src/score.py --stems
```

The listening copy and three stems land in `work/stems/`. The film mix is `work/mix.wav` and the Studio excerpt is `work/instrumental.wav`. The [audio guide](SOUND.md) describes how to line them up.

After rendering the film and running `npm test`, use `.venv/bin/python src/boards.py` to assemble the two viewing sheets and postcard in `outputs/`. The Studio examples come from `work/browser-check/portrait.png` and `work/browser-check/Starlight.mp4`.

To make another recording of the interactive performance, run `npm start`. In a second terminal at the project root run `node src/vista/listen.cjs`. Chrome plays the instrument locally and FFmpeg writes `outputs/Astra-Night-Watch.mp3`. No microphone is used. The timing of the live performance varies with the browser.
