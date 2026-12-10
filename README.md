# Cozy Christmas

![The scene behind a mock Claude Code session: a clear night at 10% context fill, then a blizzard at 95%](assets/demo.gif)

A cozy Christmas scene for Claude Code. Snow falls behind the conversation, and a fireplace with a garland, stockings and candles burns next to a lit Christmas tree. The snow follows the context window: a clear night below 20% context fill, a light snowfall from 20%, and a blizzard when the context is almost full.

## What you see

- **Terminal:** snow across the whole window, a moon at the top right, and a pixel-art tree and fireplace at the lower right. A pile of snow under them grows as the context fills. Text always stays on top.
- **Desktop and mobile apps:** a vector backdrop of a snowy night with the same fireplace and tree, and a dark theme with warm text. A narrow or portrait window shows the fireplace and crops the tree.

The snow level updates at the end of each turn, in steps of 5% of context fill.

## Use

Type `/cozy` to turn the scene off. Type `/cozy` again to turn it on. The choice is saved across sessions.

## Conditions in the terminal

- The scene shows only in the fullscreen layout of Claude Code.
- The scene does not show when reduced motion or a screen reader is on.
- The tree and fireplace need a window of at least 76 columns and 20 rows, and the moon needs 25 rows. The snow has no minimum.

## Notes

The mod reads only the context fill of the session and sends nothing to the network. It saves the on/off choice in the plugin store, and keeps the snow level in the session state.

The scene has no date limit: it stays until you turn it off. The mod sets the session theme when it starts, which replaces the theme of a different mod. `/cozy` off clears the session theme, also when a different mod set that theme.

## Who it is for

Anyone who wants a seasonal scene in Claude Code. It is off by default. To turn it on for yourself:

```
claude plugin marketplace add lundha/cozy-christmas
claude plugin install cozy-christmas@cozy-christmas
```
