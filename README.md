# The Fourth Note · Astra 6.3

**How do you say goodbye in three notes?**

[Watch and take over the camera](https://astra-in-code.jesus-is-god.chatgpt.site/) · [Portrait Studio](https://astra-in-code.jesus-is-god.chatgpt.site/studio.html) · [Download both HD editions](https://github.com/habbylabby737/astra-in-code/releases/tag/v3.1.1) · [Source ZIP](https://github.com/habbylabby737/astra-in-code/archive/refs/heads/main.zip) · [MIT License](LICENSE)

**[Download the complete edition](https://github.com/habbylabby737/astra-in-code/releases/download/v3.1.1/Astra-6.3-Complete.zip)** · [Soundtrack and stems](https://github.com/habbylabby737/astra-in-code/releases/download/v3.1.1/Astra-Soundtrack.zip) · [Storyboard, walkthrough and production notes](extras/README.md)

[![An enormous, luminous whale crosses the lighthouse at first light. Play The Fourth Note.](studio.jpg)](https://astra-in-code.jesus-is-god.chatgpt.site/)

For 63 nights, a lighthouse has been calling out to sea. Tonight they’re switching off her light. She has one friend to tell.

An independent short for the [GPT‑6.3 Astra debut](https://openai.com/index/introducing-gpt-6-3-astra/) on December 11, 2026. Every frame was rendered in code. The music, weather, mechanical sounds and instrument were synthesized for the film. The voice was synthesized locally. No video generator or stock footage.

## When she says “Your turn”

1. Play the film with sound, or follow the captions. After 63 seconds the camera is yours. Tap the glass lamps or play **1 2 3** on a keyboard. Then wait. Try interrupting the reply once. Then listen all the way through. Play just the extra note back and wait for the light to go out.
2. Choose **Walk through the ring**, or walk with **WASD** or the arrows. Drag to look around. Tap a spot to walk there. Tap a whale to fly with it. Steer with the movement keys or the touch compass. Each whale carries a note of your melody. Tap a different whale or press **1–5** to follow it. Tap the sky or press **R** to follow again.
3. At the tree, choose **Write in the sky**. Your last phrase travels with you, up to eight notes. Choose **Add reply** if there’s room for the note the whale added. Keep the melody, edit it, or clear it to let a word play itself. Choose **Light the sky**. Save a clean view with the camera or copy a link to send someone their own sky.
4. Tap the lighthouse or press **T** to take the watch. Drag to move around the gallery. Send your melody out to sea. To replace it, tap the water or play **1–8** from the gallery. Choose **Send melody** to hear it come back.

[Open a sky and turn on sound](https://astra-in-code.jesus-is-god.chatgpt.site/#sky=Hello&notes=0123&beat=860.1020.1490). The word, pitches and short intervals between taps travel in the link after the `#`. Anyone with that link can read the word. You can visit Studio and return with your melody intact. The site has no account or upload endpoint.

**IJKL** turns the view, **F** flies or lands, **M** switches sound, **H** hides the controls and **Esc** stops travel or takes you back. **?** opens the instructions and a descriptive transcript. Reduced motion shortens travel and removes walking bob.

## A portrait to keep

[Portrait Studio](https://astra-in-code.jesus-is-god.chatgpt.site/studio.html) converts your photo to a relief of 100,000 colored points on your device. Drag through them, pick a shape and choose **Make my film**. Save the 6.3-second movie or a PNG. **Start over** releases the photo and its temporary movie URL. Your photo never goes into a shared sky.

Brightness and local contrast keep detail in shadow while a separate depth map shapes the portrait. The two interactive scenes require WebGL 2. Studio MP4 export needs a working WebCodecs H.264 encoder over HTTPS or localhost. A still is available without that encoder. The short has a captioned playback path for browsers without WebGL.

## Under the glass

| What happens | Where to look |
| --- | --- |
| Four glass resonators play across the water | [Lighthouse and instrument](site/world/station.js), [camera and timing](site/world/shot.js), [weather and reflections](site/world/light.js) |
| The call is answered | [Whale geometry, movement and eye](site/world/pod.js), [original score and Foley](src/score.py), [dialogue](src/voice.py) |
| A reflection becomes a portrait | [Surface sampler](src/seed.py), [Metal kernels](src/stars.metal), [depth and bloom](src/render.mm) |
| The film hands over the view | [Offline capture](src/vista/record.cjs), [compositor](src/film.py), [live camera and controls](site/world/stage.js) |
| The world changes as you cross it | [Renderer](site/world/ocean.js), [optics](site/world/optics.js), [terrain and architecture](site/world/land.js), [height map](site/world/relief.js), [meadow](site/world/meadow.js) |
| A word lights the sky | [Branch growth and lettering](site/world/orchard.js), [Web Audio instruments and spatial mix](site/world/sound.js) |
| Your photo becomes a short film | [WebGL renderer](site/light.js), [photo sampler](site/studio.js), [MP4 writer](site/movie.js) |

At 30 fps the master runs **1,890 frames**. From frame **1,335** at 44.50 seconds to frame **1,524** at 50.80 seconds the transformation takes **189 frame intervals**, exactly **6.3 seconds**. Metal dispatches **6,300,000 particle IDs**. Of those, 3,520,000 sample the head. The rest include corneas, teeth, hair, orbital trails and stars. Some points sit behind others or outside the camera.

The browser uses the same Three.js geometry, shaders and camera cues as the master. It uses the small movie for audio, the pre-rendered Metal sequence and fallback playback. The final camera move settles at the same coordinates and simulation time where exploration begins. To see the whole film at full resolution, use the [1080p master](https://github.com/habbylabby737/astra-in-code/releases/download/v3.1.1/Astra-6.3.mp4).

## Inside the download

The complete edition includes the source tree, both 1080p films, 40 full-resolution stills, six lossless audio tracks, an interactive performance recording, a postcard and two portrait examples. The [production notes](extras/README.md) explain the signal, timing and recordings. The source ZIP includes the playable world and examples. Large HD movies, stills and WAV exports are available in the complete edition.

[![Nine views of the interactive coast from the opening instrument to a word in the sky](extras/Astra-world.jpg)](extras/README.md)

## Run locally

The browser files and bundled engine are included. With Node 24 run `npm start` from the project root and visit [localhost](http://127.0.0.1:8613/). The preview server binds to loopback and supports seeking. Playback and exploration run locally with the files in the download. Installing build dependencies and opening external links require a connection. Set `PORT` to choose another port.

## Rebuild the film

Use a Metal-capable Mac, Xcode Command Line Tools, Python 3.11, FFmpeg with libx264 and AAC, ffprobe, Node 24 and Google Chrome with WebGL 2. The repository includes the head geometry, fonts and sixteen voice takes.

```sh
npm ci --ignore-scripts
python3.11 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
.venv/bin/python src/film.py
.venv/bin/python checks/movie.py
sh src/social.sh
.venv/bin/python checks/movie.py outputs/Astra-6.3-X.mp4
```

The 1920 × 1080 master is `outputs/Astra-6.3.mp4` and the lower-bitrate release is `outputs/Astra-6.3-X.mp4`. The score, performance data, intermediate frames and SHA-256 digest of the uncompressed RGB stream land in `work/`. For a portrait shader change after a complete build use `.venv/bin/python src/film.py --stills --reuse`. Rebuild without `--reuse` after changes to audio, geometry, lighting or camera.

## Refresh and check the website

```sh
.venv/bin/python src/clouds.py
.venv/bin/python src/web_assets.py
.venv/bin/python checks/policy.py
npm test
.venv/bin/python checks/movie.py work/browser-check/Starlight.mp4 --remix
```

The last check needs a successful browser export. It decodes all 189 frames of the 720 × 900 portrait and verifies matching 6.3-second video and stereo audio. The browser test covers the handoff, lamp targets on portrait and landscape screens, separate phrases, the whale’s interrupted reply, a second ending in harmony, tower recording, flight, gifting, trips to Studio and back, keyboard input, reduced motion, delayed loading, no-WebGL playback, photo export and requests during personalization. `npm run engine` rebundles the pinned Three.js module.

[Reference hashes](SHA256SUMS) cover the released movies, score, point buffers, mesh and raw master frames. The rate-limited social encode can vary between runs even with the same master. Different GPUs, browsers and encoders can also produce different bytes. `node hosting/build.mjs` constructs the Sites Worker and checks the response bytes and headers, missing-page route and movie ranges. Keep `robots.txt`, the initial HTML robots metadata and site-wide `X-Robots-Tag` in the build. These crawler directives are voluntary.

## License

The original source code and accompanying documentation are available under the [MIT License](LICENSE). You can use, modify and redistribute the software, including commercially. Keep the copyright and permission notices with copies or substantial portions of the software.

The MIT license covers the code that makes the film, score and interactive world. The finished film, recordings, stills and other media are outside that grant. Third-party components retain their own licenses, listed below.

### Inputs and credits

* The face starts with the [Blender Studio Human Base Meshes v1.4.1 bundle](https://www.blender.org/download/demo-files/#assets) under CC0. [The extraction script](src/sculpt.py) crops the head and neck from the realistic female mesh in background Blender. The particle sampler and shader shape the expression, eyes and movement. The [original bundle](https://download.blender.org/demo/asset-bundles/human-base-meshes/human-base-meshes-bundle-v1.4.1.zip) is only needed to repeat the extraction.
* [The voice script](src/voice.py) uses local [Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M) speech synthesis through [kokoro-onnx](https://github.com/thewh1teagle/kokoro-onnx). To regenerate the lines, install `kokoro-onnx==0.6.1` and eSpeak NG, place the [model and voices](https://github.com/thewh1teagle/kokoro-onnx/releases/tag/model-files-v1.1) in `work/kokoro.onnx` and `work/voices.bin`, and run `.venv/bin/python src/voice.py`. No speech model runs in the browser.
* The type is [Instrument Serif](assets/fonts/InstrumentSerif-LICENSE.txt) and [Inter](assets/fonts/Inter-LICENSE.txt), distributed with their SIL Open Font Licenses. The browser world uses [Three.js r187](site/world/THREE-LICENSE.txt) under its MIT license.

This is a creative launch-day experiment. It is independent of OpenAI.
