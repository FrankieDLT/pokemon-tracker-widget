# Pokémon Tracker Widget for Streamlabs

A vertical widget for your stream: a small search bar on top and a large board below. Type a
Pokémon name, pick it from the list, and its artwork is added to the board. Click an image to
reveal a red **X** in its top-right corner; click the X to remove it.

- Images shrink automatically so every Pokémon stays visible at the same time (no scrolling).
- The widget fills whatever size you give it, so you can resize it freely in Streamlabs.
- Names and images come from the public [PokeAPI](https://pokeapi.co).
- Your list is saved, so it survives refreshes, scene changes and restarts.

## Stack
- **Java** (JDK only, no Maven): local HTTP server, PokeAPI cache, selection storage, live sync (SSE)
- **TypeScript**: widget logic (`web/src`), compiled to `web/public/js`
- **HTML/CSS**: `web/public`

## 1. Requirements
- **JDK 17 or newer** (`java -version` and `javac -version` must both work)
- **Node.js** (only used to compile TypeScript)
- **Streamlabs Desktop**
- Internet access (to load the Pokémon list and images)

## 2. Build (once)
Open PowerShell in the project folder:

```powershell
./build.ps1
```

This installs the TypeScript compiler, compiles the widget code and compiles the Java server.
Run it again only if you change the source code.

## 3. Start the widget server
```powershell
./run.ps1
```

You should see `Pokemon tracker widget running at http://localhost:17777/`.

- **Leave this window open while you stream.** If you close it, the widget goes blank.
- To use another port: `./run.ps1 -Port 8080` (then use that port in the URLs below).
- The first start downloads the Pokémon list (about 1,350 entries) and caches it in `data/`.
  Later starts load from the cache.
- Optional check: open `http://localhost:17777/` in your normal browser. You should see the widget.

## 4. Add the widget to your Streamlabs scene
1. Open **Streamlabs Desktop** and select the scene you stream with.
2. In the **Sources** box, click the **+** button.
3. Choose **Browser Source** (under *Widgets/Sources*, depending on version) and click **Add Source**.
   Give it a name such as `Pokemon Tracker`, then confirm.
4. In the properties window:
   - **URL:** `http://localhost:17777/`
     (use `http://localhost:17777/?bg=transparent` for no background panel)
   - **Width:** `300`
   - **Height:** `700`
   - Leave *Custom CSS* and *Shutdown source when not visible* at their defaults.
5. Click **Done**. The widget appears in the preview.
6. Drag the source in the preview to position it, and drag its corner handles to resize it.
   The widget re-fits its images automatically to the new size.

Tip: a vertical rectangle such as 300 × 700 works well on the side of a 1920 × 1080 scene, but any
size works.

## 5. Using it mid-stream
You need a way to type into the widget while live. Pick one:

### Option A: Interact window (simplest)
1. In the **Sources** box, right-click the `Pokemon Tracker` source.
2. Click **Interact**. A window opens showing the widget.
3. Use the widget there (search, add, remove). Changes show on your stream immediately.
4. Close the Interact window when done.

### Option B: Custom Browser Dock (always visible in your editor)
1. In Streamlabs Desktop open **Settings → Appearance** (or **Settings → General** in some versions) and find **Custom Browser Docks**.
2. Enter a name (e.g. `Pokemon`) and the URL `http://localhost:17777/`.
3. Click **Add Dock**, then enable it from the **Layout Editor** / **Docks** menu.
4. Use the widget in the dock. The on-stream source updates live (both stay in sync).

If your Streamlabs version has no docks option, use Option A, or open `http://localhost:17777/` in any
normal browser window on the same computer and use it there. The stream source still updates.

## 6. How to use the widget
| Action | How |
| --- | --- |
| Find a Pokémon | Click the search bar and start typing a name (e.g. `pika`). Up to 8 matches appear with their pictures. Exact names are listed first. |
| Add it | Click a result, or use **↑ / ↓** to move and press **Enter**. The image is added to the board and the search box clears. |
| Close the list | Press **Esc** or click outside the search bar. |
| Show the delete button | Click an image on the board. A red **X** appears in its top-right corner. |
| Remove it | Click the red **X**. |
| Hide the X without deleting | Click the image again, or click an empty part of the widget. |
| Add the same Pokémon twice | Not possible: it is already on the board (shown dimmed in the search list). |
| Add a separator | Click **☰ → Add separator**, type a name, pick a colour and press **Save**. Pokémon you add afterwards appear below it. |
| Rename or recolour a separator | Double-click it. |
| Remove a separator | Click it, then click the red **X**. The Pokémon above and below it join into one group. |
| Reorder | Drag a Pokémon or a separator and drop it where you want it. A white line shows where it will land. |
| Export the list | Click **☰ → Export**. A `pokemon-list-<date>_<time>.json` file is saved to your Downloads folder, including separators with their names and colours. |
| Import a list | Click **☰ → Import** and pick a `.json` file. It **replaces** the current list and separators. Files exported by older versions still work. If the file picker does not open in Streamlabs, use the widget in a normal browser window. |

Forms are searchable too, e.g. `pikachu-rock-star`, `charizard-mega-x`. Spaces in the search act as dashes.

## 7. Tips and troubleshooting
- **Widget is blank or shows an error in Streamlabs.** Make sure `run.ps1` is running. Right-click the
  source → **Refresh cache of current page** (or toggle the source off/on).
- **"Loading Pokémon…" never finishes.** The server could not reach PokeAPI. Check your internet connection and
  the `run.ps1` window for errors, then refresh the source. After one successful start the list is cached in
  `data/pokemon-cache.json`, so later starts work offline (images still need internet).
- **Certificate error (`PKIX path building failed`).** Antivirus or a proxy is inspecting HTTPS traffic.
  `run.ps1` already makes Java use the Windows certificate store; always start with `./run.ps1`,
  not plain `java`.
- **Port already in use.** Run `./run.ps1 -Port 8080` and update the URL in Streamlabs.
- **Images look small.** That is expected with many Pokémon: the more you add, the smaller each gets so all fit.
  Make the source bigger in Streamlabs to enlarge them.
- **Start a new list.** Remove images with the X, or stop the server and delete `data/selection.json`.
  Export first if you want to restore the old list later.
- **Change the code.** Edit files in `web/src` (TypeScript) or `server/src` (Java), then run `./build.ps1` again.
  `npm run watch` inside `web/` recompiles TypeScript automatically.

## Project layout
```
server/src/tracker/   Java: Main (HTTP + routes), PokemonService, SelectionStore, EventHub (live sync)
web/src/              TypeScript: main, api, search, board, layout (fit algorithm), menu, separator-form, transfer, toast
web/public/           index.html, style.css, js/ (compiled output)
data/                 pokemon-cache.json, selection.json (created at runtime)
build.ps1 / run.ps1   build and start scripts
```

## API (for reference)
- `GET /api/pokemon`: list of `{id, name, image}`
- `GET /api/selection`: the board, an ordered list of `{"type":"pokemon","id":25}` and `{"type":"separator","key":"a1","label":"Box 2","color":"#e53935"}`
- `PUT /api/selection` with such a list: replace the whole board
- `POST /api/export` with a JSON object: save it to the Downloads folder
- `GET /api/events`: live updates (Server-Sent Events)
