# The Missing Point · Astra 6.3

**I coded 6,300,000 points of light. And somehow I lost one.**

[Play the short and walk into it](https://astra-in-code.jesus-is-god.chatgpt.site/) · [Make a portrait](https://astra-in-code.jesus-is-god.chatgpt.site/studio.html) · [Watch the loop](https://astra-in-code.jesus-is-god.chatgpt.site/film.mp4) · [Download both cuts](https://github.com/habbylabby737/astra-in-code/releases/tag/v2.0.0) · [Source ZIP](https://github.com/habbylabby737/astra-in-code/archive/refs/tags/v2.0.0.zip)

[![A luminous whale above a golden ring, a flooded path and a violet sunset under a ringed planet](studio.jpg)](https://astra-in-code.jesus-is-god.chatgpt.site/)

An independent short for the [GPT‑6.3 Astra debut](https://openai.com/index/introducing-gpt-6-3-astra/) on December 11, 2026. The film and the live world share a shot. Watch the movie and you fly through the ring, straight back into the opening eye. Play the short in your browser and you take the camera home.

## A small experiment for two people

1. Choose **Play & enter**. When the film waits for you, free the point with a tap or Space.
2. Follow its wings, take a detour or tap a whale. Touch the water to make music. On a keyboard try **1 3 5 8 7 5 3 1**.
3. Choose **Write in the sky** and give the tree a word. Once its lights settle, copy the link. Send it to someone who should hear those notes. [Try a sky](https://astra-in-code.jesus-is-god.chatgpt.site/#sky=Hello&notes=02476420) with sound on.

The word and up to eight pitches travel in the URL fragment. The tree plays them at its own tempo. Anyone with the link can read the word. No account is needed. The camera button saves a clean PNG with the controls out of frame.

**Walk** follows the trail. Drag to look, use the left side of a touchscreen to steer, or move with **WASD** or the arrow keys. **IJKL** turns the view, **F** flies or lands, **M** toggles sound, **H** hides controls and **Esc** brings them back. **?** opens help and a transcript with visual descriptions. Reduced motion shortens travel and removes the winged guide and the camera bob.

## Your face in the last shot

The [portrait studio](https://astra-in-code.jesus-is-god.chatgpt.site/studio.html) converts your image into a relief of 168,000 colored points. Choose a shape, trace a gesture and select **Make my film**. Download the 6.3-second movie or save a still. **Start over** releases the image data and the temporary download URL. The photo stays in your browser. The site has no photo upload endpoint or external rendering service.

Both interactive scenes need WebGL 2. The studio needs a working H.264 WebCodecs encoder on HTTPS or localhost for MP4 export. Where the encoder is unavailable you can still save a PNG. The linear film plays without WebGL.

## How it works

| Moment | Source |
| --- | --- |
| An iris turns into a galaxy, a butterfly and Astra | [Metal kernels](src/stars.metal), [surface sampler](src/seed.py), [depth, light and bloom](src/render.mm) |
| One point goes missing | [Trajectory, synthetic fingertip ridges and animated titles](src/lettering.py) |
| Astra speaks, her halo flinches and three notes bounce | [Score, Foley and audio-driven performance](src/score.py), [voice direction](src/voice.py) |
| The decimal opens | [Compositor](src/lettering.py), [camera path](site/world/shot.js), [offline capture](src/vista/record.cjs), [live handoff](site/world/stage.js) |
| Sunlight across the tide | [Sky and water](site/world/light.js), [reflections](site/world/ocean.js), [optics](site/world/optics.js), [islands](site/world/land.js), [terrain height map](site/world/relief.js), [meadow](site/world/meadow.js) |
| Swimming above the sea | [Watch the pod](site/world/pod.js), [follow the point](site/world/escort.js) |
| A message you can play | [Lanterns](site/world/orchard.js), [butterflies](site/world/echo.js), [Web Audio instruments](site/world/sound.js) |
| A portrait to keep | [WebGL renderer](site/light.js), [photo sampler](site/studio.js), [MP4 muxer](site/movie.js) |

The Metal pass dispatches **6,300,000 particle IDs**. In the portrait, 3,520,000 sample a surface. The rest define eyes, teeth, flowing strands, orbits and surrounding stars. Clipping, occlusion and brightness determine which ones you see. The on-screen count is part of the story. The transformation runs from frame 0 through frame 189, exactly **6.3 seconds** at 30 fps. The full short runs **576 frames** or 19.2 seconds. At 15.045 seconds of media time the browser takes over the shot and opens the frame to fit your screen.

Every frame comes from code. No video generator or stock footage was used. The score and effects are synthesized from notes, noise and waveforms. The speech is locally synthesized. The film and the website use the same world geometry and shaders. From 16.42 seconds the linear cut accelerates through the ring. In the browser, the camera slows on the shore so you can decide where to go.

## Run the world locally

The browser build is included. From the project root, run the following and visit [localhost](http://127.0.0.1:8613/).

```sh
python3 -m http.server 8613 --bind 127.0.0.1 --directory site
```

## Rebuild the master

Use a Metal-capable Mac with Xcode Command Line Tools, Python 3.11, FFmpeg with libx264 and AAC, ffprobe, Node 24 and Google Chrome with WebGL 2. The repository includes geometry, fonts, the ten voice clips and the browser engine.

```sh
npm ci --ignore-scripts
python3.11 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
.venv/bin/python src/film.py
.venv/bin/python checks/movie.py
sh src/social.sh
.venv/bin/python checks/movie.py outputs/Astra-6.3-X.mp4
```

The renderer uses a 1620 × 2025 internal gate for the particle pass, composites at 1080 × 1350 and writes `outputs/Astra-6.3.mp4`. The social encode is `outputs/Astra-6.3-X.mp4`. The score, performance track, selected frames and the SHA-256 digest of the RGB stream land in `work/`. To iterate on a shader after a full build, run `.venv/bin/python src/film.py --stills --reuse`. Rebuild without `--reuse` after changes to sound, geometry or the world.

## Regenerate and test the browser version

```sh
.venv/bin/python src/clouds.py
.venv/bin/python src/web_assets.py
.venv/bin/python checks/policy.py
npm test
.venv/bin/python checks/movie.py work/browser-check/Starlight.mp4 --remix
```

The last check requires a successful video export. It decodes the whole file and verifies 189 frames at 720 × 900 with matching 6.3-second video and stereo audio tracks. The browser test uses the included preview as a test photo and checks for outbound requests during personalization. `npm run engine` rebundles the pinned Three.js module if needed.

[Reference hashes](SHA256SUMS) cover the release files, audio, point clouds and master RGB stream. Different GPUs, browser versions or encoders can change the resulting bytes. `node hosting/build.mjs` assembles the Sites Worker and tests static assets, response headers, the missing-page route and video ranges. Keep `robots.txt`, initial HTML robots metadata and site-wide `X-Robots-Tag` headers in place. Crawler directives are voluntary.

### Inputs and credits

* The face starts with the [Blender Studio Human Base Meshes v1.4.1 bundle](https://www.blender.org/download/demo-files/#assets) under CC0. [The extraction script](src/sculpt.py) crops the head and neck from the realistic female mesh in background Blender. The particle sampler and shader shape the expression, eyes and movement. The [original bundle](https://download.blender.org/demo/asset-bundles/human-base-meshes/human-base-meshes-bundle-v1.4.1.zip) is only needed to repeat the extraction.
* [The voice script](src/voice.py) uses local [Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M) speech synthesis through [kokoro-onnx](https://github.com/thewh1teagle/kokoro-onnx). To regenerate the lines, install `kokoro-onnx==0.6.1`, `praat-parselmouth==0.4.7` and eSpeak NG, place the [model and voices](https://github.com/thewh1teagle/kokoro-onnx/releases/tag/model-files-v1.1) in `work/kokoro.onnx` and `work/voices.bin`, and run `.venv/bin/python src/voice.py`. No speech model runs in the browser.
* The type is [Instrument Serif](assets/fonts/InstrumentSerif-LICENSE.txt) and [Inter](assets/fonts/Inter-LICENSE.txt), distributed with their SIL Open Font Licenses. The browser world uses [Three.js r187](site/world/THREE-LICENSE.txt) under its MIT license.

This is a creative launch-day experiment. It is independent of OpenAI.
