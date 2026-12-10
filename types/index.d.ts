/** Context fill in percent, 0 to 100, in steps of 5. */
export type Fill = number

declare module 'claude-code' {
  interface PluginState {
    'cozy-christmas': { percent: Fill }
  }
}
