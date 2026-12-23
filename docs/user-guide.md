# Sprouting Halo: user guide

This guide takes you from the downloaded files to a working overlay in OBS, then through the
settings panel, presets, themes and the per-track options in the DAW. For building from source,
see the [README](../README.md#build).

- [1. What you need](#1-what-you-need)
- [2. Install](#2-install)
- [3. Set up the DAW](#3-set-up-the-daw)
- [4. Run Sprout.exe](#4-run-sproutexe)
- [5. Add it to OBS](#5-add-it-to-obs)
- [6. Fit it to your avatar](#6-fit-it-to-your-avatar)
- [7. The settings panel](#7-the-settings-panel)
- [8. Presets: Look, Reaction, Setup](#8-presets-look-reaction-setup)
- [9. Themes](#9-themes)
- [10. Per-track settings in the Sprout Tap window](#10-per-track-settings-in-the-sprout-tap-window)
- [11. How it reacts to your voice](#11-how-it-reacts-to-your-voice)
- [12. Pages, keys and files](#12-pages-keys-and-files)
- [13. Troubleshooting](#13-troubleshooting)

## 1. What you need

- Windows 10 or 11.
- A DAW that loads VST3 plugins. REAPER is the best fit: Sprout Tap reads its record-armed track,
  its record state, and each track's name and colour. Other DAWs work with the role set by hand.
- OBS Studio 30 or newer (its Browser Source shows the overlay with transparency).
- A graphics card with WebGL2 (any card from the last ten years).

## 2. Install

A release zip holds:

| File | What it is |
| --- | --- |
| `Sprout.exe` | The app. Run it while you stream or record. |
| `web\` | The overlay page Sprout.exe serves. Keep it next to `Sprout.exe`. |
| `Sprout Tap.vst3\` | The plugin for your DAW. |
| `fake_tap.exe` | A test tool that sings into Sprout.exe without a DAW. |
| `docs\`, `README.md`, licences | This guide and the rest of the documentation. |

1. Unzip it anywhere, for example `Documents\Sprout`. Sprout.exe saves its settings and your themes
   next to itself, so pick a folder you can write to (not `Program Files`).
2. Copy the whole `Sprout Tap.vst3` folder to `C:\Program Files\Common Files\VST3\`, or to any
   folder your DAW scans for VST3 plugins.
3. Rescan plugins in the DAW (REAPER: Options → Preferences → Plug-ins → VST → Re-scan).

Updating: replace `Sprout.exe`, the `web` folder and the plugin together. They talk through a
shared-memory protocol with a version number; an old plugin and a new Sprout.exe don't see each
other. Your settings and themes stay where they are.

## 3. Set up the DAW

Put **Sprout Tap** as the **first** effect on every vocal track you want to see: before reverb,
EQ, compression or pitch correction. It only listens to the dry voice; it never changes the sound.

### Role

| Role | What it shows |
| --- | --- |
| **Auto (follows record arm)**, the default | In REAPER: the record-armed track is the live voice, every other track is a take playing back. Disarm a track after recording it and its halo is planted as a tree. In other DAWs Auto acts as Live voice. |
| **Live voice** | The halo: the track you're singing into now. Several live tracks get nested halos. |
| **Take playback** | A tree: a recorded layer playing back. |
| **Instrument** | An instrument track. Read by Sprout.exe, not drawn yet. |

The plugin window says **Connected** when it has a slot in the shared memory that Sprout.exe reads
(16 slots; it doesn't need Sprout.exe running for that, and the start order doesn't matter). Track
names and colours come from the DAW where it reports them.

### Recording flow in REAPER

1. Arm a track and record: the halo opens with your first phrase and grows a vine round the ring.
2. Stop and disarm it: the halo curls up like a fern frond, moves to where the new take's tree
   starts and unrolls along its main limbs into the fully grown tree. From then on it is a tree
   whose phrase has just ended: it rests and ends the way "phrase end: tree" says, and the take's
   playback grows new ones.
3. Arm the next track and sing the next layer over the playback: the old take's tree reacts to
   its own playback, the new halo to your live voice.
4. Delete or mute a take: after a short hold its tree fades out and its leaves fall.

## 4. Run Sprout.exe

Start `Sprout.exe`. A small preview window opens; its title bar shows
`web: http://localhost:7777 (N viewers)`. Keep it running while you use the overlay. Closing the
window quits it.

Command-line options (for a shortcut's Target field):

| Option | Default | What it does |
| --- | --- | --- |
| `--port N` | 7777 | Port of the overlay page and its WebSocket (0 turns the web server off) |
| `--web DIR` | `web` next to the exe | Serve another build of the page |
| `--size N` | 1080 | Size of the Spout output (see below) |
| `--name NAME` | Sprout | Spout sender name |

Sprout.exe also sends a simple ring-shaped halo over **Spout** (the first version of this project).
The Browser Source below is the full overlay and needs no plugin; use Spout only if you
already use the Off World Live Spout2 plugin for OBS and want the plain rings.

## 5. Add it to OBS

1. In your scene: **+ → Browser**. Name it "Sprout".
2. URL: `http://localhost:7777/?obs`. Width and height: your canvas size (for example 1920 × 1080).
3. Untick "Shutdown source when not visible" and "Refresh browser when scene becomes active".
   Leave "Use custom frame rate" off (the page follows OBS's frame rate).
4. In the Sources list drag "Sprout" **below** your VTube Studio (or other avatar) source, so the
   avatar is drawn over the plants.
5. Keep OBS's Browser Source Hardware Acceleration on (Settings → Advanced).

`?obs` hides the panel and the grey placeholder avatar and keeps the background transparent. The
page detects OBS by itself: it never slows down for "not focused", and its panel starts hidden.

## 6. Fit it to your avatar

Open `http://localhost:7777/` in a normal browser (Chrome, Edge, Firefox). This is the same page
with the settings panel. Every change you make here is sent to the OBS source at once.

1. **Setup → Preview → Load avatar PNG**: load a screenshot of your avatar (with
   transparency). It's only shown in this browser, to line things up; OBS never shows it.
2. **Setup → Fit to avatar**: zoom out and move the picture until the placeholder matches your
   avatar's size and place, then set the idle halo (small, on top of the head while you're not
   recording) and the open halo (while recording): size and height. Squish and tilt make the idle
   ring look like a halo seen slightly from above. Turn on the guides to see the canopy outline and
   each tree's territory.
3. With **Advanced** on (top of the panel), the same folder has the head circle and body outline
   (head centre x / y, head radius, body top, bottom and half-width). Trees grow round this shape and keep a small gap from it.

These "fit" settings belong to your avatar, not to a look: presets never change them.

`http://localhost:7777/controls` shows the panel without drawing anything, handy on a second
monitor while OBS shows the overlay.

### Follow the avatar (VTube Studio)

The picture can be pinned to your avatar, so the halo and the trees move, tilt and grow with it
instead of standing still behind it.

1. In VTube Studio open the settings and switch on **Start API (allow plugins)**. The port shown
   there is 8001 unless you changed it.
2. Fit the picture to your avatar as above, with the avatar at rest.
3. **Setup → Follow the avatar → Pin to a point on the avatar…** VTube Studio asks once whether
   to allow "Sprouting Halo": allow it. Then click your avatar **in the VTube Studio window**, on
   the spot the picture should hold on to (the forehead, or the hair behind the head). The status
   in the panel's head reads "pinned to a point".
4. From then on the picture follows that spot: where it is, how it is tilted and how big it is.
   If the avatar was not at rest when you clicked, or you change Fit to avatar later, press
   **Re-centre here** with the avatar at rest.

| Setting | What it does |
| --- | --- |
| follow the avatar | Connects to VTube Studio and follows the pin. Off: the picture stays where Fit to avatar put it. |
| moves with it | How far the picture moves with the avatar. 1 is right when the VTube Studio source fills the OBS canvas, as the Sprout source does. If that source is scaled or cropped in OBS, change this until the halo stays on the head while you drag the model. |
| turns with it | How far it tilts with the avatar. 0 keeps it upright; negative turns it the other way. |
| grows with it | How much it grows and shrinks with the avatar (point pins only). |
| catch-up time | Seconds the picture takes to catch up. A little hides the jitter of face tracking. |
| branches trail behind | Physics: when the avatar moves, the branches and the halo vine lean back against the movement and swing when it stops, like hair. 0 = everything moves rigidly with the avatar. How long they swing is "springiness" (Reaction → Note starts, Advanced). |
| trail when tilting | How much tilting your head, or leaning toward the camera, swings the branches: the trees on either side swing opposite ways. |

**Follow the whole model** follows the model only when you drag, turn or zoom it in VTube Studio,
not the head as it moves with your face. Use it when the status says that this VTube Studio
cannot pin to a point: pinning to a point needs a VTube Studio with ArtMesh tracking in its
plugin API (in the beta version first). Zooming the model is not followed in this mode.

### The Christmas star

The **★** chip in the panel's title bar floats a glowing star above your avatar's head, like the
one on top of a Christmas tree. It bobs gently, its rays shimmer, and it brightens when you sing.
**Look → Christmas star** has its size, height above the head, colour, glow, how much it floats
and twinkles, and how much your voice brightens it. Where the head is comes from Fit to avatar,
and the star follows the avatar with the rest of the picture. No preset changes it.

### A second halo with its own look (Ru)

**Setup → Second halo** adds a second live halo inside the first, concentric with it. It has its
own look and reaction. A parameter in VTube Studio makes the two change places: the one outside
is lit and answers your voice, the one inside rests.

1. Set **second halo** to **Second outside**, so you see it in full while you work on it.
2. Switch on the **Ru** chip in the panel's title bar, next to Advanced. While it is on,
   everything you change under **Look** and **Reaction** is for the second halo only, and the
   rows show its values. The settings a live halo uses are outlined in green; the others shape
   the take trees or the whole picture and change nothing for it. A row the second halo has its
   own value for gets the blue bar, and its ↺ gives it the first halo's value again. Presets and
   the combined sliders are for the first halo and rest while Ru is on.
3. Switch Ru off, set **second halo** to **As the parameter says** and type the parameter's
   name, exactly as VTube Studio shows it. It can be an input parameter (the tracking ones such
   as `MouthOpen`, or one another plugin added) or one of your model's Live2D parameters by its
   ID. A toggle or an expression of the model usually moves one of those.
4. Choose **outside while it is** above or below a value (0.5 for a toggle that goes from 0 to
   1). At 1 the second halo is the outside one; at 0 the first is.

| Setting | What it does |
| --- | --- |
| change places in | Seconds the swap takes: one halo grows to the outside ring as the other shrinks to the inside one. |
| inside halo shows | How much of the inside halo shows. 0 = only the outside one is there; 1 = both in full. |
| sideways / up / size / tilt (Advanced) | Move the second halo off the first's centre, resize or turn it. Left alone, the two are concentric. |

How far inside the inner halo sits is "nested halo spacing" (Look → Live halo, Advanced). The
"avatar" line in the panel's head shows the parameter's value, or "not found". The take that is
planted is the outside halo. Reading the parameter works without "follow the avatar", but needs
the same permission from VTube Studio.

The permission and the pin are saved with the other settings and reach the OBS source through
Sprout.exe, so pin from the browser, not inside OBS. While the picture follows the avatar it is
drawn at the full frame rate, also when nobody sings.

## 7. The settings panel

The panel has a fixed head and, under it, three tabs of folders that scroll.

**The head**, always in view:

- The title bar: **Advanced** shows the Advanced fold of each folder (the rarely needed
  settings), **Fold all / Open all** closes or opens the folders of the tab you are on, **?**
  lists the keys, **–** folds the panel down to its title bar (**H** hides it altogether).
- **Status:** where the voice comes from (a green dot: live taps, amber: the fake singer, red:
  waiting for Sprout.exe), how many live tracks and takes, the note being sung, and effort /
  breath / softness.
- **Test buttons:** Fake singer ⇄ live, Restart (the song starts over, with new trees each time),
  Halo → tree, End phrase.
- **Find a setting…** (key **S**): type a few letters of a setting, its folder or what it does.
  Enter or a click opens its folder, in whichever tab it is, scrolls to it and flashes it. It
  finds the Advanced settings and the buttons inside folders too.
- **The tabs.** A dot on a tab means something was changed since its preset was picked.

| Tab | Its folders, top to bottom |
| --- | --- |
| **Look** | Theme & leaves (with 3D leaves and Falling leaves), Colours, Tree shape (with Twist & rope), Live halo, Glow, Many takes. |
| **Reaction** | Growing, Pauses & endings, Loudness, Note starts, Pitch / effort / softness, Held notes & vibrato, Harmony, Planting & removing takes. |
| **Setup** | Fit to avatar, Follow the avatar, Second halo, Connection & sync, Performance, Voice detection, Preview, Fake singer, Backup & reset. |

Each tab starts with its **preset card** (section 8) and its **combined sliders** (fullness on
Look; liveliness and pace on Reaction, marked ◆), which move several settings at once.

- **Hover** any row, folder title or button for what it does. Settings driven by the voice say
  exactly how they read it ("Reads: …").
- A changed row gets a blue bar and a **↺** button: click returns it to the active preset,
  Shift-click to the factory default. Folders with changes show a dot.
- Type any number into a slider's box, even past the slider's ends: the slider stretches to fit.
  Only a few settings have hard limits where the overlay would break (for example layers 1–17).
- **Drag the panel's left edge** to make it wider or narrower (double-click: the usual width).
- **Setup → Backup & reset** saves every setting and your presets to one file, loads one, or
  puts everything back to the factory defaults.
- Press **/** for all keys.

## 8. Presets: Look, Reaction, Setup

The three kinds are picked independently: any Look works with any Reaction.

**Switching quickly:** the **◂ ▸** buttons beside each list go to the preset before and after
(round and round), and the first ten presets of each list are numbered for the keys above the letters (not
the numpad): **1 … 9, 0** for Look, **Shift + number** for Reaction, **Alt + number** for Setup
(Ctrl + number stays the browser's own, for switching tabs).
**Ctrl + .** and **Ctrl + ,** add or remove a fake take. Press **/** for the full list, grouped.

**Look presets:** Sprout, Lush ivy, Winter branches, Festive wreath, Red bramble, Minimal, Neon
stage, Rainbow, Cherry blossom, Autumn, Black briar, Dark & twisted, Angelic (white leaves, blue
blossoms; what lets go floats up).

**Reaction presets:** Responsive, Calm (ballad), Punchy (stage), Subtle, Vibrato-sensitive, Branch
by branch, Blossom ballad, Falling leaves, Falling away, Drifting away, Duet (harmony), Steady (no withering),
Fade away (nothing dies), Writhing, Nocturne.

**Setup (testing) presets** only change the fake singer and the preview in this browser: Normal
song, Ballad, Fast pop, Six takes, Not recording, Two live tracks, Duet: trading phrases, Independent
voices, Slow-motion study, Held notes, Short phrases with long pauses, On a light background, Full
stops, Pitch jumps, Planting loop.

Some pairings made for each other: **Black briar + Nocturne** (black ink stays solid when you're
quiet), **Dark & twisted + Writhing**, **Cherry blossom + Blossom ballad**.

- The buttons on the card: **Save** (your own presets only) overwrites the preset with what is on
  screen, **Save as…** asks for a name and keeps a new one in this browser, **Revert** puts every
  value of that kind back, **Export / Import** move presets as files, **Delete** removes one of
  your own (it asks twice). "changed" on the card means the values differ from the preset.
- Switching presets with unsaved changes keeps them as "Unsaved tweaks" in the list.
- Presets never touch the fit to your avatar, your own take colours ("My take colours"), or the
  Sprout Tap windows.

### Colours

Look → Colours has a sub-folder for branches, leaves, blossoms & berries, and the halo. Each takes
its colour from the take colour, the theme's own colours, or a **gradient**. A gradient can stay
still, run from root to tip, flow with time, follow your voice (pitch, loudness, effort, airiness,
vibrato, note starts) or scatter per leaf; the buttons Still, Root→tip, Flow, Sparkle and Sing it
set these in one click (they show while the colour comes from a gradient).

The gradient picker: click the bar to open it and again to fold it (or Fold, or Esc). Click the
strip under the bar to add a colour stop, drag a stop to move it, drag it down or right-click to
remove it. Smooth / Linear / Steps, Loop, Reverse, Spread, built-in gradients, your saved ones, and
the gradient as text to copy and paste.

**Take colours:** each take gets a colour from "My take colours" (yours, kept across presets),
unless the look brings its own list ("Take colours of this look"). "Always use my take colours"
overrides that.

## 9. Themes

A theme is what a plant is made of: its leaves, thorns, needles, blossoms or berries, and their
natural colours. Built in: **Leaves** (with blossoms), **Thorns**, **Christmas wreath**,
**Briar** (leaves and thorns, with a few roses) and **Branches** (no decorations).

Make your own at `http://localhost:7777/themes` (or Look → Theme & leaves → Edit themes…):

- A theme has up to six **parts**. Each is a built-in shape or your own PNG picture, placed spaced
  along branches (like leaves), several on every node (like needles), at branch tips (like
  blossoms), in small clusters (like berries) or in mirrored pairs (like holly).
- Draw pictures **pointing up**. Set the part's **origin**, the point that sits on the branch
  and that it grows and turns about, with the two sliders or by clicking the small picture: the
  bottom centre for a leaf with a stalk, the middle for a flower.
- White or grey pictures take their colour from the colour settings. Colourful ones can keep their
  own colours.
- **Opens** says when a part shows: always, on long held notes (like blossoms), or **in harmony
  with another track** (section 11). On twig ends it stays a bud until then; anywhere else it is
  not there until then.
- Each part's natural colour can be a gradient with a movement. The theme also has a branch colour.
- **Save** stores it in the `themes` folder next to Sprout.exe, so OBS gets it too. **Use in
  viewer** makes it the theme of the look. The normal panel sits on the right of this page, so you
  can try presets on the theme you're editing.

## 10. Per-track settings in the Sprout Tap window

Besides the role, each Sprout Tap window has three **overrides**. They start on **Auto**, which
means "follow the look". Change one only when this track should differ from the rest.

| Setting | Auto means | Otherwise |
| --- | --- | --- |
| **Theme** | The look's theme | A built-in theme, Briar, or one of your own (listed while Sprout.exe runs) |
| **Leaves** | The look's amount | This track's own amount (moving the slider turns Auto off) |
| **Colour** | The viewer's colour for this take | Track colour (from the DAW), My colour (a picker), or My gradient (built-in gradients, or Paste one copied in the viewer) |

**All Auto** puts all three back on Auto. In the viewer, Look → Theme & leaves → **Set every tap to
Auto** does that for every track at once. "Per-track settings: Ignored" (advanced) makes every
track use the look whatever the tap windows say. Everything in the tap window is saved with the
DAW project.

## 11. How it reacts to your voice

| Your voice | What happens (default Reaction) |
| --- | --- |
| Singing a phrase | The take's tree grows (about 3.5 s of full voice for a whole tree); the halo vine races round the ring. |
| A new phrase | A new tree on a new seed (or, with "new branch each phrase", one new branch on the take's tree; the oldest dries, droops and falls). Where it grows: "new branch grows" top to bottom (the default), bottom to top, at random, or spread out (the middle first, then far jumps); "symmetrical branches" (on by default) grows each one as a mirrored pair at the same height either side of straight up (over the top it is one branch), so a tree over the head is never lopsided; a tree off to one side grows one branch at that height. With "fill empty space", new branches reach into empty space beside them, and takes that have been away for a while leave their space to the others. |
| Short pause (a breath) | The outer twigs grow back into the tree ("ungrow"); their leaves fall. They regrow when you sing again. |
| The phrase ends (1 s of silence) | The tree stays whole until 3 s after you stopped singing, so it stands next to the tree the next phrase grows; then it ungrows, trunk and all. |
| Full stop (4 s of silence) | Whatever is left of the tree goes the same way. The next phrase grows a new one. |
| Two tracks in harmony | Waves of both colours run through them and everything glows a little more (with the Duet reaction, the branches also turn wavy and crisscross). |
| Loudness | Brightness, glow, wind in the branches. A swell of glow runs up each tree from the root to the tips, and round the halo from where its vine grows (Reaction → "glow runs root to tip", 0.5 s; 0 = all at once). |
| Note starts | A soft swell of glow. They do not move the plants (an optional push that swings back is under Reaction → Note starts, advanced; off by default). |
| Pitch | High notes grow the upper side first and can shift the colours. |
| Effort (pressed, full voice) | Thicker branches, bigger thorns. Soft singing: thinner, drooping, a wider softer glow. |
| Vibrato | Twigs and leaves shimmer at your vibrato rate. With "leaves fall" (Autumn) it shakes leaves loose. |
| Notes held 1.5 s | Blossoms open; their petals fall when the note ends. |

### Pauses and endings

Reaction → **Pauses & endings**: one **withering effect** says how branches go, and a switch for
each length of silence says whether it acts: a **short pause** on the outer twigs, the **phrase end**
and the **full stop** on the whole tree. A switch that is off keeps the tree as it is.

| Withering effect | What the branches do |
| --- | --- |
| Ungrow | They grow back into the tree from their tips. |
| Fade | They fade out: from the tips first, or all at once ("from the tips first" off). |
| Fall away | Pieces break off and fall: from the tips first, or all at once. |

Look → Theme & leaves has two sub-folders: **3D leaves** (how far leaves fold, turn and tilt, where
the light comes from, how dark the shade and how bright the glint) and **Falling leaves** (how fast
leaves fall, sway, turn and flutter, and how long they last). A leaf that lets go first drops
straight down for a moment ("straight drop first", faster by "drop speed"), then slows and starts
to sway like a real leaf catching the air; "drop differs per leaf" keeps them from all swaying at
the same moment. "Leaves differ in how they fall" gives each leaf its own character: most
flutter, each at its own speed, swing width and rhythm, tilting into each swing and rising a
little at its ends; a few tumble end over end, fall faster and slide away to one side.

The same effect takes away a tree that is replaced, and the trees after a **look change**: when a
Look preset (or a tree-shape setting) changes, the trees are not rebuilt on the spot. Once the
settings have rested for a moment, the old trees wither away and new ones grow back in the new look,
without waiting for you to sing. The old trees keep their look (colours, theme, leaves) while they
go. The live halo changes as a wave instead: the new look sweeps round it from its start point both
ways at a steady pace ("look change round the halo", in the planting folder's advanced settings,
3 s by default), so each shoot and leaf takes the new colours in its turn without you having to
sing. Vine the new look does not keep (a shorter tail) fades as the wave passes, and what it lacks
grows as usual when you sing. If the new look grows from other origins, the old vine stays as it is
until the wave reaches it and a new vine starts from the new origins. The glow and the 3D-leaf
light are shared and change at once. A single slider that only changes colours or leaves acts at
once.

- "Short pause reaches in" is how deep a breath goes; "tree stays after singing" keeps a
  tree whole for that long after its take stopped singing, so old and new trees overlap into a
  fuller canopy (0 = its ending starts as soon as the phrase is over);
  "an ending takes" is how long the phrase end and the full stop take.
- **Leaves let go when twigs go** (on by default): leaves and petals fall whenever their twig
  ungrows, fades or falls. Off: they go the way of the twig, so they shrink back with it, fade with
  it, and fall only when it falls. It covers the live halo too: leaves on its fading tail, on the
  ring where the vine has moved on, on a halo that fades out, and those a look change without
  leaves passes over.
- **Falling pieces go** down with gravity (they turn so their loose end hangs down as they fall),
  **away from the origin**: no gravity, they drift straight out from the point the tree grows
  from, or **up**: they float up and old branches turn toward the sky. A look can bring its own
  (Look → Theme & leaves → Falling leaves → "gravity of this look"), which then wins over the
  reaction's: Neon stage and Dark & twisted drift away, Angelic floats up. It covers branch pieces, old branches (new branch each phrase), and the leaves and petals
  that let go with them. An old branch grown as a mirrored pair droops and falls (or drifts out)
  each half its own way. Switching between the two on the way (a reaction preset, say) does not
  jump: what is in the air carries on from where it is, with the speed it had, and turns the new
  way; an old branch that was drifting starts to droop ("how far an old branch droops") once
  gravity is back.
- "Leaves fall on their own" (Look → Theme & leaves) is something else: a steady trickle of
  falling leaves that grow back, whatever the branches do.

### Harmony

The overlay notices when two tracks sing **in harmony**: at the same time, a third, fourth, fifth
or sixth apart (in any octave), for at least a quarter of a second. It works between the live
voice and takes played back, and between takes. Doubling the same note does not count unless you
turn on "unison & octaves count".

Reaction → **Harmony** has one amount per effect; 0 turns an effect off, so use any of them
together:

- **Colours come together:** how far both voices' colours go toward each other, and back when the
  harmony ends. **Shared colour** says how:
  - **Waves of both colours** (the default): bands of the other voice's colour run out along the
    branches from the root, and round the halo, a sine wave between the two colours.
    **Waves start:** the higher (or lower) voice leads: its colour runs into the other voice
    first, and half a wave later the bands reach it too, so from then on both carry the same bands
    in step. Or each voice takes the other's colour at once. **Halo waves start from** the side of
    the ring facing the tree it is in harmony with (the bands run on from that tree), or from the
    halo's growing points. **Wave length** and **wave speed** are in world units (the open halo's
    radius is 1.05), the same on the trees and the halo.
  - A **gradient** from one voice's colour at the root to the other's at the tips, the **mix** of
    the two, or a **colour** you pick.
- **Colours blend:** how two colours blend between each other: even (OKLab, no grey middle),
  straight (RGB), as light (brighter half way), round the colour wheel, the painter's wheel
  (yellow and blue make green) or a hard cut (sharp bands).
- **Branches crisscross** (off by default; the Duet reaction turns it on): the branches turn wavy,
  neighbours the opposite way, so they cross each other. They do not move; each branch keeps its
  course and the tree its outline. The halo ring braids.
- **Blossoms open in harmony**, and **glow in harmony**.
- Theme parts can open in harmony (section 9).

To try it without a second singer: Setup preset **Duet: trading phrases**, Reaction preset
**Duet (harmony)**.

The **voice scope** (key G) draws rolling graphs of what Sprout.exe hears and what the overlay
makes of it: loudness, pitch, effort and breath, vibrato, note starts and phrases, harmony (and the
colour wave), growth. Hover a
value for what it is and which settings use it.

**Voice detection** (Setup) sets how vibrato is recognised. Sprout.exe keeps these in
`sprout-detect.json`, so every viewer and OBS use the same values.

## 12. Pages, keys and files

| Address | What it is |
| --- | --- |
| `http://localhost:7777/?obs` | The OBS source: no panel, transparent. |
| `http://localhost:7777/` | The overlay with the settings panel (preview in a browser). |
| `http://localhost:7777/controls` | The panel and voice scope only, nothing drawn. |
| `http://localhost:7777/themes` | The theme editor, with the normal panel beside it. |

Add `?offline` to a preview to use the built-in fake singer without Sprout.exe.

| Key | What it does |
| --- | --- |
| H | Hide / show the panels (works in OBS's Interact window too) |
| G | Voice scope |
| S | Search the settings |
| F | Fake singer ⇄ live taps |
| R | Restart growth |
| T | Halo → tree (plant the live take) |
| D | Delete the last take |
| E | End the phrase (a full stop for the fake singer) |
| P | Pause / play |
| / | The list of keys |

Files Sprout.exe writes next to itself:

| File | What it holds |
| --- | --- |
| `sprout-settings.json` | The synced settings: every viewer and OBS start from these |
| `sprout-detect.json` | Voice detection settings |
| `themes\*.json` | Your themes, pictures included |

Settings that only concern one browser (the audio source, the fake singer, preview switches such
as backdrop and guides, the avatar picture) stay in that browser and are never synced.

## 13. Troubleshooting

| Problem | Try |
| --- | --- |
| The OBS source is empty | Is Sprout.exe running? Open `http://localhost:7777/` in a browser: if it loads there, check the OBS URL and that the source is the size of the canvas. |
| The tap says "Not connected (no free slot)" | All 16 slots are taken: remove unused Sprout Taps. If the track is Connected but Sprout.exe doesn't see it, the two are different versions; install both from the same release. |
| The halo never opens | The live track must be recognised: in REAPER arm it (Role Auto), elsewhere set Role to Live voice. "Fake singer" at the top of the panel must be off. |
| Everything reacts too little or too much | Put the tap before any effects. In the Sprout.exe window Up / Down moves the sensitivity floor (quieter sound than that counts as silence). Setup → Voice detection tunes vibrato. |
| Trees never appear | Take tracks need Role Take playback (or Auto in REAPER with the track disarmed) and must actually play back sound. |
| The panel's dropdowns don't open in OBS's Interact window | They open their own menu inside OBS; click the row again. Easier: change settings in a browser or on `/controls`. |
| It stutters | Setup → Performance: lower "max fps" or "max picture size". Check that OBS's Browser Source hardware acceleration is on. `sprout.perf()` in the browser console shows where the time goes. |
| A tap's track looks different from the rest | It has its own Theme, Leaves or Colour set. Press All Auto in that tap window, or Set every tap to Auto in the viewer. |
| Black or dark looks vanish on a dark scene | They rely on the rim glow: keep glow strength up, use a Reaction that keeps trees opaque (Nocturne), and check on Setup → Preview → background "half dark, half light". |
| Port 7777 is taken | Start Sprout.exe with `--port 8123` and use that port in the OBS URL. |
