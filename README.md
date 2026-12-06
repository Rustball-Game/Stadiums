# Rustball stadiums

Stadiums offered in the Rustball stadium picker. Each folder is a category; each `.hbs` file in it is a stadium.

- One folder level only: `<Category>/<file>.hbs`. Hidden folders are ignored.
- `Original` is listed first, the other categories alphabetically; stadiums are sorted by file name.
- The display name is the `"name"` field of the file.
- Files must be valid HBS (JSON5) and at most 512 KB. Files that do not load are left out and shown in the admin page.
- Rustball extensions are documented at https://www.rustball.eu/hbs-format.html.

The Rustball server keeps a copy of this repository: it updates at start-up, every 24 hours, and on demand from the admin page. Browsers never read this repository directly.
