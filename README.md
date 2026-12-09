# Rustball stadiums

This is the official stadium repository of [Rustball](https://www.rustball.eu), the coffee break football game you play in the browser. Every stadium offered in the Rustball stadium picker comes from here.

Stadiums use the `.hbs` format, the same stadium format as HaxBall, so a stadium you already made for HaxBall can be proposed here too (Rustball is an independent project, not affiliated with HaxBall).

Each folder is a category (`Original`, `Modern`, …) and each `.hbs` file in it is a stadium. A `CATEGORY.md` file in a folder is the short description shown above that category's stadiums (plain text, one paragraph). The Rustball server keeps a copy of this repository and refreshes it every 24 hours, so the game never reads GitHub directly.

## Add your stadium

1. Fork this repository.
2. Put your `.hbs` file in the folder of the category it belongs to (one folder level only: `<Category>/<file>.hbs`).
3. Open a pull request. Add a short description if the stadium needs one (what makes it special, who made it, the source of any artwork).

Your stadium goes live in Rustball within 24 hours after the pull request is approved.

Requirements:

- A valid HBS (JSON5) file, at most 512 KB.
- The display name is the `"name"` field of the file.
- Files that do not load in the game are left out automatically.

## Documentation

- [Rustball HBS format](https://www.rustball.eu/hbs-format.html): the stadium file format, including the optional Rustball extensions.
- [Rustball Studio](https://www.rustball.eu/editor/): draw and test a stadium in the browser, then export the `.hbs` file.
