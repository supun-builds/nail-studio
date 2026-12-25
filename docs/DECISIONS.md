# Decisions

## 1. Colour is applied in the browser, not in Python

The plan had Python return a finished picture for every colour. Instead, Python
returns one mask per photo and the browser does the colouring.

- Changing colour needs no upload and no server work.
- Only one slow, costly step per photo runs on the server.
- `/api/v1/render` and `/api/v1/try-on` from the plan aren't needed for now.

## 2. First model: `mnemic/nails_seg_yolov8`

Chosen as a baseline to measure, not as the final model. **Its accuracy on our
own photos has not been measured yet.**

Licence: the author publishes the weights as CC BY 4.0 (credit required). The
Ultralytics library is AGPL-3.0, and Ultralytics says models trained with it are
too. Using it in a closed-source shop would need their paid licence. Options:

1. Keep the project open source under AGPL-3.0.
2. Buy the Ultralytics licence.
3. Train a model with a permissively licensed library.

Only `app/vision/segmenter.py` knows about YOLO, so option 3 changes one file.

## 3. Photos are shrunk in the browser and not stored

The browser sends a copy of at most 1600px with no EXIF data, so no location is
sent. Neither service saves it.

## 4. Polish takes its light from the photo

Resetting every nail to the same typical brightness made polish look like a
sticker: equally bright on every finger, even in a dim photo. Now `polish.ts`
splits the light on a nail into tone, broad shading and reflections, and paints
the polish with those. Small marks on the bare nail are mostly hidden.

- The effect is limited (`LIGHT_STRENGTH`, `DARKEST_TONE`), so the shade stays
  close to the bottle colour.
- Skin tone or old polish can look like dim light. Whole-photo brightness is
  used as well to reduce this. **Not yet checked on a varied photo set.**
- `masks.py` rounds the outline slightly and stops just short of the skin.

## 5. Each nail is looked at twice

The model draws masks on a coarse grid, so in a whole-hand photo its edges were
about 8 pixels rough. `segmenter.py` now runs the model again on a crop around
each nail and uses that finer mask when both looks agree. It costs one more model
run per nail (at most 20). GrabCut was tried too: its edges were ragged, because
nail and skin colours are too alike.

## 6. The bottle at the front is the selected shade

`BottleCarousel` turns flat SVG bottles round an ellipse, with the positions
worked out in `lib/carousel.ts`. A 3D library would look more real, but it is a
heavy download for phones and wasn't needed for this movement.

Chrome and glitter are drawn effects. Chrome's bands follow the nail's direction
and the side the light comes from, but they don't mirror the real room. Glitter
flakes have fixed places, so they don't jump when the shade changes.

## 7. Custom colours are saved in the browser

They live in `localStorage` until there are accounts and a database, so they
belong to one browser on one device. `useCustomColours.ts` is the only file that
touches storage. The limit is 12, because more bottles would hide each other.

The selected shade is remembered by its HEX code, not its position. Positions
change when a colour is removed, and no two shades may share a code.

## Still open

- Accuracy target, after testing on a varied photo set.
- Login, database hosting and image storage. Nothing needs them yet.
