// Background world pre-generation that never competes with players.
// Chunky only runs while the server is empty: it pauses as soon as someone joins
// and continues one minute after the last player leaves (and one minute after startup).
// Start or change the task by hand, e.g. `chunky spawn`, `chunky shape circle`,
// `chunky radius 3000`, `chunky start`; this script only pauses and continues it.

const RESUME_DELAY_TICKS = 1200 // 60 s

function onlineCount(server) {
  return server.getPlayerList().getPlayerCount()
}

function resumeIfEmpty(server) {
  server.scheduleInTicks(RESUME_DELAY_TICKS, () => {
    if (onlineCount(server) === 0) server.runCommandSilent('chunky continue')
  })
}

ServerEvents.loaded(event => {
  resumeIfEmpty(event.server)
})

PlayerEvents.loggedIn(event => {
  event.server.runCommandSilent('chunky pause')
})

PlayerEvents.loggedOut(event => {
  // The leaving player is still counted while this event runs.
  if (onlineCount(event.server) <= 1) resumeIfEmpty(event.server)
})
