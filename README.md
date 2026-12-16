# MediaHub – YouTube-style static media site

Pure static site for GitHub Pages with an **Upload helper page**.

## Important limitation

Because this is a **static** GitHub Pages site, the website itself cannot upload files into your private repository.  

The **Upload** page makes it easy:
1. You select files + category
2. It generates a ready `media.json`
3. You download it and replace the old one
4. You still upload the actual media files into `media/CategoryName/` via GitHub

## Files

```
index.html      → main library page
upload.html     → upload helper page
style.css
app.js
upload.js
media.json      → list of all media (generated / updated via Upload page)
```

## Folder structure

```
your-repo/
├── index.html
├── upload.html
├── style.css
├── app.js
├── upload.js
├── media.json
└── media/
    ├── Movies/
    │   └── video.mp4
    ├── Clips/
    │   └── clip.mkv
    └── ...
```

## How to add new media (easy way)

1. Open the site → click the red **Upload** button
2. Choose or type a category
3. Select your files
4. Check titles & dates
5. Click **Generate media.json entries**
6. Download the new `media.json` and replace the one in your repo
7. On GitHub: go to the `media/` folder → create the category folder if needed → upload the actual files there

## Enable GitHub Pages

Repo → **Settings** → **Pages** → Deploy from branch → `main` / root

Site will be at: `https://USERNAME.github.io/REPO-NAME/`

> Private repos need a paid GitHub plan for Pages.

## Features

- YouTube dark theme (black + red)
- Categories as chips at the top
- Homepage shows newest first
- Search
- Mobile friendly
- Video / image / audio player
- Upload helper that builds `media.json` for you
