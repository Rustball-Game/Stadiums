# For Headless Bots

These stadiums come with a JavaScript room script for the Rustball Headless Bot (version 3.2.0 or later). You can use them in headless bot rooms. They cannot be selected in the online stadium pickers.

Download both files for the stadium you want to run:

| Stadium | Stadium file | Room script |
| --- | --- | --- |
| JJRS | [jjrs-rs5.hbs](jjrs-rs5.hbs) | [jjrs-rs5.js](jjrs-rs5.js) |

Set `stadium` to the HBS file and `script` to the JavaScript file in the same `[[rooms]]` block in your bot's TOML configuration. For example, if you save both files alongside the TOML file:

```toml
[[rooms]]
name = "JJRS"
stadium = "jjrs-rs5.hbs"
script = "jjrs-rs5.js"
```

Relative paths are resolved from the directory containing the TOML file. See [Third-party notices](../THIRD_PARTY_NOTICES.md) for JJRS attribution and licensing.
