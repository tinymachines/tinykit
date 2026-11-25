// Each page's words for its agent page (the kit's sharing engine, E3, kit v0.3.220): the keys in the copy files
// (src/copy, and the kit's own for the pages the kit draws) that the page shows at its default state, a group ending
// in a dot where most of it is shown, else one key. A search or AI crawler reads these words, in its language, at the
// page's own address; kit check opens each page and fails when it shows a word outside its list, or the list names
// one it never shows, so the crawler reads what a person reads. Made from `KIT_WORDS=1 kit check` (out/words.json);
// a page whose words follow live data (the mesh: a message that arrives brings its "from ... to ..." line) takes its
// whole group, so a run that shows one more word still passes.
export const WORDS: Record<string, string[]> = {
  "/": [
    "home.", "kit.chip.", "kit.read.faster", "kit.read.group", "kit.read.howFast", "kit.read.label",
    "kit.read.slower", "kit.read.usual"
  ],
  "/zoo": [
    "kit.ago.", "kit.account.signInFirst.body", "kit.account.signInFirst.button",
    "kit.app.install.button", "kit.app.install.home", "kit.app.install.lede", "kit.app.install.other",
    "kit.app.install.title", "kit.chip.opensIn", "kit.conn.connecting", "kit.conn.live", "kit.conn.offline",
    "kit.conn.unreachable", "kit.files.shelf.anyone", "kit.files.shelf.backup", "kit.files.shelf.backupNote",
    "kit.files.shelf.heading", "kit.files.shelf.mayClear", "kit.files.shelf.restore", "kit.files.shelf.using",
    "kit.macros.set", "kit.macros.setLabel", "kit.macros.slotUnset", "kit.notebook.kind.", "kit.notebook.pick",
    "kit.notebook.size", "kit.pad.none", "kit.read.faster", "kit.read.group", "kit.read.howFast", "kit.read.slower",
    "kit.read.usual", "kit.share.button", "kit.theme.names.", "kit.w.dial.value", "kit.w.feynman.amplitude",
    "kit.w.feynman.amplitudeNote", "kit.w.feynman.broken", "kit.w.feynman.picture", "kit.w.feynman.tree",
    "kit.w.feynman.vertices", "kit.w.pick.camera", "kit.w.pick.drop", "kit.w.scrub.span", "kit.w.scrub.time",
    "kit.wait.looking", "kit.wait.readAfter", "kit.wait.readBefore", "kit.zoo.agree.", "kit.zoo.appPlate.",
    "kit.zoo.bars.", "kit.zoo.bench", "kit.zoo.binbars.", "kit.zoo.bioMark.", "kit.zoo.busy.", "kit.zoo.busyFace.",
    "kit.zoo.buttons.", "kit.zoo.buttonsLink", "kit.zoo.cards.", "kit.zoo.chips.", "kit.zoo.clock.", "kit.zoo.code.",
    "kit.zoo.confirm.note", "kit.zoo.confirm.open", "kit.zoo.confirm.title", "kit.zoo.confirm.used",
    "kit.zoo.connection.", "kit.zoo.controlsRow.", "kit.zoo.cover.", "kit.zoo.dataTable.", "kit.zoo.detail.",
    "kit.zoo.dictate.", "kit.zoo.doors.", "kit.zoo.fields.", "kit.zoo.filters.", "kit.zoo.fold.", "kit.zoo.footer.",
    "kit.zoo.frameNote", "kit.zoo.grid.", "kit.zoo.handTo.", "kit.zoo.hbars.", "kit.zoo.header.",
    "kit.zoo.health.answering", "kit.zoo.health.apiTitle", "kit.zoo.health.asking", "kit.zoo.health.kept",
    "kit.zoo.health.note", "kit.zoo.health.online", "kit.zoo.health.small", "kit.zoo.health.title",
    "kit.zoo.health.used", "kit.zoo.heat.", "kit.zoo.hero.", "kit.zoo.ink.", "kit.zoo.install.", "kit.zoo.io.note",
    "kit.zoo.io.progress", "kit.zoo.io.readSlowly", "kit.zoo.io.save", "kit.zoo.io.three", "kit.zoo.io.title",
    "kit.zoo.io.used", "kit.zoo.job.note", "kit.zoo.job.run.", "kit.zoo.job.title", "kit.zoo.job.used",
    "kit.zoo.kicker.", "kit.zoo.kv.", "kit.zoo.lede.", "kit.zoo.legend.", "kit.zoo.lines.", "kit.zoo.linksLink",
    "kit.zoo.macros.", "kit.zoo.mag.", "kit.zoo.markdown.", "kit.zoo.markup", "kit.zoo.meter.", "kit.zoo.notebook.",
    "kit.zoo.notice.", "kit.zoo.pad.", "kit.zoo.pageKicker", "kit.zoo.pageWindow.", "kit.zoo.pair.",
    "kit.zoo.panels.", "kit.zoo.param.", "kit.zoo.params.", "kit.zoo.parts.", "kit.zoo.partsBar.", "kit.zoo.phone.",
    "kit.zoo.pickRecords.", "kit.zoo.picture.cut", "kit.zoo.picture.drawing", "kit.zoo.picture.hide",
    "kit.zoo.picture.note", "kit.zoo.picture.size", "kit.zoo.picture.title", "kit.zoo.picture.used",
    "kit.zoo.picture.which", "kit.zoo.pills.", "kit.zoo.pixels.", "kit.zoo.plan.", "kit.zoo.poster.",
    "kit.zoo.provenanceBlock.", "kit.zoo.read.fail", "kit.zoo.read.front", "kit.zoo.read.note", "kit.zoo.read.title",
    "kit.zoo.read.used", "kit.zoo.readAloud.", "kit.zoo.screens", "kit.zoo.sections.", "kit.zoo.sectionsLabel",
    "kit.zoo.seg.", "kit.zoo.share.", "kit.zoo.shareFiles.button", "kit.zoo.shareFiles.note",
    "kit.zoo.shareFiles.title", "kit.zoo.shareFiles.used", "kit.zoo.sheet.", "kit.zoo.shelf.afterDelete",
    "kit.zoo.shelf.empty", "kit.zoo.shelf.keepOne", "kit.zoo.shelf.keepPicture", "kit.zoo.shelf.keepThree",
    "kit.zoo.shelf.note", "kit.zoo.shelf.pretend", "kit.zoo.shelf.sample", "kit.zoo.shelf.samples",
    "kit.zoo.shelf.six", "kit.zoo.shelf.title", "kit.zoo.shelf.tooMany", "kit.zoo.shelf.used",
    "kit.zoo.signInFirst.", "kit.zoo.since.", "kit.zoo.sourceMarks.", "kit.zoo.spark.", "kit.zoo.split.",
    "kit.zoo.src.", "kit.zoo.srcChip.", "kit.zoo.stat.", "kit.zoo.stats.", "kit.zoo.status.", "kit.zoo.statusTags.",
    "kit.zoo.steps.count", "kit.zoo.steps.countHint", "kit.zoo.steps.doneTitle", "kit.zoo.steps.keepLede",
    "kit.zoo.steps.keepTitle", "kit.zoo.steps.leaves", "kit.zoo.steps.make", "kit.zoo.steps.making",
    "kit.zoo.steps.map", "kit.zoo.steps.mapHint", "kit.zoo.steps.note", "kit.zoo.steps.read",
    "kit.zoo.steps.readHint", "kit.zoo.steps.title", "kit.zoo.steps.used", "kit.zoo.steps.whatLabel",
    "kit.zoo.steps.whatLede", "kit.zoo.steps.whatTitle", "kit.zoo.street.", "kit.zoo.table.", "kit.zoo.themePage",
    "kit.zoo.title", "kit.zoo.toast.", "kit.zoo.toggle.", "kit.zoo.tokens.", "kit.zoo.toneTags.",
    "kit.zoo.track.has", "kit.zoo.track.label", "kit.zoo.track.network", "kit.zoo.track.note", "kit.zoo.track.path",
    "kit.zoo.track.record", "kit.zoo.track.title", "kit.zoo.track.used", "kit.zoo.transcript.",
    "kit.zoo.transcriptHour.build", "kit.zoo.transcriptHour.note", "kit.zoo.transcriptHour.title",
    "kit.zoo.transcriptHour.used", "kit.zoo.tray.note", "kit.zoo.tray.open", "kit.zoo.tray.title",
    "kit.zoo.tray.used", "kit.zoo.turn.", "kit.zoo.typeahead.", "kit.zoo.units.", "kit.zoo.useApi.",
    "kit.zoo.usedOn", "kit.zoo.well.", "kit.zoo.window.", "kit.zoo.wordDiff.", "kit.zoo.work.ask",
    "kit.zoo.work.asking", "kit.zoo.work.fail", "kit.zoo.work.note", "kit.zoo.work.title", "kit.zoo.work.trying",
    "kit.zoo.work.used", "kit.zoo.worldMap.", "kit.zoo.wrap.", "zoo."
  ],
  "/zoo/widgets": [
    "kit.w.abbr.e", "kit.w.abbr.n", "kit.w.abbr.s", "kit.w.abbr.w", "kit.w.compass.ask", "kit.w.compass.label",
    "kit.w.compass.said", "kit.w.compass.tap", "kit.w.dir.n", "kit.w.feynman.amplitude",
    "kit.w.feynman.amplitudeNote", "kit.w.feynman.broken", "kit.w.feynman.choose", "kit.w.feynman.p.colour",
    "kit.w.feynman.p.not-allowed", "kit.w.feynman.picture", "kit.w.feynman.starter.", "kit.w.feynman.tree",
    "kit.w.feynman.vertices", "kit.w.hold.how", "kit.w.imu.accel.ask", "kit.w.imu.accel.askNote",
    "kit.w.imu.accel.peak", "kit.w.imu.accel.rest", "kit.w.imu.accel.said", "kit.w.imu.gyro.ask",
    "kit.w.imu.gyro.askNote", "kit.w.imu.gyro.label", "kit.w.imu.gyro.perSecond", "kit.w.imu.gyro.roll",
    "kit.w.imu.gyro.rollHow", "kit.w.imu.gyro.spin", "kit.w.imu.gyro.spinHow", "kit.w.imu.gyro.still",
    "kit.w.imu.gyro.tip", "kit.w.imu.gyro.tipHow", "kit.w.imu.level.ask", "kit.w.imu.level.askNote",
    "kit.w.imu.level.label", "kit.w.imu.level.level", "kit.w.imu.level.levelSaid", "kit.w.pick.camera",
    "kit.w.pick.drop", "kit.w.reader.", "kit.w.ticker.back", "kit.w.ticker.next", "kit.w.ticker.pause",
    "kit.zoo.bench", "kit.zoo.markup", "kit.zoo.status.draft", "kit.zoo.status.shipped", "kit.zoo.usedOn", "zoo."
  ],
  "/zoo/buttons": [
    "kit.deck.", "kit.macros.set", "kit.macros.setLabel", "kit.macros.slotUnset", "kit.share.button",
    "kit.theme.names.", "kit.w.hold.how", "kit.zoo.btnPage.", "kit.zoo.markup", "kit.zoo.status.shipped",
    "kit.zoo.usedOn"
  ],
  "/zoo/melt": [
    "kit.zoo.melt."
  ],
  "/screens": [
    "kit.chip.opensIn"
  ],
  "/sensors": [
    "kit.sensors.alerts", "kit.sensors.cannot", "kit.sensors.cannotBody", "kit.sensors.edit", "kit.sensors.heading",
    "kit.sensors.kicker", "kit.sensors.lede", "kit.sensors.live", "kit.sensors.noAlerts", "kit.sensors.notify",
    "kit.sensors.push", "kit.sensors.shortcuts", "kit.sensors.tickerEmpty", "kit.sensors.tilt", "kit.sensors.title",
    "kit.sensors.turning", "kit.sensors.yours", "kit.w.abbr.e", "kit.w.abbr.n", "kit.w.abbr.s", "kit.w.abbr.w",
    "kit.w.compass.ask", "kit.w.compass.label", "kit.w.compass.said", "kit.w.compass.tap", "kit.w.dir.n",
    "kit.w.imu.accel.ask", "kit.w.imu.accel.askNote", "kit.w.imu.accel.peak", "kit.w.imu.accel.rest",
    "kit.w.imu.accel.said", "kit.w.imu.gyro.ask", "kit.w.imu.gyro.askNote", "kit.w.imu.gyro.label",
    "kit.w.imu.gyro.perSecond", "kit.w.imu.gyro.roll", "kit.w.imu.gyro.rollHow", "kit.w.imu.gyro.spin",
    "kit.w.imu.gyro.spinHow", "kit.w.imu.gyro.still", "kit.w.imu.gyro.tip", "kit.w.imu.gyro.tipHow",
    "kit.w.imu.level.ask", "kit.w.imu.level.askNote", "kit.w.imu.level.label", "kit.w.imu.level.level",
    "kit.w.imu.level.levelSaid", "kit.w.sensors.battery.charging", "kit.w.sensors.battery.title",
    "kit.w.sensors.clock.title", "kit.w.sensors.gps.ready", "kit.w.sensors.gps.title", "kit.w.sensors.light.ready",
    "kit.w.sensors.light.title", "kit.w.sensors.motion.ready", "kit.w.sensors.motion.title",
    "kit.w.sensors.network.mbps", "kit.w.sensors.network.online", "kit.w.sensors.network.rtt",
    "kit.w.sensors.network.title", "kit.w.sensors.nfc.none", "kit.w.sensors.nfc.start", "kit.w.sensors.nfc.title",
    "kit.w.sensors.sound.ready", "kit.w.sensors.sound.title", "kit.w.sensors.start", "kit.w.sensors.state.live",
    "kit.w.sensors.state.none", "kit.w.sensors.state.ready", "kit.w.sensors.state.waiting", "kit.w.sensors.stop",
    "kit.w.sensors.torch.ready", "kit.w.sensors.torch.start", "kit.w.sensors.torch.title",
    "kit.w.sensors.wake.ready", "kit.w.sensors.wake.start", "kit.w.sensors.wake.title", "kit.w.ticker.back",
    "kit.w.ticker.next", "kit.w.ticker.pause"
  ],
  "/look": [
    "kit.look.kicker", "kit.look.lede", "kit.look.measure", "kit.look.measureLede", "kit.look.title",
    "kit.look.useHere", "kit.look.where", "kit.w.abbr.n", "kit.w.dir.n", "kit.w.look.facingUp", "kit.w.look.follow",
    "kit.w.look.full", "kit.w.look.go", "kit.w.look.ground.off", "kit.w.look.groundLabel", "kit.w.look.levelLabel",
    "kit.w.look.levelOff", "kit.w.look.reset", "kit.w.look.stop", "kit.w.look.up", "kit.w.look.view",
    "kit.w.look.zoom", "kit.w.measure.done", "kit.w.measure.drop", "kit.w.measure.go", "kit.w.measure.noXr",
    "kit.w.measure.start", "kit.w.measure.undo"
  ],
  "/scan": [
    "kit.scan.kicker", "kit.scan.lede", "kit.scan.title", "kit.w.scan.go", "kit.w.scan.light", "kit.w.scan.photo",
    "kit.w.scan.stop"
  ],
  "/mesh": [
    "kit.mesh."
  ],
  "/start": [
    "start."
  ],
  "/theme": [
    "kit.theme.auto", "kit.theme.buildFrom", "kit.theme.font.", "kit.theme.keptBrowser", "kit.theme.kicker",
    "kit.theme.lede", "kit.theme.pick", "kit.theme.shareName", "kit.theme.shareThis", "kit.theme.size.lede",
    "kit.theme.size.title", "kit.theme.title", "kit.w.dial.value"
  ],
  "/app": [
    "kit.app.asking", "kit.app.badge.label", "kit.app.badge.working", "kit.app.check.label", "kit.app.check.working",
    "kit.app.feat.", "kit.app.feats", "kit.app.install.button", "kit.app.install.home", "kit.app.install.lede",
    "kit.app.install.other", "kit.app.install.title", "kit.app.installed.no", "kit.app.installed.title",
    "kit.app.keep.label", "kit.app.kept.files", "kit.app.kept.forGood", "kit.app.kept.inbox",
    "kit.app.kept.notPersisted", "kit.app.kept.shared", "kit.app.kept.space", "kit.app.kept.spaceOf",
    "kit.app.kept.spaceUnknown", "kit.app.kept.title", "kit.app.kicker", "kit.app.lede", "kit.app.no",
    "kit.app.title", "kit.app.version.", "kit.app.yes"
  ],
  "/developers": [
    "kit.dev."
  ],
};
