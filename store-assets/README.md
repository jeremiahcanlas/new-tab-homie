# Store and brand images

## `upload-to-store/` (Chrome Web Store developer dashboard)

| File | Dashboard field | Required |
|---|---|---|
| `store-icon-128x128.png` | Store icon | Yes |
| `screenshot-1` to `screenshot-4` | Screenshots, in order (the store takes up to 5) | At least one |
| `screenshot-logo-1280x800.png` | Optional fifth screenshot. Google wants screenshots to show the extension in use, so never use the logo alone | No |
| `screenshot-logo-640x400.png` | The same at the smaller size | No |
| `promo-small-440x280.png` | Small promo tile | No |
| `promo-marquee-1400x560.png` | Marquee promo tile | No |

Sizes follow [Supplying images](https://developer.chrome.com/docs/webstore/images).

## Other folders

- `logo/`: the main logo with a transparent background, for dark and light pages
- `favicon/`: copies of the favicon and extension icons, plus a 512x512 version
- `source/`: the favicon and logo as SVG. The logo's lettering needs the [Outfit](https://fonts.google.com/specimen/Outfit) font installed

The icons the extension itself uses are `public/favicon.ico` and `public/icons/`, listed in `public/manifest.json`.
