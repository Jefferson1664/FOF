/* The 7th Citadel, assistant solo hors ligne. Moteur de regles independant du DOM. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.SoloEngine = api;
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this), function () {
  'use strict';

  const VERSION = '1.0.0';
  const HAND_SIZE = 4;
  const MAX_WEIGHT = 10;
  const MAX_HP = 99;
  const SCORE_MIN = 0;
  const SCORE_MAX = 25;
  const SCORE_KEYS = ['influence', 'knowledge', 'production', 'defense'];
  const MODES = ['standard', 'story', 'survival'];

  function clamp(value, min, max) { return Math.max(min, Math.min(max, value)); }
  function int(value, fallback) {
    const n = Number(value);
    return Number.isFinite(n) ? Math.trunc(n) : (fallback || 0);
  }
  function copy(value) { return JSON.parse(JSON.stringify(value)); }
  function defaultRng() { return Math.random(); }

  function shuffled(items, rng) {
    const random = rng || defaultRng;
    const out = items.slice();
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      const tmp = out[i]; out[i] = out[j]; out[j] = tmp;
    }
    return out;
  }

  function createState(character, options, deckIds, rng) {
    if (!character || !character.id) throw new Error('Personnage requis.');
    const opts = options || {};
    const mode = MODES.indexOf(opts.mode) >= 0 ? opts.mode : 'standard';
    const hp = clamp(int(opts.hp, 1), 1, MAX_HP);
    const ids = Array.from(new Set((deckIds || []).filter(function (id) { return typeof id === 'string' && id; })));
    if (!ids.length) throw new Error('Le paquet Action doit contenir au moins une carte.');
    const state = {
      version: 1,
      started: true,
      scenario: String(opts.scenario || 'Scénario solo').trim(),
      mode: mode,
      character: {
        id: character.id,
        group: character.group || character.id,
        name: character.name || character.id,
        variant: int(character.variant, 1),
        code: character.code || '',
        color: character.color || '#c8a24a',
        img: character.img || '',
        maxHand: HAND_SIZE,
        maxWeight: MAX_WEIGHT
      },
      hp: hp,
      unconscious: false,
      defeat: false,
      position: Number.isInteger(opts.position) ? clamp(opts.position, 0, 399) : null,
      deck: shuffled(ids, rng),
      hand: [],
      discard: [],
      blocked: [],
      banished: [],
      banishedPurse: [],
      purse: [],
      past: [],
      citadel: [],
      returned: [],
      unconsciousHand: [],
      pendingBanish: false,
      scores: { influence: 0, knowledge: 0, production: 0, defense: 0 },
      groundshiver: clamp(int(opts.groundshiver, 0), 0, 99),
      sideQuests: [],
      notes: '',
      turn: 1,
      action: null,
      compound: {},
      recovery: null,
      pending: null,
      log: [],
      scenarioSaved: false,
      savedAt: null,
      dialogueOpen: false,
      mandatoryPending: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    SCORE_KEYS.forEach(function (key) { state.scores[key] = clamp(int(opts.scores && opts.scores[key], 0), 0, 25); });
    const startingHand = clamp(int(opts.startingHand, 0), 0, HAND_SIZE);
    if (startingHand > state.deck.length) throw new Error('Paquet trop petit pour la main de départ.');
    state.hand = state.deck.splice(0, startingHand);
    addLog(state, 'Nouvelle partie solo : ' + state.character.name + ', ' + hp + ' PV, paquet de ' + state.deck.length + ' cartes, main de ' + state.hand.length + '.');
    return state;
  }

  function normalizeState(raw) {
    if (!raw || !raw.character || !raw.character.id) return null;
    const s = raw;
    const arrays = ['deck', 'hand', 'discard', 'blocked', 'banished', 'banishedPurse', 'purse', 'past', 'citadel', 'returned', 'unconsciousHand', 'log', 'sideQuests'];
    arrays.forEach(function (key) { if (!Array.isArray(s[key])) s[key] = []; });
    s.version = 1;
    s.started = true;
    s.mode = MODES.indexOf(s.mode) >= 0 ? s.mode : 'standard';
    s.hp = clamp(int(s.hp, 1), 0, MAX_HP);
    s.unconscious = !!s.unconscious || s.hp === 0;
    s.defeat = !!s.defeat;
    s.position = Number.isInteger(s.position) ? clamp(s.position, 0, 399) : null;
    s.character.maxHand = HAND_SIZE;
    s.character.maxWeight = MAX_WEIGHT;
    s.scores = s.scores || {};
    SCORE_KEYS.forEach(function (key) { s.scores[key] = clamp(int(s.scores[key], 0), 0, 25); });
    s.groundshiver = clamp(int(s.groundshiver, 0), 0, 99);
    s.compound = s.compound && typeof s.compound === 'object' ? s.compound : {};
    s.turn = Math.max(1, int(s.turn, 1));
    s.groundshiver = int(s.groundshiver, 0);
    s.notes = typeof s.notes === 'string' ? s.notes : '';
    s.scenario = typeof s.scenario === 'string' ? s.scenario : 'Scénario solo';
    s.scenarioSaved = !!s.scenarioSaved;
    s.dialogueOpen = !!s.dialogueOpen;
    s.mandatoryPending = !!s.mandatoryPending;
    s.pendingBanish = !!s.pendingBanish;
    if (!s.action) { s.action = null; s.pending = null; s.recovery = null; }
    return s;
  }

  function addLog(state, text, kind) {
    state.log.push({ at: new Date().toISOString(), turn: state.turn || 1, kind: kind || 'info', text: String(text || '') });
    if (state.log.length > 1000) state.log.splice(0, state.log.length - 1000);
    state.updatedAt = new Date().toISOString();
  }

  function allActionIds(state) {
    return state.deck.concat(state.hand, state.discard, state.blocked, state.banished, state.unconsciousHand);
  }

  function removeEverywhere(state, id) {
    ['deck', 'hand', 'discard', 'blocked', 'banished', 'unconsciousHand'].forEach(function (key) {
      state[key] = state[key].filter(function (cardId) { return cardId !== id; });
    });
  }

  function moveCard(state, id, destination, rng) {
    if (state.pendingBanish) throw new Error('Terminez le bannissement lié à l’inconscience.');
    const allowed = ['deck', 'hand', 'discard', 'blocked', 'banished'];
    if (allowed.indexOf(destination) < 0) throw new Error('Destination de carte inconnue.');
    if (allActionIds(state).indexOf(id) < 0) throw new Error('Carte Action absente de la partie.');
    if (destination === 'hand' && state.hand.length >= HAND_SIZE && state.hand.indexOf(id) < 0 && !state.action)
      throw new Error('La main est limitée à ' + HAND_SIZE + ' cartes hors action.');
    removeEverywhere(state, id);
    if (destination === 'deck') state.deck = shuffled(state.deck.concat([id]), rng);
    else state[destination].push(id);
    addLog(state, 'Carte ' + id + ' déplacée vers ' + destination + '.', 'card');
    return state;
  }

  function discardFromHand(state, id) {
    const index = state.hand.indexOf(id);
    if (index < 0) throw new Error('Cette carte nest pas dans la main.');
    state.hand.splice(index, 1);
    state.discard.push(id);
    addLog(state, 'Carte ' + id + ' défaussée depuis la main.', 'card');
    return state;
  }

  function handLimitRespected(state) { return !state.action && state.hand.length <= HAND_SIZE || !!state.action; }
  function carriedWeight(state) {
    return state.purse.reduce(function (total, card) { return total + Math.max(0, int(card.weight, 0)); }, 0);
  }

  function addPurseCard(state, card) {
    if (!card || !card.uid) throw new Error('Carte de sac invalide.');
    if (state.purse.some(function (c) { return c.uid === card.uid; })) throw new Error('Cette carte est déjà dans le sac.');
    state.purse.push({
      uid: String(card.uid), label: String(card.label || card.uid), weight: Math.max(0, int(card.weight, 0)),
      keywords: Array.isArray(card.keywords) ? card.keywords.map(function (k) { return String(k).trim().toUpperCase(); }).filter(Boolean) : [],
      temporary: !!card.temporary, blocked: !!card.blocked, cell: card.cell || null
    });
    addLog(state, 'Carte ajoutée au sac : ' + card.label + ' (poids ' + Math.max(0, int(card.weight, 0)) + ').', 'card');
    return state;
  }

  function removePurseCard(state, uid, destination) {
    const index = state.purse.findIndex(function (c) { return c.uid === uid; });
    if (index < 0) throw new Error('Carte du sac introuvable.');
    const card = state.purse[index];
    state.purse.splice(index, 1);
    if (destination === 'past') state.past.push(card);
    else if (destination === 'returned') state.returned.push(card);
    else if (destination === 'banished') state.banishedPurse.push(card);
    else if (destination === 'purse') state.purse.push(card);
    addLog(state, 'Carte de sac ' + card.label + ' : ' + (destination || 'retirée') + '.', 'card');
    return card;
  }

  function togglePurseBlocked(state, uid) {
    const card = state.purse.find(function (c) { return c.uid === uid; });
    if (!card) throw new Error('Carte du sac introuvable.');
    card.blocked = !card.blocked;
    addLog(state, card.label + (card.blocked ? ' bloquée.' : ' débloquée.'), 'card');
    return card.blocked;
  }

  function recoveryCost(cardCount, mode) {
    const n = Math.max(0, int(cardCount, 0));
    if (mode === 'story') return Math.ceil(n / 3);
    if (mode === 'survival') return Math.ceil(2 * n / 3);
    return Math.ceil(n / 2);
  }

  function maxRecoveryCards(state) {
    const hp = Math.max(0, state.hp);
    if (state.mode === 'story') return hp * 3;
    if (state.mode === 'survival') return Math.floor(hp * 3 / 2);
    return hp * 2;
  }

  function makeUnconscious(state, rng) {
    if (state.unconscious) return;
    state.hp = 0;
    state.unconscious = true;
    state.defeat = true;
    state.position = null;
    const interruptedCards = [];
    if (state.action) interruptedCards.push.apply(interruptedCards, state.action.drawn || []);
    if (state.pending) interruptedCards.push.apply(interruptedCards, state.pending.drawn || []);
    state.discard = state.discard.concat(Array.from(new Set(interruptedCards)));
    state.action = null;
    state.pending = null;
    state.recovery = null;
    state.mandatoryPending = false;
    state.discard = state.discard.concat(state.hand);
    state.hand = [];
    const temporary = state.purse.filter(function (c) { return c.temporary; });
    state.purse = state.purse.filter(function (c) { return !c.temporary; });
    state.returned = state.returned.concat(temporary);
    state.deck = shuffled(state.deck.concat(state.discard), rng);
    state.discard = [];
    state.unconsciousHand = state.deck.splice(0, Math.min(3, state.deck.length));
    state.pendingBanish = state.unconsciousHand.length > 0;
    addLog(state, 'Inconscience. Figurine retirée, cartes TEMPORARY retournées, main défaussée, défausse mélangée au paquet. Défaite solo immédiate. Choisir une carte à bannir parmi les ' + state.unconsciousHand.length + ' cartes tirées.', 'defeat');
  }

  function adjustHp(state, delta, rng) {
    if (state.defeat) throw new Error('La défaite solo est déjà déclarée : les PV ne peuvent plus être modifiés.');
    const amount = int(delta, 0);
    const before = state.hp;
    state.hp = clamp(state.hp + amount, 0, MAX_HP);
    if (state.hp === 0 && before > 0) makeUnconscious(state, rng);
    else if (state.hp > 0 && state.unconscious) {
      state.unconscious = false;
      addLog(state, 'Le personnage regain conscience. La défaite solo déjà déclarée termine néanmoins l’aventure en cours.', 'hp');
    }
    if (amount) addLog(state, 'PV : ' + before + ' → ' + state.hp + ' (' + (amount > 0 ? '+' : '') + amount + ').', 'hp');
    return state.hp;
  }

  function banishAfterUnconscious(state, id) {
    if (!state.pendingBanish) throw new Error('Aucun bannissement en attente.');
    if (state.unconsciousHand.indexOf(id) < 0) throw new Error('Choisir une des cartes tirées lors de l’inconscience.');
    removeEverywhere(state, id);
    state.banished.push(id);
    state.hand = state.unconsciousHand.slice(0, HAND_SIZE);
    state.unconsciousHand = [];
    state.pendingBanish = false;
    addLog(state, 'Carte ' + id + ' bannie après l’inconscience. Les autres cartes tirées sont conservées pour un éventuel retour à la Citadelle.', 'card');
    return state;
  }

  function beginRecovery(state, required, context) {
    if (state.recovery) return state.recovery;
    state.recovery = { required: !!required, context: context || 'voluntary', openedAt: new Date().toISOString() };
    return state.recovery;
  }

  function resumePending(state, rng) {
    const pending = state.pending;
    if (!pending) return { needsRecovery: false };
    const drawn = pending.drawn || [];
    let remaining = pending.remaining;
    while (remaining > 0 && state.deck.length) {
      drawn.push(state.deck.shift());
      remaining--;
    }
    pending.remaining = remaining;
    pending.drawn = drawn;
    if (remaining > 0) {
      if (!state.discard.length) throw new Error('Le paquet et la défausse sont vides : impossible de terminer ce tirage.');
      state.recovery = null;
      beginRecovery(state, true, pending.type);
      return { needsRecovery: true, remaining: remaining };
    }
    state.pending = null;
    state.recovery = null;
    if (pending.type === 'action') {
      if (!state.action) throw new Error('Action interrompue introuvable.');
      state.action.drawn = drawn;
      state.action.phase = 'result';
      addLog(state, 'Tirage de l’action terminé : ' + drawn.length + ' cartes révélées.', 'action');
    } else if (pending.type === 'discardTop') {
      state.discard = state.discard.concat(drawn);
      addLog(state, drawn.length + ' cartes défaussées depuis le sommet du paquet.', 'card');
    }
    return { needsRecovery: false, drawn: drawn };
  }

  function drawTop(state, count, type, rng) {
    let remaining = Math.max(0, int(count, 0));
    if (remaining > state.deck.length + state.discard.length)
      throw new Error('Le paquet et la défausse ne contiennent pas assez de cartes pour ce tirage.');
    const drawn = [];
    while (remaining > 0 && state.deck.length) {
      drawn.push(state.deck.shift());
      remaining--;
    }
    if (remaining > 0) {
      if (!state.discard.length) throw new Error('Le paquet et la défausse sont vides : tirage impossible.');
      state.pending = { type: type, remaining: remaining, drawn: drawn };
      beginRecovery(state, true, type);
      return { needsRecovery: true, drawn: drawn, remaining: remaining };
    }
    return { needsRecovery: false, drawn: drawn, remaining: 0 };
  }

  function performRecovery(state, cardCount, rng) {
    if (state.unconscious) throw new Error('Le personnage est inconscient.');
    const count = Math.max(0, int(cardCount, 0));
    const required = !!(state.recovery && state.recovery.required);
    if (required && count < 1) throw new Error('La récupération imposée doit ramener au moins une carte.');
    if (count > state.discard.length) throw new Error('Pas assez de cartes dans la défausse.');
    const cost = recoveryCost(count, state.mode);
    if (cost > state.hp) throw new Error('Coût de ' + cost + ' PV supérieur aux ' + state.hp + ' PV disponibles.');
    if (count > 0) {
      const randomCards = shuffled(state.discard, rng).slice(0, count);
      state.discard = state.discard.filter(function (id) { return randomCards.indexOf(id) < 0; });
      state.deck = shuffled(state.deck.concat(randomCards), rng);
    }
    addLog(state, 'Récupération ' + state.mode + ' : ' + count + ' cartes mélangées au paquet, coût ' + cost + ' PV.', 'recovery');
    state.recovery = null;
    if (cost) adjustHp(state, -cost, rng);
    if (state.unconscious) return { cost: cost, count: count, unconscious: true, needsRecovery: false };
    const resumed = state.pending ? resumePending(state, rng) : { needsRecovery: false };
    return { cost: cost, count: count, unconscious: false, needsRecovery: !!resumed.needsRecovery, drawn: resumed.drawn || [] };
  }

  function discardTop(state, count, rng) {
    if (state.unconscious) throw new Error('Le personnage est inconscient.');
    const result = drawTop(state, count, 'discardTop', rng);
    if (!result.needsRecovery) {
      state.discard = state.discard.concat(result.drawn);
      addLog(state, result.drawn.length + ' cartes défaussées depuis le sommet du paquet.', 'card');
    }
    return result;
  }

  function validateSelected(selected) {
    const seen = {};
    (selected || []).forEach(function (card) {
      (card.keywords || []).map(function (k) { return String(k).trim().toUpperCase(); }).filter(Boolean).forEach(function (keyword) {
        if (seen[keyword]) throw new Error('Mot-clé en double parmi les cartes sélectionnées : ' + keyword + '.');
        seen[keyword] = card.uid;
      });
    });
    return true;
  }

  function beginAction(state, config, rng) {
    if (state.unconscious || state.defeat) throw new Error('L’aventure solo est terminée.');
    if (state.action) throw new Error('Une action est déjà en cours.');
    if (state.mandatoryPending && !(config && config.resumeMandatory)) throw new Error('Une action obligatoire composée doit être reprise avant toute autre action.');
    if (state.pendingBanish) throw new Error('Terminez le bannissement lié à l’inconscience.');
    if (!handLimitRespected(state)) throw new Error('Défaussez les cartes en excès dans la main avant une nouvelle action.');
    const cfg = config || {};
    const type = cfg.type === 'compound' ? 'compound' : 'simple';
    const sourceId = String(cfg.sourceId || (cfg.type === 'compound' ? 'manual:' + String(cfg.name || 'Action composée') : ''));
    const memory = type === 'compound' && sourceId ? state.compound[sourceId] : null;
    const defaultCost = Math.max(0, int(cfg.defaultCost, memory ? memory.defaultCost : 0));
    const costModifier = int(cfg.costModifier, 0);
    const additionalDraw = Math.max(0, int(cfg.additionalDraw, 0));
    const cost = Math.max(0, defaultCost + costModifier);
    const difficulty = Math.max(0, int(memory ? memory.dieValue : (type === 'compound' ? (cfg.dieValue || cfg.difficulty) : cfg.difficulty), 0));
    const selected = copy(cfg.selected || []);
    validateSelected(selected);
    const mandatory = !!(cfg.mandatory || (cfg.resumeMandatory && state.mandatoryPending));
    const action = {
      sourceId: sourceId,
      name: String(cfg.name || 'Action sans titre'),
      type: type,
      mandatory: mandatory,
      chain: cfg.chain === undefined ? !!(memory && memory.chain) : !!cfg.chain,
      defaultCost: defaultCost,
      costModifier: costModifier,
      cost: cost,
      additionalDraw: additionalDraw,
      totalDraw: cost + additionalDraw,
      chainBonus: Math.max(0, int(cfg.chainBonus, memory ? memory.chainBonus : 0)),
      difficulty: difficulty,
      row: memory ? memory.row : Math.max(1, int(cfg.row, 1)),
      maxRow: Math.max(1, int(cfg.maxRow || (memory && memory.maxRow) || cfg.row, 1)),
      selected: selected,
      drawn: [],
      phase: 'draw',
      startedAt: new Date().toISOString(),
      notes: String(cfg.notes || '')
    };
    if (action.totalDraw > state.deck.length + state.discard.length) {
      throw new Error('Le paquet et la défausse ne contiennent pas assez de cartes pour cette action.');
    }
    state.action = action;
    state.mandatoryPending = mandatory;
    addLog(state, 'Action commencée : ' + action.name + ', coût ' + cost + (additionalDraw ? ' + ' + additionalDraw + ' tirage(s) supplémentaire(s)' : '') + ', difficulté ' + difficulty + '.', 'action');
    if (action.totalDraw > 0) {
      const result = drawTop(state, action.totalDraw, 'action', rng);
      if (result.needsRecovery) {
        action.phase = 'recovery';
        action.drawn = result.drawn;
      } else {
        action.drawn = result.drawn;
        action.phase = 'result';
      }
    } else action.phase = 'result';
    return action;
  }

  function scoreSuccesses(results, action) {
    const rows = results || [];
    const counted = rows.filter(function (r) { return !!r.counted; });
    const starRows = counted.filter(function (r) { return int(r.full, 0) + int(r.left, 0) + int(r.right, 0) > 0; });
    if (action.chain) {
      const limit = action.defaultCost + action.chainBonus;
      if (starRows.length > limit)
        throw new Error('Limite chain : ' + starRows.length + ' cartes avec étoiles comptées, maximum ' + limit + '.');
    }
    let full = 0, left = 0, right = 0, bonus = 0;
    const classes = { fight: 0, move: 0, other: 0 };
    counted.forEach(function (r) {
      full += Math.max(0, int(r.full, 0));
      left += Math.max(0, int(r.left, 0));
      right += Math.max(0, int(r.right, 0));
      bonus += Math.max(0, int(r.bonusSuccess, 0));
    });
    rows.forEach(function (r) {
      classes.fight += Math.max(0, int(r.classes && r.classes.fight, 0));
      classes.move += Math.max(0, int(r.classes && r.classes.move, 0));
      classes.other += Math.max(0, int(r.classes && r.classes.other, 0));
    });
    const halfStars = Math.min(left, right);
    return { full: full, left: left, right: right, halfStars: halfStars, bonus: bonus, total: full + halfStars + bonus, classes: classes, countedCards: starRows.length };
  }

  function adjustScore(state, key, delta) {
    if (SCORE_KEYS.indexOf(key) < 0) throw new Error('Score de communauté inconnu.');
    const before = state.scores[key];
    state.scores[key] = clamp(before + int(delta, 0), SCORE_MIN, SCORE_MAX);
    if (state.scores[key] !== before) addLog(state, 'Score ' + key + ' : ' + before + ' → ' + state.scores[key] + '.', 'score');
    return state.scores[key];
  }

  function compoundMemory(action, row, dieValue) {
    return {
      row: row, dieValue: dieValue, name: action.name, defaultCost: action.defaultCost,
      chain: action.chain, chainBonus: action.chainBonus, maxRow: action.maxRow,
      mandatory: action.mandatory
    };
  }

  function resolveAction(state, results, consequence, rng) {
    const action = state.action;
    if (!action) throw new Error('Aucune action en cours.');
    if (action.phase !== 'result') throw new Error('Le tirage ou la récupération n’est pas terminé.');
    const rows = copy(results || []);
    const drawn = action.drawn.slice();
    if (rows.length !== drawn.length) throw new Error('Saisir le résultat de chaque carte tirée.');
    rows.forEach(function (row, index) {
      if (row.uid !== drawn[index]) throw new Error('L’ordre des résultats ne correspond pas aux cartes tirées.');
    });
    const successes = scoreSuccesses(rows, action);
    const cons = consequence || {};
    const externalBonus = Math.max(0, int(cons.bonusSuccess, 0));
    if (externalBonus) { successes.bonus += externalBonus; successes.total += externalBonus; }
    const success = successes.total >= action.difficulty;
    const keep = Array.isArray(cons.keep) ? cons.keep.filter(function (id) { return drawn.indexOf(id) >= 0; }) : [];
    const uniqueKeep = Array.from(new Set(keep));
    const hpDelta = int(cons.hpDelta, 0);
    const scoreDeltas = cons.scores || {};
    let nextMemory = null;
    if (action.type === 'compound') {
      const reduced = Math.max(1, action.difficulty - successes.total);
      if (success) {
        const finished = !!cons.finished || action.row >= action.maxRow;
        if (finished) {
          if (action.sourceId) delete state.compound[action.sourceId];
        } else {
          const nextRow = clamp(int(cons.nextRow, action.row + 1), action.row + 1, action.maxRow);
          const nextDifficulty = Math.max(1, int(cons.nextDifficulty, 1));
          nextMemory = compoundMemory(action, nextRow, nextDifficulty);
          if (action.sourceId) state.compound[action.sourceId] = nextMemory;
        }
      } else if (action.sourceId) {
        state.compound[action.sourceId] = compoundMemory(action, action.row, reduced);
      }
    }
    drawn.forEach(function (id) {
      if (uniqueKeep.indexOf(id) >= 0) state.hand.push(id);
      else state.discard.push(id);
    });
    const outcome = {
      success: success,
      successes: successes,
      difficulty: action.difficulty,
      simpleRemaining: action.type === 'simple' ? Math.max(0, action.difficulty - successes.total) : 0,
      compoundRemaining: action.type === 'compound' && !success ? Math.max(1, action.difficulty - successes.total) : 0,
      nextMemory: nextMemory,
      kept: uniqueKeep,
      discarded: drawn.filter(function (id) { return uniqueKeep.indexOf(id) < 0; })
    };
    addLog(state, 'Résultat : ' + successes.total + ' succès pour ' + action.difficulty + ' requis, ' + (success ? 'réussite' : 'échec') + '. ' + successes.full + ' étoiles, ' + successes.halfStars + ' demi-paire(s), ' + successes.bonus + ' bonus. Icônes de classe relevées : A=' + successes.classes.fight + ', B=' + successes.classes.move + ', autres=' + successes.classes.other + '.', success ? 'success' : 'failure');
    const consequenceText = String(success ? (cons.successText || '') : (cons.failureText || '')).trim();
    if (consequenceText) addLog(state, 'Conséquence : ' + consequenceText, 'consequence');
    SCORE_KEYS.forEach(function (key) { if (scoreDeltas[key]) adjustScore(state, key, scoreDeltas[key]); });
    state.action = null;
    state.pending = null;
    state.recovery = null;
    state.mandatoryPending = !!action.mandatory && action.type === 'compound' && (!success || !!nextMemory);
    state.turn += 1;
    if (hpDelta) adjustHp(state, hpDelta, rng);
    if (!handLimitRespected(state)) addLog(state, 'Main au-dessus de la limite de ' + HAND_SIZE + ' cartes : défausser les excès avant toute nouvelle action.', 'warning');
    return outcome;
  }

  function cancelAction(state) {
    if (!state.action) return;
    const drawn = (state.action.drawn || []).concat(state.pending ? (state.pending.drawn || []) : []);
    state.discard = state.discard.concat(Array.from(new Set(drawn)));
    addLog(state, 'Action annulée manuellement. Les cartes déjà tirées sont défaussées : vérifiez que cette annulation est autorisée par la carte ou le scénario.', 'warning');
    state.action = null;
    state.pending = null;
    state.recovery = null;
    state.mandatoryPending = false;
    state.turn += 1;
  }

  function adjacentIndices(index) {
    if (!Number.isInteger(index) || index < 0 || index > 399) return [];
    const row = Math.floor(index / 20), col = index % 20;
    const out = [];
    if (row > 0) out.push(index - 20);
    if (row < 19) out.push(index + 20);
    if (col > 0) out.push(index - 1);
    if (col < 19) out.push(index + 1);
    return out;
  }

  function moveTo(state, target, grid, options) {
    if (state.unconscious || state.defeat) throw new Error('Le personnage ne peut pas se déplacer.');
    if (state.action) throw new Error('Terminez l’action avant de déplacer la figurine.');
    if (!handLimitRespected(state)) throw new Error('Défaussez les excès de main avant de vous déplacer.');
    if (!Number.isInteger(state.position)) throw new Error('Placez d’abord la figurine sur un Terrain.');
    if (!Number.isInteger(target) || target < 0 || target > 399) throw new Error('Case cible invalide.');
    if (adjacentIndices(state.position).indexOf(target) < 0) throw new Error('La cible doit être orthogonalement adjacente.');
    if (carriedWeight(state) > state.character.maxWeight) throw new Error('Poids transporté ' + carriedWeight(state) + ' > maximum ' + state.character.maxWeight + '. Le déplacement est interdit.');
    if (!grid || !grid[target]) throw new Error('La case cible doit contenir une carte Terrain révélée.');
    if (options && options.faceRequired && grid[target].face !== 'f') throw new Error('Retournez la carte Terrain avant le déplacement.');
    const from = state.position;
    state.position = target;
    state.turn += 1;
    addLog(state, 'Déplacement de la case ' + from + ' vers la case ' + target + '. Coût 1, difficulté 0. Poids ' + carriedWeight(state) + '/' + state.character.maxWeight + '.', 'move');
    return state.position;
  }

  function placeFigure(state, target, grid) {
    if (state.defeat) throw new Error('L’aventure solo est terminée. Commencez une nouvelle partie à la Citadelle.');
    if (!Number.isInteger(target) || target < 0 || target > 399) throw new Error('Case invalide.');
    if (grid && !grid[target]) throw new Error('Placez la figurine sur une carte déjà posée.');
    state.position = target;
    addLog(state, 'Figurine placée sur la case ' + target + '.', 'move');
    return state.position;
  }

  function addSideQuest(state, title, notes) {
    const name = String(title || '').trim();
    if (!name) throw new Error('Titre de quête requis.');
    if (state.sideQuests.some(function (q) { return q.title.toLowerCase() === name.toLowerCase(); }))
      throw new Error('Cette quête secondaire est déjà listée.');
    const quest = { title: name, notes: String(notes || ''), status: 'active', initiated: false };
    state.sideQuests.push(quest);
    addLog(state, 'Quête secondaire ajoutée : ' + name + '.', 'quest');
    return quest;
  }

  function setSideQuestStatus(state, index, status, initiated) {
    const quest = state.sideQuests[index];
    if (!quest) throw new Error('Quête secondaire introuvable.');
    if (['active', 'finished'].indexOf(status) < 0) throw new Error('Statut de quête invalide.');
    quest.status = status;
    quest.initiated = !!initiated;
    addLog(state, 'Quête ' + quest.title + ' : ' + status + (quest.initiated ? ', initiée' : ', non initiée') + '.', 'quest');
    return quest;
  }

  function cardTransferEligibility(state, characterId) {
    if (!state) return { ok: false, reason: 'Aucune partie précédente à conserver.' };
    if (state.character.id !== characterId) return { ok: false, reason: 'La conservation des cartes exige le même personnage et la même variante.' };
    if (state.defeat || state.unconscious) return { ok: false, reason: 'Après une défaite solo, le nouveau scénario repart de zéro.' };
    if (state.action || state.recovery || state.pending) return { ok: false, reason: 'Terminez l’action et la récupération avant de changer de scénario.' };
    if (state.pendingBanish) return { ok: false, reason: 'Terminez le bannissement en attente avant de changer de scénario.' };
    if (state.mandatoryPending) return { ok: false, reason: 'Resolvez l’action obligatoire avant de conserver les cartes.' };
    if (!handLimitRespected(state)) return { ok: false, reason: 'La main doit contenir au maximum quatre cartes hors action.' };
    return { ok: true, reason: '' };
  }

  function carryCardsBetweenScenarios(previous, next) {
    const eligibility = cardTransferEligibility(previous, next && next.character && next.character.id);
    if (!eligibility.ok) throw new Error(eligibility.reason);
    ['deck', 'hand', 'discard', 'blocked', 'banished', 'purse', 'banishedPurse'].forEach(function (key) {
      next[key] = copy(previous[key] || []);
    });
    next.action = null;
    next.compound = {};
    next.recovery = null;
    next.pending = null;
    next.unconsciousHand = [];
    next.pendingBanish = false;
    next.mandatoryPending = false;
    addLog(next, 'Cartes conservées depuis le scénario précédent : paquet, main, défausse, sac, cartes bloquées et bannies. Les anciennes actions composées sont réinitialisées.', 'scenario');
    return next;
  }

  function canSaveScenario(state) {
    if (!state || !state.started) return { ok: false, reason: 'Aucune partie solo active.' };
    if (state.scenarioSaved) return { ok: false, reason: 'La sauvegarde de scénario a déjà été utilisée.' };
    if (state.action || state.recovery || state.pending) return { ok: false, reason: 'Terminez l’action et la récupération en cours.' };
    if (state.dialogueOpen) return { ok: false, reason: 'Fermez le dialogue avant de sauvegarder.' };
    if (state.mandatoryPending) return { ok: false, reason: 'Une action obligatoire doit être résolue.' };
    if (state.pendingBanish) return { ok: false, reason: 'Terminez le bannissement en attente.' };
    if (!handLimitRespected(state)) return { ok: false, reason: 'Défaussez les cartes en excès dans la main.' };
    if (Number.isInteger(state.position) === false) return { ok: false, reason: 'Placez la figurine sur son Terrain de sauvegarde.' };
    return { ok: true, reason: '' };
  }

  function markScenarioSaved(state) {
    const eligibility = canSaveScenario(state);
    if (!eligibility.ok) throw new Error(eligibility.reason);
    state.scenarioSaved = true;
    state.savedAt = new Date().toISOString();
    addLog(state, 'Sauvegarde de scénario enregistrée. Pour une sauvegarde physique, appliquez aussi la procédure de la page 25.', 'save');
    return state.savedAt;
  }

  function endTurn(state) {
    if (state.action || state.pending) throw new Error('Terminez l’action en cours.');
    if (state.mandatoryPending) throw new Error('Reprenez l’action obligatoire avant de commencer un nouveau tour.');
    state.turn += 1;
    state.mandatoryPending = false;
    addLog(state, 'Nouveau tour.', 'turn');
    return state.turn;
  }

  return {
    VERSION: VERSION, HAND_SIZE: HAND_SIZE, MAX_WEIGHT: MAX_WEIGHT, MAX_HP: MAX_HP,
    SCORE_KEYS: SCORE_KEYS, MODES: MODES,
    clamp: clamp, int: int, copy: copy, shuffled: shuffled,
    createState: createState, normalizeState: normalizeState, addLog: addLog,
    allActionIds: allActionIds, removeEverywhere: removeEverywhere, moveCard: moveCard,
    discardFromHand: discardFromHand, handLimitRespected: handLimitRespected,
    carriedWeight: carriedWeight, addPurseCard: addPurseCard, removePurseCard: removePurseCard,
    togglePurseBlocked: togglePurseBlocked,
    recoveryCost: recoveryCost, maxRecoveryCards: maxRecoveryCards,
    beginRecovery: beginRecovery, performRecovery: performRecovery, discardTop: discardTop,
    adjustHp: adjustHp, makeUnconscious: makeUnconscious, banishAfterUnconscious: banishAfterUnconscious,
    validateSelected: validateSelected, beginAction: beginAction, scoreSuccesses: scoreSuccesses,
    resolveAction: resolveAction, cancelAction: cancelAction, adjustScore: adjustScore,
    adjacentIndices: adjacentIndices, moveTo: moveTo, placeFigure: placeFigure,
    addSideQuest: addSideQuest, setSideQuestStatus: setSideQuestStatus,
    cardTransferEligibility: cardTransferEligibility, carryCardsBetweenScenarios: carryCardsBetweenScenarios,
    canSaveScenario: canSaveScenario, markScenarioSaved: markScenarioSaved, endTurn: endTurn
  };
});
