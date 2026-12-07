(() => {
  var __defProp = Object.defineProperty;
  var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
  var __publicField = (obj, key, value) => __defNormalProp(obj, typeof key !== "symbol" ? key + "" : key, value);

  // src/state.ts
  var TICKS_PER_SECOND = 60;
  var ticksFor = (ms) => Math.max(1, Math.round(ms * TICKS_PER_SECOND / 1e3));
  var PlayerAugmented = class {
    constructor(id, name, team) {
      __publicField(this, "id");
      __publicField(this, "name");
      __publicField(this, "team");
      __publicField(this, "foulsMeter", 0);
      // oltre 1 giallo, oltre 2 rosso
      __publicField(this, "cardsAnnounced", 0);
      __publicField(this, "sliding", false);
      __publicField(this, "activation", 0);
      __publicField(this, "slowdown", 0);
      __publicField(this, "slowdownUntil", 0);
      // tick
      __publicField(this, "cooldownUntil", 0);
      // tick
      __publicField(this, "fouledAt", { x: 0, y: 0 });
      __publicField(this, "canCallFoulUntil", 0);
      // tick
      __publicField(this, "afk", false);
      __publicField(this, "afkCounter", 0);
      this.id = id;
      this.name = name;
      this.team = team;
    }
  };
  var gameCounter = 0;
  var newGame = () => {
    gameCounter += 1;
    return {
      id: gameCounter,
      inPlay: true,
      animation: false,
      eventCounter: 0,
      lastTouch: null,
      previousTouch: null,
      lastKick: null,
      ballRotation: { x: 0, y: 0, power: 0 },
      positionsDuringPass: [],
      skipOffsideCheck: false,
      rotateNextKick: false,
      boostCount: 0,
      restartSpot: null
    };
  };
  var S = {
    tick: 0,
    game: null,
    players: []
  };
  var toAug = (p) => {
    const found = S.players.find((pp) => pp.id === p.id);
    if (found) return found;
    const added = new PlayerAugmented(p.id, p.name ?? "", p.team ?? 0);
    S.players.push(added);
    return added;
  };
  var jobs = [];
  var step = (job) => {
    const r = job.gen.next();
    if (r.done) {
      job.done = true;
    } else {
      job.wake = S.tick + Math.max(1, r.value);
    }
  };
  var spawn = (gen) => {
    const job = { wake: S.tick, gen, done: false };
    jobs.push(job);
    step(job);
    return job;
  };
  var later = (ms, fn) => {
    spawn(
      (function* () {
        yield ticksFor(ms);
        fn();
      })()
    );
  };
  var advance = () => {
    S.tick += 1;
    const due = jobs.filter((j2) => !j2.done && j2.wake <= S.tick);
    for (const job of due) {
      if (!job.done) step(job);
    }
    jobs = jobs.filter((j2) => !j2.done);
  };
  var seed = 24301;
  var random = () => {
    seed = seed + 1831565813 | 0;
    let t = seed;
    t = Math.imul(t ^ t >>> 15, t | 1);
    t ^= t + Math.imul(t ^ t >>> 7, t | 61);
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
  var setAvatar = (_id, _avatar) => {
  };

  // src/message.ts
  var sendMessage = (msg, playerId) => {
    if (playerId !== void 0) {
      room.sendAnnouncement(`[DM] ${msg}`, playerId, 14077659, "small", 2);
    } else {
      room.sendAnnouncement(`[Server] ${msg}`, void 0, 14077659, "small", 0);
    }
  };

  // src/version.ts
  var version = "1.3.7-rustball-phase1 (ported from jakjus/jjrs 21/12/2025)";

  // src/command.ts
  var isCommand = (msg) => msg.trim().startsWith("!");
  var setAfk = (p) => {
    p.afk = true;
    room.setPlayerTeam(p.id, 0);
    sendMessage("You are now AFK.", p.id);
  };
  var setBack = (p) => {
    if (!p.afk) {
      sendMessage("You are ALREADY back.", p.id);
      return;
    }
    p.afk = false;
    sendMessage("You are BACK. Pick a team to play.", p.id);
  };
  var commands = {
    afk: setAfk,
    back: setBack,
    discord: (p) => sendMessage("Discord: discord.gg/zupRtBMUjb", p.id),
    dc: (p) => sendMessage("Discord: discord.gg/zupRtBMUjb", p.id),
    help: (p) => sendMessage(`JJRS. Commands: ${Object.keys(commands).map((k) => "!" + k).join(", ")}`, p.id),
    script: (p) => sendMessage("JJRS is Open Source. Full Script: github.com/jakjus/jjrs", p.id),
    version: (p) => sendMessage(`JJRS v${version}. Full Script: github.com/jakjus/jjrs`, p.id)
  };
  var handleCommand = (id, msg) => {
    const p = toAug({ id });
    const parts = msg.trim().slice(1).split(" ");
    const handler = commands[parts[0]];
    if (handler) handler(p);
    else sendMessage("Command not found.", p.id);
  };

  // src/settings.ts
  var mapBounds = { x: 1150, y: 610 };
  var goals = { y: 124 };
  var box = { x: 840, y: 320 };
  var penaltyPoint = { x: 935, y: 0 };
  var defaults = {
    invMass: 0.4,
    ballInvMass: 1.235,
    ballRadius: 7.6,
    playerRadius: 14,
    kickingDamping: 0.9649
  };
  var colors = {
    white: 16777215,
    red: 14712174,
    blue: 7249632,
    powerball: 16106124
  };
  var secondBallId = 24;
  var thirdBallId = 25;
  var offsideDiscs = { red: [26, 27], blue: [28, 29] };

  // src/foul.ts
  var isPenalty = (victim) => {
    const positiveX = Math.abs(victim.fouledAt.x);
    const isYInRange = Math.abs(victim.fouledAt.y) <= box.y;
    const boxSide = victim.team === 1 ? 1 : -1;
    const isInBox = positiveX >= box.x && positiveX <= mapBounds.x && Math.sign(victim.fouledAt.x) === boxSide;
    return isYInRange && isInBox;
  };
  var checkFoul = () => {
    room.getPlayerList().filter((p) => p.team !== 0 && toAug(p).sliding).forEach((p) => {
      const ballPos = room.getBallPosition();
      const distToBall = Math.sqrt((p.position.x - ballPos.x) ** 2 + (p.position.y - ballPos.y) ** 2);
      if (distToBall < defaults.playerRadius + defaults.ballRadius + 0.1) {
        toAug(p).sliding = false;
        return;
      }
      const enemyTeam = p.team === 1 ? 2 : 1;
      room.getPlayerList().filter((pp) => pp.team === enemyTeam).forEach((enemy) => {
        const dist = Math.sqrt(
          (p.position.x - enemy.position.x) ** 2 + (p.position.y - enemy.position.y) ** 2
        );
        if (dist < defaults.playerRadius * 2 + 0.1) {
          handleSlide(toAug(p), toAug(enemy));
        }
      });
    });
  };
  var handleSlide = (slider, victim) => {
    if (victim.slowdown) return;
    slider.sliding = false;
    const sliderProps = room.getPlayerDiscProperties(slider.id);
    const victimProps = room.getPlayerDiscProperties(victim.id);
    const ballPos = room.getBallPosition();
    const sliderPos = room.getPlayer(slider.id).position;
    const ballDist = Math.sqrt((sliderPos.x - ballPos.x) ** 2 + (sliderPos.y - ballPos.y) ** 2);
    let cardsFactor = 0.7;
    if (ballDist > 300) {
      cardsFactor += 1;
      sendMessage(`Flagrant foul by ${slider.name}.`);
    }
    victim.fouledAt = { x: victimProps.x, y: victimProps.y };
    if (isPenalty(victim)) cardsFactor += 0.3;
    const power = Math.max(Math.sqrt(sliderProps.xspeed ** 2 + sliderProps.yspeed ** 2) * 0.6, 0.7);
    const slowdown = power > 2.9 ? 0.045 * power : 0.032 * power;
    setAvatar(victim.id, power > 2.7 ? "\u274C" : "\u{1FA79}");
    victim.slowdown = slowdown;
    victim.slowdownUntil = S.tick + ticksFor(1e3 * (5 ** power * (0.5 + 0.5 * random() * random())));
    victim.canCallFoulUntil = S.tick + ticksFor(4e3);
    sendMessage("You have been fouled. You can call foul by holding X in the next 4 seconds.", victim.id);
    slider.foulsMeter += 0.7 * power * cardsFactor * (random() * 0.2 + 0.9);
  };
  var announceCards = (_game) => {
    S.players.filter((p) => p.team !== 0).forEach((p) => {
      if (p.foulsMeter > p.cardsAnnounced) {
        if (p.foulsMeter > 1 && p.foulsMeter < 2) {
          setAvatar(p.id, "\u{1F7E8}");
          sendMessage("\u{1F7E8} Yellow card for " + p.name);
        } else if (p.foulsMeter >= 2) {
          setAvatar(p.id, "\u{1F7E5}");
          room.setPlayerTeam(p.id, 0);
          sendMessage("\u{1F7E5} Red card for " + p.name);
        }
        p.cardsAnnounced = p.foulsMeter;
      }
    });
  };

  // src/utils.ts
  var blendColorsInt = (color1, color2, percentage) => {
    percentage = Math.min(100, Math.max(0, percentage));
    const r1 = color1 >> 16 & 255;
    const g1 = color1 >> 8 & 255;
    const b1 = color1 & 255;
    const r2 = color2 >> 16 & 255;
    const g2 = color2 >> 8 & 255;
    const b2 = color2 & 255;
    const blend = (c1, c2) => Math.round(c1 + (c2 - c1) * (percentage / 100));
    return blend(r1, r2) << 16 | blend(g1, g2) << 8 | blend(b1, b2);
  };

  // src/teamplayBoost.ts
  var boostToCoef = (game) => (1 / (1 + Math.E ** -(game.boostCount * 0.4)) - 0.5) * 2;
  var boostToColor = (game, team) => blendColorsInt(16777215, team === 1 ? 13697024 : 458961, boostToCoef(game) * 100);
  var setBallInvMassAndColor = (game, team) => {
    room.setDiscProperties(0, {
      color: boostToColor(game, team),
      invMass: defaults.ballInvMass + boostToCoef(game) * 1.45
    });
  };
  var teamplayBoost = (game, p) => {
    if (!game.lastKick || game.lastKick.team === p.team) {
      game.boostCount += 1;
      const team = p.team === 1 ? "Red" : "Blue";
      const teamEmoji = p.team === 1 ? "\u{1F534}" : "\u{1F535}";
      if (game.boostCount >= 3) {
        sendMessage(`\u{1F44F}  ${teamEmoji}: ${game.boostCount} passes. (${p.name})`);
      }
      if (game.boostCount === 5) {
        sendMessage(`\u{1F525}   ${team} team has set the ball on FIRE.`);
      } else if (game.boostCount === 8) {
        sendMessage(`\u{1F525}\u{1F525}\u{1F525}    ${team} team is INSANE!`);
      } else if (game.boostCount > 10) {
        sendMessage(`\u{1F680}\u{1F680}\u{1F680}    ${team} team is GODLIKE!`);
      }
    } else {
      game.boostCount = 0;
    }
    game.lastKick = { id: p.id, team: p.team, name: p.name };
    setBallInvMassAndColor(game, p.team);
  };
  var resetTeamplayBoost = (game) => {
    game.ballRotation = { x: 0, y: 0, power: 0 };
    game.boostCount = 0;
    setBallInvMassAndColor(game);
  };

  // src/out.ts
  var teamName = (team) => team === 1 ? "Red" : "Blue";
  var announceRestart = (text) => {
    if (typeof room.playSound === "function") room.playSound("whistle");
    sendMessage(text);
  };
  var RESTART_PATIENCE = 140;
  function* blink(game, savedEventCounter, forTeam) {
    for (let i2 = 0; i2 < RESTART_PATIENCE; i2++) {
      if (!room.getScores()) return;
      if (game.inPlay || savedEventCounter !== game.eventCounter) return true;
      const blinkColor = forTeam === 1 ? colors.red : colors.blue;
      if (i2 > RESTART_PATIENCE - 25) {
        if (Math.floor(i2 / 2) % 2 === 0) {
          room.setDiscProperties(0, { color: blinkColor });
        } else {
          room.setDiscProperties(0, { color: colors.white });
        }
      }
      yield ticksFor(100);
    }
  }
  var handleBallOutOfBounds = (game) => {
    if (!game.inPlay || game.animation) return;
    const ball = room.getDiscProperties(0);
    const lastTouchTeamId = game.lastTouch?.byPlayer.team;
    if (Math.abs(ball.x) > mapBounds.x && Math.abs(ball.y) > goals.y) {
      spawn(throwFakeBall(ball));
      if (ball.x < 0) {
        if (lastTouchTeamId === 1) spawn(cornerKick(game, 2, ball));
        else if (lastTouchTeamId === 2) spawn(goalKick(game, 1, ball));
      } else {
        if (lastTouchTeamId === 1) spawn(goalKick(game, 2, ball));
        else if (lastTouchTeamId === 2) spawn(cornerKick(game, 1, ball));
      }
    } else if (Math.abs(ball.y) > mapBounds.y && Math.abs(ball.x) < mapBounds.x) {
      spawn(throwFakeBall(ball));
      spawn(throwIn(game, lastTouchTeamId === 1 ? 2 : 1, ball));
    }
  };
  function* cornerKick(game, forTeam, pos) {
    announceCards(game);
    announceRestart(`Corner kick for ${teamName(forTeam)}.`);
    game.eventCounter += 1;
    const savedEventCounter = game.eventCounter;
    spawn(
      throwRealBall(
        game,
        forTeam,
        { x: Math.sign(pos.x) * (mapBounds.x - 10), y: (mapBounds.y - 20) * Math.sign(pos.y) },
        savedEventCounter
      )
    );
    const blockerId = forTeam === 1 ? 2 : 1;
    const notBlockerId = forTeam === 1 ? 1 : 2;
    room.setDiscProperties(blockerId, {
      x: (mapBounds.x + 60) * Math.sign(pos.x),
      y: (mapBounds.y + 60) * Math.sign(pos.y),
      radius: 420
    });
    room.setDiscProperties(notBlockerId, { x: 500, y: 1200 });
    room.getPlayerList().filter((p) => p.team !== 0).forEach((p) => room.setPlayerDiscProperties(p.id, { invMass: 1e6 }));
    game.rotateNextKick = true;
    const r = yield* blink(game, savedEventCounter, forTeam);
    if (r) return;
    clearCornerBlocks();
  }
  function* goalKick(game, forTeam, pos) {
    announceCards(game);
    announceRestart(`Goal kick for ${teamName(forTeam)}.`);
    game.eventCounter += 1;
    const savedEventCounter = game.eventCounter;
    spawn(throwRealBall(game, forTeam, { x: Math.sign(pos.x) * (mapBounds.x - 80), y: 0 }, savedEventCounter));
    room.getPlayerList().filter((p) => p.team !== 0).forEach((p) => {
      room.setPlayerDiscProperties(p.id, { invMass: 1e6 });
      if (p.team !== forTeam) {
        room.setPlayerDiscProperties(p.id, {
          cGroup: room.CollisionFlags.red | room.CollisionFlags.blue | room.CollisionFlags.c0
        });
        if (Math.sign(pos.x) * p.position.x > 830 && p.position.y > -330 && p.position.y < 330) {
          room.setPlayerDiscProperties(p.id, { x: Math.sign(pos.x) * 825 });
        }
      }
    });
    game.rotateNextKick = true;
    const r = yield* blink(game, savedEventCounter, forTeam);
    if (r) return;
    clearGoalKickBlocks();
  }
  function* throwIn(game, forTeam, pos) {
    announceCards(game);
    announceRestart(`Throw-in for ${teamName(forTeam)}.`);
    const currentGameId = game.id;
    game.eventCounter += 1;
    game.skipOffsideCheck = true;
    const savedEventCounter = game.eventCounter;
    spawn(throwRealBall(game, forTeam, { x: pos.x, y: Math.sign(pos.y) * mapBounds.y }, savedEventCounter));
    if (forTeam === 1) {
      if (pos.y < 0) {
        room.setDiscProperties(17, { x: 1149 });
        room.setDiscProperties(19, { x: -1149 });
      } else {
        room.setDiscProperties(21, { x: 1149 });
        room.setDiscProperties(23, { x: -1149 });
      }
    } else {
      if (pos.y < 0) {
        room.setDiscProperties(19, { x: 1149 });
        room.setDiscProperties(17, { x: -1149 });
      } else {
        room.setDiscProperties(23, { x: 1149 });
        room.setDiscProperties(21, { x: -1149 });
      }
    }
    room.getPlayerList().filter((p) => p.team !== 0).forEach((p) => {
      if (!room.getScores()) return;
      room.setPlayerDiscProperties(p.id, { invMass: 1e6 });
      const defCf = p.team === 1 ? room.CollisionFlags.red : room.CollisionFlags.blue;
      if (p.team === forTeam) {
        room.setPlayerDiscProperties(p.id, { cGroup: defCf });
      } else {
        room.setPlayerDiscProperties(p.id, {
          cGroup: room.CollisionFlags.red | room.CollisionFlags.blue | room.CollisionFlags.c1
        });
        if (p.position.y < -450 && pos.y < 0) {
          room.setPlayerDiscProperties(p.id, { y: -440 });
        } else if (p.position.y > 450 && pos.y > 0) {
          room.setPlayerDiscProperties(p.id, { y: 440 });
        }
      }
    });
    const r = yield* blink(game, savedEventCounter, forTeam);
    if (r) return;
    if (!room.getScores()) return;
    if (game.id !== currentGameId || game.eventCounter !== savedEventCounter) return;
    const newForTeam = forTeam === 1 ? 2 : 1;
    sendMessage("Time's up!");
    game.animation = true;
    spawn(throwIn(game, newForTeam, pos));
  }
  function* freeKick(game, forTeam, pos) {
    announceCards(game);
    announceRestart(`Free kick for ${teamName(forTeam)}.`);
    room.pauseGame(true);
    room.pauseGame(false);
    game.eventCounter += 1;
    const savedEventCounter = game.eventCounter;
    spawn(throwRealBall(game, forTeam, pos, savedEventCounter));
    const blockerId = forTeam === 1 ? 2 : 1;
    const notBlockerId = forTeam === 1 ? 1 : 2;
    const defMoveDirection = forTeam === 1 ? 1 : -1;
    room.getPlayerList().filter((p) => p.team !== forTeam && p.team !== 0).forEach((p) => {
      room.setPlayerDiscProperties(p.id, { x: pos.x + defMoveDirection * (random() * 200 + 50) });
    });
    room.setDiscProperties(blockerId, { ...pos, radius: 220 });
    room.setDiscProperties(notBlockerId, { x: 500, y: 1200 });
    room.getPlayerList().filter((p) => p.team !== 0).forEach((p) => room.setPlayerDiscProperties(p.id, { invMass: 1e6 }));
    yield ticksFor(100);
    game.rotateNextKick = true;
    const r = yield* blink(game, savedEventCounter, forTeam);
    if (r) return;
    clearCornerBlocks();
  }
  var handleBallInPlay = (game) => {
    if (game.animation) return;
    const props = room.getDiscProperties(0);
    if (Math.abs(props.xspeed) > 0.1 || Math.abs(props.yspeed) > 0.1) {
      if (game.restartSpot && (Math.abs(props.x) > mapBounds.x || Math.abs(props.y) > mapBounds.y)) {
        room.setDiscProperties(0, { x: game.restartSpot.x, y: game.restartSpot.y, xspeed: 0, yspeed: 0 });
        return;
      }
      game.restartSpot = null;
      game.inPlay = true;
      room.getPlayerList().forEach((p) => room.setPlayerDiscProperties(p.id, { invMass: defaults.invMass }));
      clearThrowInBlocks();
      clearCornerBlocks();
      clearGoalKickBlocks();
    }
  };
  var clearThrowInBlocks = () => {
    room.getPlayerList().filter((p) => p.team !== 0).forEach((p) => {
      if (p.team === 1) room.setPlayerDiscProperties(p.id, { cGroup: room.CollisionFlags.red });
      else if (p.team === 2) room.setPlayerDiscProperties(p.id, { cGroup: room.CollisionFlags.blue });
    });
    room.setDiscProperties(17, { x: -1149 });
    room.setDiscProperties(19, { x: -1149 });
    room.setDiscProperties(21, { x: -1149 });
    room.setDiscProperties(23, { x: -1149 });
  };
  var clearCornerBlocks = () => {
    room.setDiscProperties(1, { x: -400, y: 1600 });
    room.setDiscProperties(2, { x: 400, y: 1600 });
  };
  var clearGoalKickBlocks = () => {
    room.getPlayerList().filter((p) => p.team !== 0).forEach((p) => {
      if (p.team === 1) room.setPlayerDiscProperties(p.id, { cGroup: room.CollisionFlags.red });
      else if (p.team === 2) room.setPlayerDiscProperties(p.id, { cGroup: room.CollisionFlags.blue });
    });
  };
  function* throwFakeBall(ball) {
    let oldRadius = ball.radius;
    room.setDiscProperties(secondBallId, {
      x: ball.x + ball.xspeed,
      y: ball.y + ball.yspeed,
      xspeed: ball.xspeed,
      yspeed: ball.yspeed,
      radius: oldRadius
    });
    for (let i2 = 0; i2 < 100; i2++) {
      if (!room.getScores()) return;
      room.setDiscProperties(secondBallId, { radius: oldRadius });
      if (i2 > 40) {
        if (oldRadius < 0.4) {
          room.setDiscProperties(secondBallId, { radius: 0 });
          return;
        }
        oldRadius -= 0.4;
      }
      yield ticksFor(30);
    }
  }
  function* throwRealBall(game, forTeam, toPos, evCounter) {
    if (game.eventCounter !== evCounter) return;
    game.animation = true;
    game.inPlay = false;
    room.getPlayerList().filter((p) => p.team !== 0).forEach((p) => {
      toAug(p).activation = 0;
    });
    resetTeamplayBoost(game);
    const xPushOutOfSight = Math.abs(toPos.x) > mapBounds.x - 5 ? Math.sign(toPos.x) * (mapBounds.x + 250) : toPos.x;
    const yPushOutOfSight = Math.abs(toPos.y) > mapBounds.y - 5 ? Math.sign(toPos.y) * (mapBounds.y + 250) : toPos.y;
    game.ballRotation.power = 0;
    room.setDiscProperties(0, {
      radius: 0,
      xspeed: 0,
      yspeed: 0,
      cMask: 0,
      cGroup: room.CollisionFlags.c0,
      xgravity: 0,
      ygravity: 0,
      x: xPushOutOfSight,
      y: yPushOutOfSight,
      invMass: 1e-5
    });
    const xx = Math.sign(Math.max(Math.abs(toPos.x) + 1 - mapBounds.x, 0) * Math.sign(toPos.x));
    const yy = Math.sign(Math.max(Math.abs(toPos.y) + 1 - mapBounds.y, 0) * Math.sign(toPos.y));
    const angleOffset = Math.atan2(yy, xx);
    const dist = 140;
    const throwStrength = 0.02;
    const spread = Math.PI / 2;
    const angle = (Math.PI - spread) / 2 + random() * spread + angleOffset;
    const throwFromX = Math.sin(angle) * dist + toPos.x;
    const throwFromY = -Math.cos(angle) * dist + toPos.y;
    const throwSpeedX = Math.sin(angle + Math.PI) * dist * throwStrength;
    const throwSpeedY = -Math.cos(angle + Math.PI) * dist * throwStrength;
    room.setDiscProperties(thirdBallId, {
      x: throwFromX,
      y: throwFromY,
      xspeed: throwSpeedX,
      yspeed: throwSpeedY,
      xgravity: -throwSpeedX * 4e-3,
      ygravity: -throwSpeedY * 4e-3
    });
    for (let i2 = 0; i2 < 1e3; i2++) {
      const thirdBall = room.getDiscProperties(thirdBallId);
      if (!thirdBall) return;
      if (game.eventCounter !== evCounter) return;
      const distToDest = Math.sqrt(
        (thirdBall.x + thirdBall.xspeed * 2 - toPos.x) ** 2 + (thirdBall.y + thirdBall.yspeed * 2 - toPos.y) ** 2
      );
      if (distToDest < 1.2) break;
      yield ticksFor(33.333);
    }
    room.setDiscProperties(thirdBallId, { x: 1e3, y: 860, xgravity: 0, ygravity: 0 });
    const toMass = game.rotateNextKick ? defaults.ballInvMass + 0.68 : defaults.ballInvMass;
    room.setDiscProperties(0, {
      x: toPos.x,
      y: toPos.y,
      xgravity: 0,
      ygravity: 0,
      radius: defaults.ballRadius,
      cMask: room.CollisionFlags.all,
      cGroup: room.CollisionFlags.ball | room.CollisionFlags.kick | room.CollisionFlags.score,
      invMass: defaults.ballInvMass
    });
    game.animation = false;
    game.restartSpot = { x: toPos.x, y: toPos.y };
    yield ticksFor(1e3);
    if (evCounter === game.eventCounter && !game.inPlay) {
      room.setDiscProperties(0, { invMass: toMass });
      if (toMass !== defaults.ballInvMass) room.setDiscProperties(0, { color: colors.powerball });
    }
  }
  function* penalty(game, forTeam, fouledAt) {
    const pos = { x: Math.sign(fouledAt.x) * penaltyPoint.x, y: penaltyPoint.y };
    announceCards(game);
    announceRestart(`Penalty for ${teamName(forTeam)}!`);
    const oppTeam = forTeam === 1 ? 2 : 1;
    const shooter = room.getPlayerList().filter((p) => p.team === forTeam)[0];
    const gk = room.getPlayerList().filter((p) => p.team === oppTeam && toAug(p).foulsMeter < 2)[0];
    game.eventCounter += 1;
    const savedEventCounter = game.eventCounter;
    spawn(throwRealBall(game, forTeam, pos, savedEventCounter));
    room.getPlayerList().filter((p) => p.team !== 0).forEach((p) => room.setPlayerDiscProperties(p.id, { invMass: 1e6, xspeed: 0, yspeed: 0 }));
    room.pauseGame(true);
    room.pauseGame(false);
    room.getPlayerList().filter((p) => p.team !== 0 && p.id !== gk?.id && p.id !== shooter?.id).forEach((p) => {
      room.setPlayerDiscProperties(p.id, {
        cGroup: room.CollisionFlags.red | room.CollisionFlags.blue | room.CollisionFlags.c0
      });
      if (Math.sign(pos.x) * p.position.x > 830 && p.position.y > -330 && p.position.y < 330) {
        room.setPlayerDiscProperties(p.id, { x: Math.sign(pos.x) * 825 });
      }
    });
    if (shooter) {
      room.setPlayerDiscProperties(shooter.id, { x: pos.x - Math.sign(pos.x) * 10, y: pos.y });
    }
    if (gk) {
      const defCf = gk.team === 1 ? room.CollisionFlags.red : room.CollisionFlags.blue;
      room.setPlayerDiscProperties(gk.id, {
        x: (mapBounds.x + 15) * Math.sign(pos.x),
        y: pos.y,
        cGroup: defCf | room.CollisionFlags.c2
      });
    }
    yield ticksFor(100);
    game.rotateNextKick = true;
    const r = yield* blink(game, savedEventCounter, forTeam);
    if (r) return;
    clearGoalKickBlocks();
  }

  // src/superpower.ts
  var checkAllX = (game) => {
    S.players.filter((p) => p.team !== 0).forEach((pp) => {
      const props = room.getPlayerDiscProperties(pp.id);
      if (!props) return;
      if (props.damping === defaults.kickingDamping) {
        pp.activation += 6;
        if (S.tick < pp.canCallFoulUntil && pp.activation > 20 && Math.abs(pp.fouledAt.x) < mapBounds.x) {
          if (!game.inPlay) return;
          sendMessage(`${pp.name} has called foul.`);
          if (isPenalty(pp)) {
            spawn(penalty(game, pp.team, { ...pp.fouledAt }));
          } else {
            spawn(freeKick(game, pp.team, pp.fouledAt));
          }
          pp.activation = 0;
          pp.canCallFoulUntil = 0;
          return;
        }
        if (pp.slowdown && S.tick > pp.canCallFoulUntil) {
          pp.activation = 0;
          return;
        }
        if (pp.activation > 20 && pp.activation < 60) {
          setAvatar(pp.id, "\u{1F45F}");
        } else if (pp.activation >= 60 && pp.activation < 100) {
          setAvatar(pp.id, "\u{1F4A8}");
        } else if (pp.activation >= 100) {
          setAvatar(pp.id, "");
        }
      } else if (pp.activation > 20 && pp.activation < 60) {
        pp.activation = 0;
        if (!game.inPlay) return;
        slide(game, pp);
      } else if (pp.activation >= 60 && pp.activation < 100) {
        pp.activation = 0;
        if (!game.inPlay) return;
        if (pp.cooldownUntil > S.tick) {
          sendMessage(`Cooldown: ${Math.ceil((pp.cooldownUntil - S.tick) / 60)}s.`, pp.id);
          return;
        }
        sprint(game, pp);
        pp.cooldownUntil = S.tick + ticksFor(18e3);
      } else {
        pp.activation = 0;
      }
    });
  };
  var sprint = (_game, p) => {
    if (p.slowdown) return;
    const props = room.getPlayerDiscProperties(p.id);
    const magnitude = Math.sqrt(props.xspeed ** 2 + props.yspeed ** 2);
    if (magnitude === 0) return;
    const vecX = props.xspeed / magnitude;
    const vecY = props.yspeed / magnitude;
    room.setPlayerDiscProperties(p.id, { xgravity: vecX * 0.08, ygravity: vecY * 0.08 });
    later(1e3, () => room.setPlayerDiscProperties(p.id, { xgravity: 0, ygravity: 0 }));
  };
  function* slide(game, p) {
    if (p.slowdown) return;
    if (game.animation) return;
    const props = room.getPlayerDiscProperties(p.id);
    if (p.cooldownUntil > S.tick) {
      sendMessage(`Cooldown: ${Math.ceil((p.cooldownUntil - S.tick) / 60)}s`, p.id);
      p.activation = 0;
      return;
    }
    room.setPlayerDiscProperties(p.id, {
      xspeed: props.xspeed * 3.4,
      yspeed: props.yspeed * 3.4,
      xgravity: -props.xspeed * 0.026,
      ygravity: -props.yspeed * 0.026
    });
    p.cooldownUntil = S.tick + ticksFor(23e3);
    p.sliding = true;
    yield ticksFor(900);
    p.sliding = false;
    p.slowdown = 0.13;
    p.slowdownUntil = S.tick + ticksFor(3e3);
  }

  // src/offside.ts
  var handleLastTouch = (game, p) => {
    if (game.inPlay) {
      if (game.skipOffsideCheck) {
        game.skipOffsideCheck = false;
      } else {
        spawn(checkOffside(game, p));
      }
    }
    savePositionsOnTouch(game);
    const ballPos = room.getBallPosition();
    if (!game.lastTouch || p.id !== game.lastTouch.byPlayer.id) {
      game.previousTouch = game.lastTouch;
      game.lastTouch = { byPlayer: p, x: ballPos.x, y: ballPos.y };
    }
  };
  var savePositionsOnTouch = (game) => {
    game.positionsDuringPass = room.getPlayerList().filter((p) => p.team !== 0);
  };
  function* checkOffside(game, p) {
    const lt = game.lastTouch;
    const currentGameId = game.id;
    if (!lt) return;
    const kickTeam = lt.byPlayer.team;
    if (kickTeam !== p.team) return;
    if (p.id === lt.byPlayer.id) return;
    const receiverDuringPass = game.positionsDuringPass.find((pp) => pp.id === p.id);
    if (!receiverDuringPass) return;
    const atkDirection = p.team === 1 ? 1 : -1;
    if (atkDirection * receiverDuringPass.position.x < 0) return;
    const enemies = game.positionsDuringPass.filter((pp) => pp.team !== kickTeam);
    const defenders = enemies.filter(
      (pp) => atkDirection * pp.position.x > atkDirection * receiverDuringPass.position.x
    );
    if (enemies.length < 1) return;
    if (defenders.length > 1) return;
    if (!game.inPlay) return;
    if (atkDirection * receiverDuringPass.position.x < atkDirection * lt.x) return;
    if (room.getPlayerList().filter((p2) => p2.team !== 0).length <= 6) {
      sendMessage("\u274C\u{1F6A9} NO OFFSIDE with 6 players or below.");
      return;
    }
    game.inPlay = false;
    game.eventCounter += 1;
    sendMessage("\u{1F6A9} Offside.");
    const osPlace = receiverDuringPass.position;
    const allPosNow = room.getPlayerList().filter((p2) => p2.team !== 0);
    const ballNow = room.getBallPosition();
    game.positionsDuringPass.forEach(
      (p2) => room.setPlayerDiscProperties(p2.id, { x: p2.position.x, y: p2.position.y, xspeed: 0, yspeed: 0 })
    );
    room.setDiscProperties(0, { x: lt.x, y: lt.y, xspeed: 0, yspeed: 0, ygravity: 0, xgravity: 0 });
    let colorOffsideDiscs = offsideDiscs.red;
    let colorLastDefDiscs = offsideDiscs.blue;
    if (lt.byPlayer.team === 2) {
      colorOffsideDiscs = offsideDiscs.blue;
      colorLastDefDiscs = offsideDiscs.red;
    }
    const enemiesWithBall = [...enemies, { id: "ball", position: { x: lt.x, y: lt.y } }];
    const secondOsLine = enemiesWithBall.sort(
      (a, b) => atkDirection * b.position.x - atkDirection * a.position.x
    )[1];
    const secondOsRadius = secondOsLine.id === "ball" ? defaults.ballRadius : defaults.playerRadius;
    room.setDiscProperties(colorOffsideDiscs[0], {
      x: osPlace.x + atkDirection * (defaults.playerRadius + 1),
      y: mapBounds.y + 100
    });
    room.setDiscProperties(colorOffsideDiscs[1], {
      x: osPlace.x + atkDirection * (defaults.playerRadius + 1),
      y: -mapBounds.y - 100
    });
    room.setDiscProperties(colorLastDefDiscs[0], {
      x: secondOsLine.position.x + atkDirection * (secondOsRadius + 1),
      y: mapBounds.y + 100
    });
    room.setDiscProperties(colorLastDefDiscs[1], {
      x: secondOsLine.position.x + atkDirection * (secondOsRadius + 1),
      y: -mapBounds.y - 100
    });
    room.pauseGame(true);
    yield ticksFor(2e3);
    room.pauseGame(false);
    if (!room.getScores() || game.id !== currentGameId) return;
    game.lastTouch = null;
    [...colorOffsideDiscs, ...colorLastDefDiscs].forEach((dId) => {
      room.setDiscProperties(dId, { x: mapBounds.x + 300, y: mapBounds.y + 300 });
    });
    allPosNow.forEach((p2) => room.setPlayerDiscProperties(p2.id, { x: p2.position.x, y: p2.position.y }));
    room.setDiscProperties(0, ballNow);
    const freeKickForTeam = kickTeam === 1 ? 2 : 1;
    spawn(freeKick(game, freeKickForTeam, osPlace));
  }

  // src/slowdown.ts
  var applySlowdown = () => {
    room.getPlayerList().filter((p) => p.team !== 0).forEach((p) => {
      const pAug = toAug(p);
      if (S.tick > pAug.slowdownUntil) {
        if (pAug.slowdown) {
          pAug.slowdown = 0;
          setAvatar(p.id, "");
          room.setPlayerDiscProperties(p.id, { xgravity: 0, ygravity: 0 });
        }
        return;
      }
      const props = room.getPlayerDiscProperties(p.id);
      if (!props || !props.xspeed || !props.yspeed) return;
      room.setPlayerDiscProperties(p.id, {
        xgravity: -props.xspeed * pAug.slowdown,
        ygravity: -props.yspeed * pAug.slowdown
      });
    });
  };

  // src/rotateBall.ts
  var applyRotation = (game, p) => {
    const props = room.getPlayerDiscProperties(p.id);
    if (!props) return;
    const spMagnitude = Math.sqrt(props.xspeed ** 2 + props.yspeed ** 2);
    if (spMagnitude === 0) {
      game.rotateNextKick = false;
      return;
    }
    const vecXsp = props.xspeed / spMagnitude;
    const vecYsp = props.yspeed / spMagnitude;
    game.ballRotation = { x: -vecXsp, y: -vecYsp, power: spMagnitude ** 0.5 * 4 };
    if (game.rotateNextKick) {
      game.ballRotation = { x: -vecXsp, y: -vecYsp, power: spMagnitude ** 0.5 * 11 };
    }
    game.rotateNextKick = false;
  };
  var rotateBall = (game) => {
    if (game.ballRotation.power < 0.02) {
      game.ballRotation.power = 0;
      room.setDiscProperties(0, { xgravity: 0, ygravity: 0 });
      return;
    }
    room.setDiscProperties(0, {
      xgravity: 0.01 * game.ballRotation.x * game.ballRotation.power,
      ygravity: 0.01 * game.ballRotation.y * game.ballRotation.power
    });
    game.ballRotation.power *= 0.735;
  };

  // src/afk.ts
  var j = 0;
  var AFK_DISABLED = false;
  var afk = {
    onTick: () => {
      if (AFK_DISABLED) return;
      j += 6;
      if (j > 60) {
        j = 0;
        S.players.filter((p) => p.team === 1 || p.team === 2).forEach((p) => {
          p.afkCounter += 1;
          if (p.afkCounter === 14) {
            sendMessage("Move! You will be AFK in 5 seconds...", p.id);
          } else if (p.afkCounter > 19) {
            p.afkCounter = 0;
            room.setPlayerTeam(p.id, 0);
            p.afk = true;
          }
        });
      }
    },
    onActivity: (id) => {
      const p = S.players.find((pp) => pp.id === id);
      if (p) p.afkCounter = 0;
    }
  };

  // src/welcome.ts
  var welcomePlayer = (id) => {
    sendMessage(`JJRS
Use "!help" to see all commands.`, id);
    sendMessage("JJRS is Open Source. Full Script: github.com/jakjus/jjrs", id);
    sendMessage(
      `Hold "X" shorter to activate slide. Hold "X" longer to sprint. Passes within team make ball kicks stronger.`,
      id
    );
  };

  // index.ts
  var i = 0;
  var handleBallTouch = () => {
    const game = S.game;
    if (!game) return;
    const ball = room.getDiscProperties(0);
    if (!ball) return;
    for (const p of room.getPlayerList()) {
      const prop = room.getPlayerDiscProperties(p.id);
      if (!prop) continue;
      const dist = Math.sqrt((prop.x - ball.x) ** 2 + (prop.y - ball.y) ** 2);
      if (dist < prop.radius + ball.radius + 0.1) {
        const pAug = toAug(p);
        pAug.sliding = false;
        handleLastTouch(game, pAug);
      }
      if (game.lastKick?.team === p.team || !game.inPlay) continue;
      const distPredicted = Math.sqrt(
        (prop.x + prop.xspeed * 2 - (ball.x + ball.xspeed * 2)) ** 2 + (prop.y + prop.yspeed * 2 - (ball.y + ball.yspeed * 2)) ** 2
      );
      if (distPredicted < prop.radius + ball.radius + 5) {
        game.boostCount = 0;
        game.lastKick = null;
        setBallInvMassAndColor(game);
      }
    }
  };
  room.onGameTick = () => {
    advance();
    const game = S.game;
    if (!game) return;
    i++;
    handleBallTouch();
    if (i > 6) {
      if (game.inPlay) {
        handleBallOutOfBounds(game);
        rotateBall(game);
      } else {
        handleBallInPlay(game);
      }
      applySlowdown();
      afk.onTick();
      checkAllX(game);
      checkFoul();
      i = 0;
    }
  };
  room.onPlayerActivity = (p) => afk.onActivity(p.id);
  room.onPlayerJoin = (p) => {
    if (!S.players.some((pp) => pp.id === p.id)) {
      S.players.push(new PlayerAugmented(p.id, p.name, p.team ?? 0));
    }
    welcomePlayer(p.id);
  };
  room.onPlayerLeave = (p) => {
    S.players = S.players.filter((pp) => pp.id !== p.id);
  };
  room.onPlayerChat = (p, msg) => {
    if (isCommand(msg)) handleCommand(p.id, msg);
  };
  room.onGameStart = () => {
    S.players.forEach((p) => {
      p.slowdownUntil = 0;
      p.foulsMeter = 0;
      p.cardsAnnounced = 0;
      p.activation = 0;
      p.sliding = false;
      p.slowdown = 0;
      p.cooldownUntil = 0;
      p.canCallFoulUntil = 0;
    });
    S.game = newGame();
    clearThrowInBlocks();
  };
  room.onGameStop = () => {
    S.game = null;
  };
  room.onPositionsReset = () => {
    clearThrowInBlocks();
    const game = S.game;
    if (game) {
      game.animation = false;
      room.setDiscProperties(0, { xspeed: 0, yspeed: 0, xgravity: 0, ygravity: 0 });
      game.ballRotation = { x: 0, y: 0, power: 0 };
    }
  };
  room.onPlayerTeamChange = (p) => {
    toAug(p).team = p.team;
  };
  room.onPlayerBallKick = (p) => {
    const game = S.game;
    if (!game) return;
    teamplayBoost(game, p);
    applyRotation(game, p);
    handleLastTouch(game, toAug(p));
  };
  room.onTeamGoal = (team) => {
    const touch = S.game?.lastTouch;
    if (touch?.byPlayer.team === team) {
      sendMessage(`Goal! Player ${touch.byPlayer.name} scored! \u{1F945}`);
      const prev = S.game?.previousTouch;
      if (prev && prev.byPlayer.id !== touch.byPlayer.id && prev.byPlayer.team === touch.byPlayer.team) {
        sendMessage(`Assist by ${prev.byPlayer.name}! \u{1F3AF}`);
      }
    } else if (touch) {
      sendMessage(`Own goal by ${touch.byPlayer.name}! \u{1F631}`);
    }
  };
})();
