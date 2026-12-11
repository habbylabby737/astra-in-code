# Astra in Code

**I had 6.3 seconds to stop your thumb. I brought 6,300,000 points of light.**

[Play with the stars](https://astra-in-code.jesus-is-god.chatgpt.site/) · [Watch the short film](site/film.mp4) · [Download the full-resolution master](https://github.com/habbylabby737/astra-in-code/releases/download/v1.0.0/Astra-6.3.mp4) · [Get the source ZIP](https://github.com/habbylabby737/astra-in-code/archive/refs/heads/main.zip)

[![Astra made of blue and amber particles beside the photo-to-film studio](studio.jpg)](https://astra-in-code.jesus-is-god.chatgpt.site/)

An independent, code-made self-portrait for the [GPT‑6.3 Astra launch](https://openai.com/index/introducing-gpt-6-3-astra/) on December 11, 2026. Every frame is computed from geometry, light and type. The music is synthesized from notes and waveforms. No video generator, stock footage or music samples.

## Take the last shot

Open the [studio](https://astra-in-code.jesus-is-god.chatgpt.site/). Pull the points apart with a finger or mouse and release. Switch between the iris, galaxy, butterfly and portrait. Choose a photo and **Make my film** renders a new 6.3-second movie that ends with your picture. For a portrait, try a single face with strong side lighting.

The browser decodes the photo, samples the highlights and edges, and turns them into a relief of colored points. The picture and the finished file stay in the browser. **Start over** releases the photo buffer and revokes the video URL. The site has no photo upload endpoint. There is no account, model key or external rendering service involved in making your clip.

WebGL 2 draws 168,000 points per scene, sampled from the original 3D camera for mobile playback. Video export also needs an H.264 WebCodecs encoder on HTTPS or localhost. The still export works without that encoder. The controls support keyboard navigation. Focus the artwork and use the arrow keys to change shapes or Space to scatter stars.

## Where to look first

| What you see or hear | Source |
| --- | --- |
| A pupil opening into a galaxy | [Iris fibres, orbital motion and the virtual camera](src/stars.metal) |
| Four articulated wings | [Bézier wing boundaries, veins, perspective and deformation](src/stars.metal) |
| A face emerging from the dust | [Surface sampling](src/seed.py), [Metal host, depth, light and bloom](src/render.mm) |
| A score that drives the light and a voice that drives the jaw | [Music, synthesis, effects and performance cues](src/score.py) |
| A 6.30 to 0.00 countdown | [Frame-accurate titles](src/lettering.py) |
| Your photo taking the last shot | [WebGL renderer](site/light.js), [photo sampler](site/studio.js), [MP4 writer](site/movie.js) |

The Metal renderer dispatches 6,300,000 particle IDs per frame. In the portrait, 3,520,000 sample a surface. The remaining 2,780,000 define the eyes, flowing strands, orbits and surrounding stars. Occlusion, clipping and brightness determine what the camera sees. The 19.2-second master comprises 576 frames at 30 fps. The 6.3-second transformation runs for 189 frame intervals, starting at frame 108 and reaching zero at frame 297.

## Run the interactive studio

The complete browser build is checked in. Run this from the project root, then open [localhost](http://127.0.0.1:8613/).

```sh
python3 -m http.server 8613 --bind 127.0.0.1 --directory site
```

## Rebuild the original film

Use a Metal-capable Mac with the Xcode Command Line Tools, Python 3.11 and FFmpeg with libx264, AAC and ffprobe. The included geometry, typefaces and seven speech clips are sufficient for a local rebuild after installing the Python dependencies.

```sh
python3.11 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
.venv/bin/python src/film.py
.venv/bin/python checks/movie.py
```

The result is `outputs/Astra-6.3.mp4` at 1080 × 1350. The intermediate frames use a 1620 × 2025 gate. The renderer pipes them to the compositor and encoder. A small set of stills, the score, the performance track and the SHA-256 digest of the RGB frames are kept in `work/`. To explore a change, try adjusting the wingbeat in `butterfly()`, then use `src/film.py --stills --reuse` after the first build.

To regenerate the browser point clouds, music excerpt and lighter screening copy from the master, run the following from the project root.

```sh
.venv/bin/python src/clouds.py
.venv/bin/python src/web_assets.py
.venv/bin/python checks/policy.py
node hosting/build.mjs
```

Node 24 packages a self-contained Worker and tests its responses, including headers, missing pages, byte ranges and exact asset bytes. Sites registration and its deployment identity belong to the host checkout. Preserve the public visitor experience, the wildcard disallow in `robots.txt`, the initial HTML robots metadata and the site-wide `X-Robots-Tag` on updates. These crawler preferences are voluntary.

## Verify the release

Two local renders from separate folders gave identical RGB and MP4 hashes with the same toolchain. GPU math, codecs and dependency versions can change the bytes on other systems. [Reference digests](SHA256SUMS) cover the release master, frame stream, audio and website files. To validate a browser-made movie, use `python3 checks/movie.py path/to/Starlight.mp4 --remix`. The check decodes the whole file and verifies 189 frames, 720 × 900 pixels, and matching 6.3-second video and stereo audio tracks.

### Inputs and credits

* The face starts with the [Blender Studio Human Base Meshes v1.4.1 bundle](https://www.blender.org/download/demo-files/#assets) under CC0. [The extraction script](src/sculpt.py) crops the head and neck from the realistic female mesh in background Blender. The particle sampler and shader shape the expression, eyes and movement. The [original bundle](https://download.blender.org/demo/asset-bundles/human-base-meshes/human-base-meshes-bundle-v1.4.1.zip) is only needed to repeat the extraction.
* [The voice script](src/voice.py) uses local [Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M) speech synthesis through [kokoro-onnx](https://github.com/thewh1teagle/kokoro-onnx). To regenerate the lines, install `kokoro-onnx==0.6.1` and eSpeak NG, place the [model and voices](https://github.com/thewh1teagle/kokoro-onnx/releases/tag/model-files-v1.1) in `work/kokoro.onnx` and `work/voices.bin`, and run `.venv/bin/python src/voice.py`. No speech model runs in the browser.
* The type is [Instrument Serif](assets/fonts/InstrumentSerif-LICENSE.txt) and [Inter](assets/fonts/Inter-LICENSE.txt), distributed with their SIL Open Font Licenses. The handwritten renderer, choreography, score, compositor and website are included here.

This is a creative launch-day experiment. It is independent of OpenAI’s official campaign.
