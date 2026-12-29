/* Interface du mode solo. Necessite solo-engine.js, characters-data.js et la grille existante. */
(function () {
  'use strict';
  const E = window.SoloEngine;
  if (!E) throw new Error('SoloEngine absent.');
  let overlay = null;
  let actionModal = null;
  let recoveryModal = null;
  let infoModal = null;
  let pickerModal = null;
  let currentTab = 'action';
  let setupActive = false;
  let pickerDestination = 'hand';
  let pickerCategory = 'reflex';
  let gridMode = null;
  let mandatoryDraft = null;
  let purseCounter = 0;
  let installed = false;

  function game() { return S.solo || null; }
  function esc(value) {
    return String(value === null || value === undefined ? '' : value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function skills() { return (typeof SKILLS !== 'undefined' && SKILLS) ? SKILLS : []; }
  function cats() { return (typeof SKILL_CATS !== 'undefined' && SKILL_CATS) ? SKILL_CATS : []; }
  function characters() { return (typeof CHARACTERS !== 'undefined' && CHARACTERS) ? CHARACTERS : []; }
  function skill(id) { return skills().find(function (s) { return s.id === id; }); }
  function skillName(id) {
    const s = skill(id);
    if (!s) return id;
    return s.name[S.lang] || s.name.en || s.name.fr || (s.catLabel + ' ' + s.ref);
  }
  function skillImg(id) {
    const s = skill(id);
    return s && IMG[s.f] ? IMG[s.f] : (typeof SKILL_BACK !== 'undefined' ? SKILL_BACK : '');
  }
  function charImg(g) { return g && g.character.img && IMG[g.character.img] ? IMG[g.character.img] : ''; }
  function cellImg(cell) {
    if (!cell) return '';
    const info = cardInfo(cell, 'f');
    return info && info.img && IMG[info.img] ? IMG[info.img] : '';
  }
  function cellLabel(cell) {
    const info = cardInfo(cell, 'f');
    return info ? info.label : 'Carte Aventure';
  }
  function err(error) { window.alert(error && error.message ? error.message : String(error)); }
  function syncHand() {
    const g = game();
    if (!g || !g.started) return;
    S.hand = [0, 1, 2, 3].map(function (i) { return g.hand[i] ? { id: g.hand[i], face: 'f' } : null; });
  }
  function commit(refresh) {
    syncHand();
    saveS(true);
    window.render();
    if (refresh !== false && overlay && overlay.style.display === 'flex' && !setupActive) renderMain();
  }
  function log(text) { const g = game(); if (g) E.addLog(g, text, 'manual'); }
  function modeLabel(mode) { return mode === 'story' ? 'Story' : (mode === 'survival' ? 'Survival' : 'Standard'); }
  function scoreLabel(key) { return { influence: 'Influence', knowledge: 'Connaissance', production: 'Production', defense: 'Défense' }[key]; }

  function ensureOverlay() {
    if (overlay) return;
    overlay = document.createElement('div');
    overlay.className = 'solo-overlay';
    overlay.id = 'soloOverlay';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-label', 'Mode solo The 7th Citadel');
    overlay.innerHTML = '<div class="solo-shell">' +
      '<div class="solo-head"><div><h2>THE 7TH CITADEL · MODE SOLO</h2><div class="solo-muted">Assistant hors ligne. Les textes et effets non structurés restent manuels.</div></div>' +
      '<div class="solo-actions"><button type="button" class="ghost" onclick="SoloUI.exportTechnical()">Exporter JSON</button>' +
      '<button type="button" class="ghost" onclick="SoloUI.newSetup()">Nouvelle partie</button>' +
      '<button type="button" class="warn" onclick="SoloUI.close()">Voir la grille</button></div></div>' +
      '<div class="solo-body" id="soloBody"></div></div>';
    document.body.appendChild(overlay);
  }

  function open() {
    ensureOverlay();
    if (!S.solo) S.solo = null;
    setupActive = !game() || !game().started;
    overlay.style.display = 'flex';
    hideTip();
    if (setupActive) renderSetup(); else {
      renderMain();
      const g = game();
      if (g.pendingBanish) showBanishModal();
      else if (g.recovery) openRecovery(false);
      else if (g.action) openActionResult();
    }
  }

  function close() {
    if (overlay) overlay.style.display = 'none';
    [actionModal, recoveryModal, infoModal, pickerModal].forEach(function (m) { closeModal(m); });
    gridMode = null;
    window.render();
  }

  function tabButton(id, label) {
    return '<button type="button" class="' + (currentTab === id ? 'active' : 'ghost') + '" onclick="SoloUI.tab(\'' + id + '\')">' + esc(label) + '</button>';
  }

  function renderMain() {
    const g = game();
    if (!g) { setupActive = true; renderSetup(); return; }
    setupActive = false;
    const body = document.getElementById('soloBody');
    let html = '<div class="solo-tabs">' + tabButton('action', 'Action') + tabButton('cards', 'Main / paquets') + tabButton('purse', 'Sac') + tabButton('citadel', 'Citadelle') + tabButton('journal', 'Journal') + '</div>';
    if (g.defeat) html += '<div class="solo-panel"><h3>Aventure solo terminée</h3><p class="solo-failure">Tous les personnages sont inconscients : la défaite est immédiate. Ouvrez une nouvelle partie pour retourner à la Citadelle.</p></div>';
    if (g.action) html += '<div class="solo-panel"><h3>Action en cours : ' + esc(g.action.name) + '</h3><p class="solo-muted">Phase : ' + esc(g.action.phase) + '. Terminez la résolution avant une autre action.</p><div class="solo-btnrow"><button onclick="SoloUI.openActionResult()">Reprendre l’action</button><button class="ghost" onclick="SoloUI.openRecovery(false)">Récupération liée</button></div></div>';
    if (g.mandatoryPending && !g.action) html += '<div class="solo-panel"><h3>Action obligatoire à reprendre</h3><p class="solo-muted">L’action composée obligatoire doit être rejouée immédiatement jusqu’à sa fin.</p><button onclick="SoloUI.resumeMandatory()">Reprendre l’action obligatoire</button></div>';
    if (!E.handLimitRespected(g)) html += '<div class="solo-panel"><h3>Main au-dessus de la limite</h3><p class="solo-failure">' + g.hand.length + ' cartes pour une limite de ' + E.HAND_SIZE + '. Défaussez les excès dans Main / paquets.</p></div>';
    if (currentTab === 'action') html += actionTab(g);
    else if (currentTab === 'cards') html += cardsTab(g);
    else if (currentTab === 'purse') html += purseTab(g);
    else if (currentTab === 'citadel') html += citadelTab(g);
    else html += journalTab(g);
    body.innerHTML = html;
  }

  function tab(id) { currentTab = id; renderMain(); }

  function actionTab(g) {
    const weight = E.carriedWeight(g);
    const img = charImg(g);
    let h = '<div class="solo-grid2"><div class="solo-panel"><h3>' + esc(g.character.name) + ' · variante ' + g.character.variant + '</h3><div class="solo-inline">' +
      (img ? '<img src="' + img + '" alt="" style="width:110px;border-radius:7px">' : '') +
      '<div><span class="solo-stat">' + esc(g.character.code) + '</span><span class="solo-stat">' + esc(g.scenario) + '</span><span class="solo-stat">Tour ' + g.turn + '</span><span class="solo-stat">' + modeLabel(g.mode) + '</span><br>' +
      '<label class="solo-muted">PV / 99 <input class="solo-num" type="number" min="0" max="99" value="' + g.hp + '" onchange="SoloUI.setHp(this.value)"></label><br>' +
      '<span class="solo-stat ' + (g.hp <= 3 ? 'bad' : '') + '">' + g.hp + ' PV</span><span class="solo-stat">Main ' + g.hand.length + '/' + E.HAND_SIZE + '</span><span class="solo-stat ' + (weight > g.character.maxWeight ? 'bad' : '') + '">Poids ' + weight + '/' + g.character.maxWeight + '</span></div></div>' +
      '<p class="solo-muted">Position : ' + (Number.isInteger(g.position) ? 'case ' + g.position : 'figurine hors grille') + '. Déplacement : coût 1, difficulté 0, case orthogonale adjacente.</p></div>' +
      '<div class="solo-panel"><h3>Paquet Action</h3><span class="solo-stat">Paquet ' + g.deck.length + '</span><span class="solo-stat">Défausse ' + g.discard.length + '</span><span class="solo-stat">Bloquées ' + g.blocked.length + '</span><span class="solo-stat">Bannies ' + g.banished.length + '</span>' +
      '<div class="solo-btnrow"><button onclick="SoloUI.showActionSetup()" ' + (g.action || g.defeat ? 'disabled' : '') + '>Nouvelle action</button>' +
      '<button class="ghost" onclick="SoloUI.startMove()" ' + (g.action || g.defeat || !Number.isInteger(g.position) ? 'disabled' : '') + '>Déplacer</button>' +
      '<button class="ghost" onclick="SoloUI.startPlacement()" ' + (g.action || g.defeat ? 'disabled' : '') + '>' + (Number.isInteger(g.position) ? 'Replacer' : 'Placer') + ' la figurine</button></div>' +
      '<div class="solo-btnrow"><button class="ghost" onclick="SoloUI.openRecovery(true)" ' + (g.defeat ? 'disabled' : '') + '>Récupération volontaire</button><button class="ghost" onclick="SoloUI.endTurn()" ' + (g.action ? 'disabled' : '') + '>Tour suivant</button></div>' +
      '<p class="solo-footer-note">La sauvegarde de scénario est dans Citadelle. L’export JSON technique reste disponible à tout moment et ne consume pas la sauvegarde unique du scénario.</p></div></div>';
    const compoundEntries = Object.keys(g.compound || {});
    if (compoundEntries.length && !g.action) h += '<div class="solo-panel"><h3>Actions composées mémorisées</h3>' + compoundEntries.map(function (key) {
      const memory = g.compound[key];
      return '<div class="solo-inline"><span>' + esc(memory.name || key) + ' · ligne ' + memory.row + ', dé ' + memory.dieValue + '</span><button class="ghost" onclick="SoloUI.resumeCompound(\'' + esc(key) + '\')">Reprendre</button></div>';
    }).join('') + '</div>';
    h += '<div class="solo-panel"><h3>Main synchronisée avec les 4 emplacements Action</h3>' + handGrid(g, true) + '<div class="solo-btnrow"><button class="ghost" onclick="SoloUI.openCardPicker(\'hand\')">Déplacer une carte vers la main par effet</button></div></div>';
    h += '<div class="solo-panel"><h3>Derniers événements</h3><div class="solo-log">' + g.log.slice(-6).reverse().map(logHtml).join('') + '</div></div>';
    return h;
  }

  function logHtml(entry) {
    return '<p><time>' + esc(String(entry.at || '').replace('T', ' ').slice(0, 16)) + ' · tour ' + esc(entry.turn || '') + '</time>' + esc(entry.text) + '</p>';
  }

  function handGrid(g, compact) {
    if (!g.hand.length) return '<p class="solo-muted">Main vide.</p>';
    return '<div class="solo-card-grid">' + g.hand.map(function (id) {
      return '<div class="solo-card"><img src="' + skillImg(id) + '" alt=""><div class="solo-cardname">' + esc(skillName(id)) + '</div><div class="solo-cardbtns">' +
        '<button type="button" class="ghost" onclick="SoloUI.moveCard(\'' + esc(id) + '\',\'discard\')">Défausser</button>' +
        (compact ? '' : '<button type="button" class="ghost" onclick="SoloUI.moveCard(\'' + esc(id) + '\',\'blocked\')">Bloquer</button>') +
        '</div></div>';
    }).join('') + '</div>';
  }

  function cardsTab(g) {
    let h = '<div class="solo-grid2"><div class="solo-panel"><h3>Main ' + g.hand.length + '/' + E.HAND_SIZE + '</h3>' + handGrid(g, false) + '</div>' +
      '<div class="solo-panel"><h3>Paquet et défausse</h3><p><span class="solo-stat">Paquet ' + g.deck.length + ' cartes, contenu caché</span><span class="solo-stat">Défausse ' + g.discard.length + '</span></p>' +
      '<div class="solo-btnrow"><button class="ghost" onclick="SoloUI.shuffleDeck()">Mélanger le paquet</button><button class="ghost" onclick="SoloUI.openCardPicker(\'hand\')">Ajouter à la main par effet</button></div>' +
      '<div class="solo-inline"><label>Défausser du sommet <input class="solo-num" id="soloDiscardTop" type="number" min="1" value="1"></label><button class="ghost" onclick="SoloUI.discardTop()">Appliquer</button></div>' +
      '<p class="solo-muted">Si le paquet est insuffisant, une récupération obligatoire s’ouvre sans terminer l’action.</p></div></div>';
    h += zoneGrid('Défausse', g.discard, ['hand', 'blocked', 'banished', 'deck']);
    h += zoneGrid('Cartes Action bloquées', g.blocked, ['deck', 'hand']);
    h += zoneGrid('Cartes Action bannies', g.banished, ['deck']);
    return h;
  }

  function zoneGrid(title, ids, destinations) {
    let h = '<div class="solo-panel"><h3>' + esc(title) + ' · ' + ids.length + '</h3>';
    if (!ids.length) return h + '<p class="solo-muted">Aucune carte.</p></div>';
    h += '<div class="solo-card-grid">' + ids.map(function (id) {
      return '<div class="solo-card"><img src="' + skillImg(id) + '" alt=""><div class="solo-cardname">' + esc(skillName(id)) + '</div><div class="solo-cardbtns">' + destinations.map(function (dest) {
        const labels = { hand: 'Main', discard: 'Défausser', blocked: 'Bloquer', banished: 'Bannir', deck: 'Mélanger au paquet' };
        return '<button type="button" class="ghost" onclick="SoloUI.moveCard(\'' + esc(id) + '\',\'' + dest + '\')">' + labels[dest] + '</button>';
      }).join('') + '</div></div>';
    }).join('') + '</div></div>';
    return h;
  }

  function purseTab(g) {
    const invOptions = S.inv.map(function (cell, i) { return '<option value="' + i + '">' + esc(cellLabel(cell)) + '</option>'; }).join('');
    let h = '<div class="solo-panel"><h3>Poids transporté : ' + E.carriedWeight(g) + '/' + g.character.maxWeight + '</h3><p class="solo-muted ' + (E.carriedWeight(g) > g.character.maxWeight ? 'solo-failure' : '') + '">Les cartes bloquées comptent dans le poids. Au-dessus du maximum, le déplacement est interdit.</p>' +
      '<div class="solo-form"><label>Nom de la carte<input id="purseLabel" type="text" placeholder="Objet, compagnon, état…"></label><label>Poids<input id="purseWeight" type="number" min="0" value="0"></label>' +
      '<label>Mots-clés, séparés par des virgules<input id="purseKeywords" type="text" placeholder="WEAPON, TEMPORARY…"></label><label>Carte Inventaire existante<select id="purseInventory"><option value="">Saisie manuelle</option>' + invOptions + '</select></label>' +
      '<label class="wide solo-checkline"><input id="purseTemporary" type="checkbox"> Carte avec le mot-clé TEMPORARY, à retourner lors de l’inconscience</label></div>' +
      '<div class="solo-btnrow"><button onclick="SoloUI.addPurse()">Ajouter au sac</button></div></div>';
    if (!g.purse.length) h += '<div class="solo-panel"><p class="solo-muted">Le sac est vide.</p></div>';
    g.purse.forEach(function (card) {
      const img = cellImg(card.cell);
      h += '<div class="solo-panel"><div class="solo-result-row">' + (img ? '<img src="' + img + '" alt="">' : '<div></div>') + '<div><h4>' + esc(card.label) + (card.blocked ? ' · bloquée' : '') + '</h4><div class="solo-form">' +
        '<label>Poids<input id="purse-w-' + esc(card.uid) + '" type="number" min="0" value="' + card.weight + '"></label>' +
        '<label>Mots-clés<input id="purse-k-' + esc(card.uid) + '" type="text" value="' + esc(card.keywords.join(', ')) + '"></label>' +
        '<label class="solo-checkline"><input id="purse-t-' + esc(card.uid) + '" type="checkbox" ' + (card.temporary ? 'checked' : '') + '> TEMPORARY</label>' +
        '<label class="solo-checkline"><input id="purse-b-' + esc(card.uid) + '" type="checkbox" ' + (card.blocked ? 'checked' : '') + '> Bloquée</label></div>' +
        '<div class="solo-btnrow"><button onclick="SoloUI.savePurse(\'' + esc(card.uid) + '\')">Enregistrer</button><button class="ghost" onclick="SoloUI.removePurse(\'' + esc(card.uid) + '\',\'past\')">Défausser dans le Passé</button><button class="ghost" onclick="SoloUI.removePurse(\'' + esc(card.uid) + '\',\'returned\')">Retourner</button><button class="warn" onclick="SoloUI.removePurse(\'' + esc(card.uid) + '\',\'banished\')">Bannir</button></div></div></div></div>';
    });
    return h;
  }

  function citadelTab(g) {
    let h = '<div class="solo-grid2"><div class="solo-panel"><h3>Communauté</h3><div class="solo-form">' + E.SCORE_KEYS.map(function (key) {
      return '<label>' + scoreLabel(key) + ' / 25<input type="number" min="0" max="25" value="' + g.scores[key] + '" onchange="SoloUI.setScore(\'' + key + '\',this.value)"></label>';
    }).join('') + '<label>Niveau de groundshiver<input type="number" min="0" max="99" value="' + g.groundshiver + '" onchange="SoloUI.setGroundshiver(this.value)"></label></div></div>' +
      '<div class="solo-panel"><h3>Sauvegarde du scénario</h3><p class="solo-muted">' + (g.scenarioSaved ? 'Sauvegarde unique déjà utilisée le ' + esc(g.savedAt || '') + '.' : 'Disponible une fois, hors action, dialogue et action obligatoire, figurine sur son Terrain.') + '</p>' +
      '<button onclick="SoloUI.saveScenario()" ' + (g.scenarioSaved ? 'disabled' : '') + '>Sauvegarder le scénario (JSON)</button><button class="ghost" onclick="SoloUI.exportTechnical()">Export technique sans consommation</button>' +
      '<p class="solo-footer-note">Le fichier numérique conserve tout l’état. Pour une sauvegarde physique, appliquez également la procédure de la page 25 du rulebook.</p></div></div>';
    const questOptions = S.quest.map(function (cell, i) { return '<option value="' + i + '">' + esc(cellLabel(cell)) + '</option>'; }).join('');
    h += '<div class="solo-panel"><h3>Objets de quête communs</h3><div class="solo-inline"><select id="citadelQuest" style="max-width:420px"><option value="">Choisir dans la colonne Quête…</option>' + questOptions + '</select><button class="ghost" onclick="SoloUI.importQuest()">Ajouter à la Citadelle</button></div>' +
      (g.citadel.length ? g.citadel.map(function (card, i) { const img = cellImg(card.cell); return '<div class="solo-inline">' + (img ? '<img src="' + img + '" style="width:70px;border-radius:4px" alt="">' : '') + '<span>' + esc(card.label) + '</span><button class="ghost" onclick="SoloUI.returnQuest(' + i + ')">Retourner</button></div>'; }).join('') : '<p class="solo-muted">Aucun objet de quête importé.</p>') + '</div>';
    h += '<div class="solo-panel"><h3>Quêtes secondaires</h3><div class="solo-form"><label>Titre<input id="questTitle" type="text"></label><label>Dialogue et notes<input id="questNotes" type="text"></label></div><div class="solo-btnrow"><button onclick="SoloUI.addQuest()">Ajouter la quête</button></div>' +
      (g.sideQuests.length ? '<table class="solo-table"><tr><th>Titre</th><th>Notes</th><th>Statut</th><th>Initiée</th><th></th></tr>' + g.sideQuests.map(function (q, i) {
        return '<tr><td>' + esc(q.title) + '</td><td>' + esc(q.notes) + '</td><td><select id="quest-status-' + i + '"><option value="active" ' + (q.status === 'active' ? 'selected' : '') + '>Active</option><option value="finished" ' + (q.status === 'finished' ? 'selected' : '') + '>Terminée</option></select></td><td><input id="quest-init-' + i + '" type="checkbox" ' + (q.initiated ? 'checked' : '') + ' style="width:auto"></td><td><button class="ghost" onclick="SoloUI.saveQuest(' + i + ')">Enregistrer</button></td></tr>';
      }).join('') + '</table>' : '<p class="solo-muted">Aucune quête secondaire.</p>') + '</div>';
    h += '<div class="solo-panel"><h3>Notes de campagne et bâtiments</h3><textarea id="soloNotes" rows="5" style="width:100%" placeholder="Bâtiments, Destiny, carte du monde, annotations…">' + esc(g.notes) + '</textarea><div class="solo-btnrow"><button onclick="SoloUI.saveNotes()">Enregistrer les notes</button></div></div>';
    return h;
  }

  function journalTab(g) {
    return '<div class="solo-panel"><h3>Note manuelle</h3><textarea id="journalNote" rows="3" style="width:100%" placeholder="Dialogue, effet de carte, décision…"></textarea><div class="solo-btnrow"><button onclick="SoloUI.addJournalNote()">Ajouter au journal</button><button class="ghost" onclick="SoloUI.exportJournal()">Exporter le journal</button></div></div>' +
      '<div class="solo-panel"><h3>Journal · ' + g.log.length + ' entrées</h3><div class="solo-log">' + g.log.slice().reverse().map(logHtml).join('') + '</div></div>';
  }

  function renderSetup() {
    setupActive = true;
    const previous = game();
    const body = document.getElementById('soloBody');
    const selected = previous ? previous.character.id : (characters()[0] && characters()[0].id);
    const scores = previous ? previous.scores : { influence: 0, knowledge: 0, production: 0, defense: 0 };
    const transfer = E.cardTransferEligibility(previous, selected);
    let h = '<div class="solo-panel"><h3>Nouvelle partie solo</h3><p class="solo-muted">Choisissez un personnage et l’une de ses deux variantes. Le paquet utilise les ' + skills().length + ' cartes Action actuellement intégrées. Les 20 cartes annoncées en plus par le rulebook ne sont pas inventées.</p><div class="solo-character-grid">' + characters().map(function (c) {
      const img = IMG[c.img] || '';
      return '<label class="solo-character ' + (c.id === selected ? 'selected' : '') + '"><input type="radio" name="soloChar" value="' + esc(c.id) + '" ' + (c.id === selected ? 'checked' : '') + ' style="width:auto;position:absolute;right:8px;top:8px" onchange="SoloUI.updateCarryAvailability()"> ' + (img ? '<img src="' + img + '" alt="">' : '') + '<span>' + esc(c.name) + ' · variante ' + c.variant + '<br>' + esc(c.code) + '</span></label>';
    }).join('') + '</div></div>';
    h += '<div class="solo-grid2"><div class="solo-panel"><h3>Scénario et départ</h3><div class="solo-form">' +
      '<label class="wide">Nom du scénario<input id="setupScenario" type="text" value="' + esc(previous ? previous.scenario : 'Scénario solo') + '"></label>' +
      '<label>PV initiaux indiqués par le scénario<input id="setupHp" type="number" min="1" max="99" value="' + (previous ? Math.max(1, previous.hp) : 1) + '"></label>' +
      '<label>Mode de récupération<select id="setupMode"><option value="standard" ' + (!previous || previous.mode === 'standard' ? 'selected' : '') + '>Standard, 1 PV / 2 cartes</option><option value="story" ' + (previous && previous.mode === 'story' ? 'selected' : '') + '>Story, 1 PV / 3 cartes</option><option value="survival" ' + (previous && previous.mode === 'survival' ? 'selected' : '') + '>Survival, 2 PV / 3 cartes</option></select></label>' +
      '<label>Cartes dans la main de départ, 0 à 4<input id="setupHand" type="number" min="0" max="4" value="0"></label>' +
      '<label>Case initiale, 0 à 399, facultatif<input id="setupPosition" type="number" min="0" max="399" value="' + (previous && Number.isInteger(previous.position) ? previous.position : '') + '"></label>' +
      '<label>Niveau de groundshiver<input id="setupGroundshiver" type="number" min="0" max="99" value="' + (previous ? previous.groundshiver : 0) + '"></label></div>' +
      '<p class="solo-footer-note">Les compétences de départ exactes sont données par le scénario. Le tirage initial est aléatoire ; vous pourrez déplacer les cartes par effet dans Main / paquets.</p></div>' +
      '<div class="solo-panel"><h3>Composition du paquet</h3>' + cats().map(function (cat) {
        const count = skills().filter(function (s) { return s.cat === cat.id; }).length;
        return '<label class="solo-checkline"><input type="checkbox" name="soloCat" value="' + esc(cat.id) + '" checked> ' + esc(cat.label) + ' · ' + count + ' cartes</label>';
      }).join('') + '<p class="solo-muted">Les cartes bannies ou défaussées dans la colonne Action existante sont exclues. Cochez les catégories correspondant à la construction demandée par le scénario.</p></div></div>';
    h += '<div class="solo-panel"><h3>Progression de la Citadelle</h3><div class="solo-form">' + E.SCORE_KEYS.map(function (key) {
      return '<label>' + scoreLabel(key) + '<input id="setup-score-' + key + '" type="number" min="0" max="25" value="' + scores[key] + '"></label>';
    }).join('') + '</div><label class="solo-checkline"><input id="setupCarry" type="checkbox" ' + (previous ? 'checked' : '') + '> Conserver les quêtes, objets de Citadelle et notes de la partie précédente</label>' +
      '<label class="solo-checkline"><input id="setupCards" type="checkbox" ' + (transfer.ok ? 'checked' : 'disabled') + '> Conserver le paquet, la main, la défausse, le sac et les cartes bloquées ou bannies</label>' +
      '<p class="solo-footer-note">' + (transfer.ok ? 'La composition par catégories est ignorée si cette option est cochée. Les anciennes actions composées ne sont pas conservées.' : esc(transfer.reason)) + '</p></div>';
    h += '<div class="solo-btnrow"><button onclick="SoloUI.startNew()">Commencer la partie</button>' + (previous ? '<button class="ghost" onclick="SoloUI.cancelSetup()">Annuler</button><button class="warn" onclick="SoloUI.deleteSolo()">Supprimer le mode solo</button>' : '') + '</div>';
    body.innerHTML = h;
  }

  function newSetup() {
    if (game() && !window.confirm('Ouvrir la configuration d’une nouvelle partie ? La partie actuelle reste intacte tant que vous ne cliquez pas sur Commencer.')) return;
    [actionModal, recoveryModal, infoModal, pickerModal].forEach(function (m) { closeModal(m); });
    ensureOverlay(); overlay.style.display = 'flex'; renderSetup();
  }
  function cancelSetup() { setupActive = false; renderMain(); }
  function deleteSolo() {
    if (!window.confirm('Supprimer définitivement l’état solo actuel ? La grille et ses colonnes sont conservées.')) return;
    S.solo = null; S.hand = [null, null, null, null]; setupActive = true; saveS(true); window.render(); renderSetup();
  }

  function updateCarryAvailability() {
    const input = document.getElementById('setupCards');
    const selected = document.querySelector('input[name="soloChar"]:checked');
    if (!input || !selected) return;
    const eligibility = E.cardTransferEligibility(game(), selected.value);
    input.disabled = !eligibility.ok;
    if (!eligibility.ok) input.checked = false;
  }

  function startNew() {
    try {
      const selected = document.querySelector('input[name="soloChar"]:checked');
      if (!selected) throw new Error('Choisissez un personnage.');
      const character = characters().find(function (c) { return c.id === selected.value; });
      const selectedCats = Array.from(document.querySelectorAll('input[name="soloCat"]:checked')).map(function (input) { return input.value; });
      const previous = game();
      const ids = skills().filter(function (s) { return selectedCats.indexOf(s.cat) >= 0 && !S.banned['S' + s.id] && !S.disc['S' + s.id]; }).map(function (s) { return s.id; });
      const carryInput = document.getElementById('setupCards');
      const preserveCards = !!(carryInput && carryInput.checked);
      if (preserveCards) {
        const eligibility = E.cardTransferEligibility(previous, character.id);
        if (!eligibility.ok) throw new Error(eligibility.reason);
      }
      const initialIds = preserveCards ? E.allActionIds(previous) : ids;
      const posValue = document.getElementById('setupPosition').value;
      const position = posValue === '' ? null : Number(posValue);
      if (Number.isInteger(position) && !S.grid[position]) throw new Error('La case initiale doit contenir une carte déjà posée, ou rester vide.');
      const scores = {};
      E.SCORE_KEYS.forEach(function (key) { scores[key] = Number(document.getElementById('setup-score-' + key).value); });
      const g = E.createState(character, {
        scenario: document.getElementById('setupScenario').value,
        hp: Number(document.getElementById('setupHp').value),
        mode: document.getElementById('setupMode').value,
        startingHand: preserveCards ? 0 : Number(document.getElementById('setupHand').value),
        position: position,
        groundshiver: Number(document.getElementById('setupGroundshiver').value),
        scores: scores
      }, initialIds, Math.random);
      if (preserveCards) E.carryCardsBetweenScenarios(previous, g);
      if (previous && document.getElementById('setupCarry').checked) {
        g.citadel = E.copy(previous.citadel || []);
        g.sideQuests = E.copy(previous.sideQuests || []);
        g.notes = previous.notes || '';
      }
      S.solo = g;
      setupActive = false; currentTab = 'action';
      commit(false); renderMain();
    } catch (error) { err(error); }
  }

  function setHp(value) {
    const g = game(); if (!g) return;
    try { E.adjustHp(g, Number(value) - g.hp, Math.random); commit(); if (g.pendingBanish) showBanishModal(); } catch (error) { err(error); renderMain(); }
  }
  function setScore(key, value) {
    const g = game(); if (!g) return;
    try { E.adjustScore(g, key, Number(value) - g.scores[key]); commit(); } catch (error) { err(error); renderMain(); }
  }
  function setGroundshiver(value) {
    const g = game(); if (!g) return;
    g.groundshiver = E.clamp(E.int(value, 0), 0, 99); log('Groundshiver réglé au niveau ' + g.groundshiver + '.'); commit();
  }
  function endTurn() { try { E.endTurn(game()); commit(); } catch (error) { err(error); } }
  function moveCard(id, destination) {
    const g = game(); if (!g) return;
    try {
      if (destination === 'banished' && !window.confirm('Bannir définitivement la carte ' + skillName(id) + ' ?')) return;
      E.moveCard(g, id, destination, Math.random); commit();
    } catch (error) { err(error); renderMain(); }
  }
  function shuffleDeck() {
    const g = game(); if (!g) return;
    g.deck = E.shuffled(g.deck, Math.random); log('Paquet Action mélangé.'); commit();
  }
  function discardTop() {
    const g = game(); if (!g) return;
    try {
      const result = E.discardTop(g, Number(document.getElementById('soloDiscardTop').value), Math.random);
      commit(false); renderMain(); if (result.needsRecovery) openRecovery(false);
    } catch (error) { err(error); }
  }

  function addPurse() {
    const g = game(); if (!g) return;
    try {
      const invIndex = document.getElementById('purseInventory').value;
      const cell = invIndex === '' ? null : S.inv[Number(invIndex)];
      const label = cell ? cellLabel(cell) : document.getElementById('purseLabel').value.trim();
      if (!label) throw new Error('Donnez un nom à la carte ou choisissez une carte Inventaire.');
      const keywords = document.getElementById('purseKeywords').value.split(',').map(function (k) { return k.trim().toUpperCase(); }).filter(Boolean);
      const temporary = document.getElementById('purseTemporary').checked || keywords.indexOf('TEMPORARY') >= 0;
      if (keywords.indexOf('TEMPORARY') < 0 && temporary) keywords.push('TEMPORARY');
      purseCounter += 1;
      E.addPurseCard(g, { uid: 'purse-' + Date.now() + '-' + purseCounter, label: label, weight: Number(document.getElementById('purseWeight').value), keywords: keywords, temporary: temporary, cell: cell });
      if (cell) S.inv.splice(Number(invIndex), 1);
      commit();
    } catch (error) { err(error); }
  }
  function savePurse(uid) {
    const g = game(); if (!g) return;
    const card = g.purse.find(function (c) { return c.uid === uid; }); if (!card) return;
    card.weight = Math.max(0, E.int(document.getElementById('purse-w-' + uid).value, 0));
    card.keywords = document.getElementById('purse-k-' + uid).value.split(',').map(function (k) { return k.trim().toUpperCase(); }).filter(Boolean);
    card.temporary = document.getElementById('purse-t-' + uid).checked || card.keywords.indexOf('TEMPORARY') >= 0;
    card.blocked = document.getElementById('purse-b-' + uid).checked;
    log('Carte de sac mise à jour : ' + card.label + ', poids ' + card.weight + (card.blocked ? ', bloquée' : '') + '.'); commit();
  }
  function removePurse(uid, destination) {
    const g = game(); if (!g) return;
    try {
      const card = g.purse.find(function (c) { return c.uid === uid; });
      if (destination === 'banished' && !window.confirm('Bannir cette carte du sac ?')) return;
      if (card && card.blocked && destination === 'past' && !window.confirm('Cette carte est bloquée. Confirmez que son icône autorise sa défausse.')) return;
      E.removePurseCard(g, uid, destination); commit();
    } catch (error) { err(error); }
  }

  function importQuest() {
    const g = game(); if (!g) return;
    const index = document.getElementById('citadelQuest').value;
    if (index === '') { err('Choisissez une carte dans la colonne Quête.'); return; }
    const cell = S.quest[Number(index)];
    g.citadel.push({ uid: 'quest-' + Date.now(), label: cellLabel(cell), cell: cell });
    S.quest.splice(Number(index), 1); log('Objet de quête ajouté à la Citadelle : ' + cellLabel(cell) + '.', 'quest'); commit();
  }
  function returnQuest(index) {
    const g = game(); if (!g || !g.citadel[index]) return;
    if (!window.confirm('Retourner cet objet de quête dans son paquet d’origine ?')) return;
    const card = g.citadel.splice(index, 1)[0]; g.returned.push(card); log('Objet de quête retourné : ' + card.label + '.', 'quest'); commit();
  }
  function addQuest() {
    const g = game(); if (!g) return;
    try { E.addSideQuest(g, document.getElementById('questTitle').value, document.getElementById('questNotes').value); commit(); } catch (error) { err(error); }
  }
  function saveQuest(index) {
    const g = game(); if (!g) return;
    try {
      E.setSideQuestStatus(g, index, document.getElementById('quest-status-' + index).value, document.getElementById('quest-init-' + index).checked);
      commit();
    } catch (error) { err(error); }
  }
  function saveNotes() { const g = game(); if (!g) return; g.notes = document.getElementById('soloNotes').value; log('Notes de Citadelle mises à jour.'); commit(); }
  function addJournalNote() {
    const g = game(); if (!g) return;
    const text = document.getElementById('journalNote').value.trim(); if (!text) return;
    log(text); commit();
  }

  function makeModal(className, html) {
    const modal = document.createElement('div');
    modal.className = 'solo-overlay ' + className;
    modal.innerHTML = '<div class="solo-modal-box">' + html + '</div>';
    document.body.appendChild(modal);
    return modal;
  }
  function closeModal(modal) { if (modal) { modal.style.display = 'none'; if (typeof modal.remove === 'function') modal.remove(); } }

  function showActionSetup(preserveDraft) {
    const g = game(); if (!g || g.action || g.defeat) return;
    if (!preserveDraft) mandatoryDraft = null;
    const draft = mandatoryDraft;
    closeModal(actionModal);
    const gear = g.hand.map(function (id) { return { uid: id, label: skillName(id), keywords: [], img: skillImg(id) }; }).concat(g.purse.filter(function (c) { return !c.blocked; }).map(function (c) { return { uid: c.uid, label: c.label, keywords: c.keywords, img: cellImg(c.cell) }; }));
    let h = '<h3>Nouvelle action · Gear up et Draw</h3><div class="solo-form">' +
      '<label class="wide">Nom de l’action<input id="actionName" type="text" value="Action solo"></label>' +
      '<label class="wide">Carte source dans la main ou le sac<select id="actionSource"><option value="">Terrain, événement, dialogue ou autre source</option>' + gear.map(function (c) { return '<option value="' + esc(c.uid) + '">' + esc(c.label) + '</option>'; }).join('') + '</select></label>' +
      '<label>Type<select id="actionType"><option value="simple">Simple</option><option value="compound">Composée</option></select></label>' +
      '<label>Coût par défaut<input id="actionDefaultCost" type="number" min="0" value="1"></label>' +
      '<label>Modificateur de coût, négatif ou positif<input id="actionCostModifier" type="number" value="0"></label>' +
      '<label>Tirage(s) supplémentaire(s)<input id="actionAdditional" type="number" min="0" value="0"></label>' +
      '<label>Difficulté ou valeur initiale du dé<input id="actionDifficulty" type="number" min="0" value="1"></label>' +
      '<label>Ligne actuelle<input id="actionRow" type="number" min="1" value="1"></label>' +
      '<label>Dernière ligne<input id="actionMaxRow" type="number" min="1" value="1"></label>' +
      '<label>Bonus de cartes chain<input id="actionChainBonus" type="number" min="0" value="0"></label></div>' +
      '<div class="solo-inline"><label class="solo-checkline"><input id="actionChain" type="checkbox"> Coût avec icône chain</label><label class="solo-checkline"><input id="actionMandatory" type="checkbox"> Action obligatoire, contour rouge</label></div>' +
      '<h4>Gear up : cartes sélectionnées</h4><p class="solo-muted">La carte source choisie est sélectionnée automatiquement. Vérifiez les conditions et effets obligatoires sur les images. Deux mots-clés identiques sont refusés.</p>';
    if (!gear.length) h += '<p class="solo-muted">Aucune carte de main ou de sac disponible à sélectionner.</p>';
    gear.forEach(function (card, i) {
      h += '<div class="solo-result-row">' + (card.img ? '<img src="' + card.img + '" alt="">' : '<div></div>') + '<div><label class="solo-checkline"><input type="checkbox" id="gear-' + i + '" value="' + esc(card.uid) + '"> Sélectionner ' + esc(card.label) + '</label><label>Mots-clés<input id="gear-k-' + i + '" type="text" value="' + esc(card.keywords.join(', ')) + '" placeholder="Aucun pour une Skill"></label></div></div>';
    });
    h += '<div class="solo-form"><label class="wide">Notes de préparation<textarea id="actionNotes" rows="2"></textarea></label></div><div class="solo-btnrow"><button onclick="SoloUI.beginAction()">Payer le coût et tirer</button><button class="ghost" onclick="SoloUI.closeAction()">Annuler</button></div>';
    actionModal = makeModal('solo-action-overlay', h); actionModal.style.display = 'flex';
    actionModal._gear = gear;
    if (draft) {
      const sourceSelect = document.getElementById('actionSource');
      if (!gear.some(function (card) { return card.uid === draft.key; })) {
        const option = document.createElement('option'); option.value = draft.key; option.textContent = 'Source mémorisée : ' + draft.key; sourceSelect.appendChild(option);
      }
      document.getElementById('actionName').value = 'Reprise : ' + (draft.memory.name || draft.key);
      sourceSelect.value = draft.key;
      document.getElementById('actionType').value = 'compound';
      document.getElementById('actionDefaultCost').value = draft.memory.defaultCost || 0;
      document.getElementById('actionDifficulty').value = draft.memory.dieValue;
      document.getElementById('actionRow').value = draft.memory.row;
      document.getElementById('actionMaxRow').value = draft.memory.maxRow || draft.memory.row;
      document.getElementById('actionChain').checked = !!draft.memory.chain;
      document.getElementById('actionChainBonus').value = draft.memory.chainBonus || 0;
      document.getElementById('actionMandatory').checked = !!draft.mandatory;
    }
  }

  function beginAction() {
    const g = game(); if (!g || !actionModal) return;
    try {
      const gear = actionModal._gear || [];
      const selected = [];
      gear.forEach(function (card, i) {
        if (document.getElementById('gear-' + i).checked) selected.push({ uid: card.uid, keywords: document.getElementById('gear-k-' + i).value.split(',').map(function (k) { return k.trim(); }).filter(Boolean) });
      });
      const sourceId = document.getElementById('actionSource').value;
      if (sourceId && !selected.some(function (c) { return c.uid === sourceId; })) {
        const source = gear.find(function (c) { return c.uid === sourceId; });
        selected.push({ uid: sourceId, keywords: source ? source.keywords : [] });
      }
      E.beginAction(g, {
        name: document.getElementById('actionName').value,
        sourceId: sourceId,
        type: document.getElementById('actionType').value,
        defaultCost: Number(document.getElementById('actionDefaultCost').value),
        costModifier: Number(document.getElementById('actionCostModifier').value),
        additionalDraw: Number(document.getElementById('actionAdditional').value),
        difficulty: Number(document.getElementById('actionDifficulty').value),
        row: Number(document.getElementById('actionRow').value),
        maxRow: Number(document.getElementById('actionMaxRow').value),
        chain: document.getElementById('actionChain').checked,
        chainBonus: Number(document.getElementById('actionChainBonus').value),
        mandatory: document.getElementById('actionMandatory').checked,
        resumeMandatory: !!(mandatoryDraft && mandatoryDraft.mandatory),
        selected: selected,
        notes: document.getElementById('actionNotes').value
      }, Math.random);
      mandatoryDraft = null;
      commit(false); closeModal(actionModal); renderMain();
      if (g.recovery) openRecovery(false); else openActionResult();
    } catch (error) { err(error); }
  }

  function openActionResult() {
    const g = game(); if (!g || !g.action) return;
    if (g.action.phase !== 'result') { if (g.recovery) openRecovery(false); return; }
    closeModal(actionModal);
    const a = g.action;
    let h = '<h3>' + esc(a.name) + ' · Result et Consequence</h3><p class="solo-muted">Coût payé : ' + a.cost + '. Tirages supplémentaires : ' + a.additionalDraw + '. Difficulté actuelle : ' + a.difficulty + '. ' + (a.chain ? 'Chain : au maximum ' + (a.defaultCost + a.chainBonus) + ' cartes avec étoiles peuvent être comptées.' : 'Pas de limite chain.') + '</p>';
    if (!a.drawn.length) h += '<div class="solo-panel"><p>Coût total de zéro : aucune carte tirée. Saisissez éventuellement un bonus manuel dans les conséquences ou résolvez directement avec zéro succès.</p></div>';
    a.drawn.forEach(function (id, i) {
      h += '<div class="solo-result-row"><img src="' + skillImg(id) + '" alt=""><div><h4>' + esc(skillName(id)) + '</h4><div class="solo-result-fields">' +
        '<label>Étoiles pleines comptées<input id="r-full-' + i + '" type="number" min="0" value="0"></label><label>Demi-gauches comptées<input id="r-left-' + i + '" type="number" min="0" value="0"></label><label>Demi-droites comptées<input id="r-right-' + i + '" type="number" min="0" value="0"></label><label>Success bonus<input id="r-bonus-' + i + '" type="number" min="0" value="0"></label>' +
        '<label>Icônes de classe A<input id="r-class-a-' + i + '" type="number" min="0" value="0"></label><label>Icônes de classe B<input id="r-class-b-' + i + '" type="number" min="0" value="0"></label><label>Icônes wildcard / autres<input id="r-class-c-' + i + '" type="number" min="0" value="0"></label>' +
        '<label class="solo-checkline"><input id="r-count-' + i + '" type="checkbox" checked> Compter les succès</label><label class="solo-checkline"><input id="r-keep-' + i + '" type="checkbox"> Conserver en main</label></div></div></div>';
    });
    h += '<div class="solo-panel"><h3>Conséquence manuelle</h3><div class="solo-form"><label class="wide">Texte si réussite<textarea id="consSuccess" rows="2"></textarea></label><label class="wide">Texte si échec<textarea id="consFailure" rows="2"></textarea></label>' +
      '<label>Bonus global de succès<input id="consBonus" type="number" min="0" value="0"></label><label>Modification de PV, négative ou positive<input id="consHp" type="number" value="0"></label>' + E.SCORE_KEYS.map(function (key) { return '<label>Delta ' + scoreLabel(key) + '<input id="cons-score-' + key + '" type="number" value="0"></label>'; }).join('') + '</div>';
    if (a.type === 'compound') h += '<h4>Action composée</h4><div class="solo-form"><label>Ligne suivante<input id="consNextRow" type="number" min="' + (a.row + 1) + '" value="' + Math.min(a.maxRow, a.row + 1) + '"></label><label>Difficulté de la ligne suivante<input id="consNextDifficulty" type="number" min="1" value="1"></label><label class="wide solo-checkline"><input id="consFinished" type="checkbox"> Action composée terminée après cette réussite</label></div><p class="solo-muted">En cas d’échec, le dé conserve sa valeur réduite. En cas de réussite, la ligne suivante est mémorisée. Une action obligatoire est automatiquement marquée à reprendre tant qu’elle n’est pas terminée.</p>';
    h += '</div><div class="solo-btnrow"><button onclick="SoloUI.resolveAction()">Calculer et appliquer la conséquence</button><button class="warn" onclick="SoloUI.cancelAction()">Annuler manuellement</button></div><p class="solo-footer-note">Les icônes de classe sont journalisées pour vous aider à appliquer les conversions manuelles. Le bonus de succès saisie par carte doit inclure ces conversions et les autres effets autorisés.</p>';
    actionModal = makeModal('solo-action-overlay', h); actionModal.style.display = 'flex';
  }

  function resolveAction() {
    const g = game(); if (!g || !g.action || !actionModal) return;
    try {
      const a = g.action;
      const results = a.drawn.map(function (id, i) {
        return { uid: id, full: Number(document.getElementById('r-full-' + i).value), left: Number(document.getElementById('r-left-' + i).value), right: Number(document.getElementById('r-right-' + i).value), bonusSuccess: Number(document.getElementById('r-bonus-' + i).value), counted: document.getElementById('r-count-' + i).checked, classes: { fight: Number(document.getElementById('r-class-a-' + i).value), move: Number(document.getElementById('r-class-b-' + i).value), other: Number(document.getElementById('r-class-c-' + i).value) } };
      });
      const scores = {};
      E.SCORE_KEYS.forEach(function (key) { scores[key] = Number(document.getElementById('cons-score-' + key).value); });
      const outcome = E.resolveAction(g, results, {
        successText: document.getElementById('consSuccess').value,
        failureText: document.getElementById('consFailure').value,
        bonusSuccess: Number(document.getElementById('consBonus').value),
        hpDelta: Number(document.getElementById('consHp').value),
        scores: scores,
        keep: a.drawn.filter(function (id, i) { return document.getElementById('r-keep-' + i).checked; }),
        nextRow: a.type === 'compound' ? Number(document.getElementById('consNextRow').value) : 0,
        nextDifficulty: a.type === 'compound' ? Number(document.getElementById('consNextDifficulty').value) : 1,
        finished: a.type === 'compound' ? document.getElementById('consFinished').checked : true
      }, Math.random);
      commit(false); closeModal(actionModal); renderMain();
      if (g.pendingBanish) showBanishModal(); else showOutcome(outcome);
    } catch (error) { err(error); }
  }

  function cancelAction() {
    const g = game(); if (!g || !g.action) return;
    if (!window.confirm('Annuler cette action et défausser les cartes déjà tirées ? Vérifiez que la carte ou le scénario autorise cette annulation.')) return;
    E.cancelAction(g); commit(false); closeModal(actionModal); closeModal(recoveryModal); renderMain();
  }
  function closeAction() { closeModal(actionModal); }

  function showOutcome(outcome) {
    closeModal(infoModal);
    const s = outcome.successes;
    const html = '<h3 class="' + (outcome.success ? 'solo-success' : 'solo-failure') + '">' + (outcome.success ? 'Réussite' : 'Échec') + '</h3><p>' + s.total + ' succès pour ' + outcome.difficulty + ' requis.</p><p class="solo-muted">' + s.full + ' étoile(s) pleine(s) + ' + s.halfStars + ' paire(s) de demi-étoiles + ' + s.bonus + ' bonus. Cartes comptées avec étoiles : ' + s.countedCards + '.</p>' +
      (outcome.compoundRemaining ? '<p>Valeur du dé conservée : ' + outcome.compoundRemaining + '.</p>' : '') + (outcome.nextMemory ? '<p>Prochaine ligne : ' + outcome.nextMemory.row + ', difficulté ' + outcome.nextMemory.dieValue + '.</p>' : '') +
      '<p class="solo-muted">' + outcome.kept.length + ' carte(s) conservée(s), ' + outcome.discarded.length + ' défaussée(s).</p><div class="solo-btnrow"><button onclick="SoloUI.closeInfo()">Continuer</button></div>';
    infoModal = makeModal('solo-recovery-overlay', html); infoModal.style.display = 'flex';
  }
  function closeInfo() { closeModal(infoModal); }

  function openRecovery(voluntary) {
    const g = game(); if (!g || g.defeat) return;
    if (!g.recovery) E.beginRecovery(g, false, voluntary ? 'voluntary' : 'manual');
    closeModal(recoveryModal);
    const required = !!g.recovery.required;
    const max = Math.min(g.discard.length, E.maxRecoveryCards(g));
    const pending = g.pending ? g.pending.remaining : 0;
    const suggested = required ? Math.max(1, Math.min(max, pending || 1)) : Math.min(max, 2);
    const html = '<h3>Récupération · ' + modeLabel(g.mode) + '</h3><p class="solo-muted">Défausse : ' + g.discard.length + ' cartes. PV : ' + g.hp + '. ' + (required ? 'Récupération imposée par un tirage insuffisant : ' + pending + ' carte(s) restent à tirer.' : 'Récupération volontaire.') + '</p>' +
      '<div class="solo-inline"><label>Cartes prises au hasard dans la défausse <input id="recoveryCount" class="solo-num" type="number" min="' + (required ? 1 : 0) + '" max="' + max + '" value="' + suggested + '" oninput="SoloUI.updateRecoveryCost()"></label><button onclick="SoloUI.performRecovery()">Mélanger et payer</button><button class="ghost" onclick="SoloUI.closeRecovery()">Fermer</button></div>' +
      '<p id="recoveryCost" class="solo-stat bad"></p><p class="solo-footer-note">Standard : ceil(n/2) PV. Story : ceil(n/3) PV. Survival : ceil(2n/3) PV. Le coût ne peut pas dépasser les PV disponibles. Si le personnage tombe inconscient, la défaite solo est immédiate.</p>';
    recoveryModal = makeModal('solo-recovery-overlay', html); recoveryModal.style.display = 'flex'; updateRecoveryCost();
  }
  function showRecoveryResult(result) {
    closeModal(infoModal);
    const html = '<h3>Récupération terminée</h3><p>' + result.count + ' carte(s) mélangée(s) au paquet pour un coût de ' + result.cost + ' PV.</p>' + (result.needsRecovery ? '<p class="solo-failure">Le tirage reste insuffisant : une nouvelle récupération est requise.</p>' : '') + '<div class="solo-btnrow"><button onclick="SoloUI.closeInfo()">Continuer</button></div>';
    infoModal = makeModal('solo-recovery-overlay', html); infoModal.style.display = 'flex';
  }
  function updateRecoveryCost() {
    const g = game(); const input = document.getElementById('recoveryCount'); const label = document.getElementById('recoveryCost'); if (!g || !input || !label) return;
    const n = Math.max(0, E.int(input.value, 0));
    label.textContent = n + ' carte(s) : coût ' + E.recoveryCost(n, g.mode) + ' PV, maximum autorisé ' + E.maxRecoveryCards(g) + ' cartes.';
  }
  function performRecovery() {
    const g = game(); if (!g) return;
    try {
      const result = E.performRecovery(g, Number(document.getElementById('recoveryCount').value), Math.random);
      commit(false); closeModal(recoveryModal); renderMain();
      if (g.pendingBanish) showBanishModal();
      else if (g.recovery) openRecovery(false);
      else if (g.action && g.action.phase === 'result') openActionResult();
      else showRecoveryResult(result);
    } catch (error) { err(error); }
  }
  function closeRecovery() {
    const g = game();
    if (g && g.recovery && g.recovery.required) { err('Cette récupération est obligatoire. Choisissez au moins une carte ou annulez manuellement l’action si les règles le permettent.'); return; }
    if (g && !g.pending) { g.recovery = null; commit(false); }
    closeModal(recoveryModal); renderMain();
  }

  function showBanishModal() {
    const g = game(); if (!g || !g.pendingBanish) return;
    closeModal(infoModal);
    const html = '<h3>Inconscience : choisir une carte à bannir</h3><p class="solo-muted">' + g.unconsciousHand.length + ' carte(s) ont été tirées après le mélange de la défausse. Bannissez-en une. Les autres sont conservées pour un éventuel retour à la Citadelle. La défaite solo est déjà déclarée.</p><div class="solo-card-grid">' + g.unconsciousHand.map(function (id) {
      return '<label class="solo-card"><input type="radio" name="unconsciousBanish" value="' + esc(id) + '" style="width:auto"><img src="' + skillImg(id) + '" alt=""><div class="solo-cardname">' + esc(skillName(id)) + '</div></label>';
    }).join('') + '</div><div class="solo-btnrow"><button onclick="SoloUI.confirmBanish()">Bannir la carte choisie</button></div>';
    infoModal = makeModal('solo-recovery-overlay', html); infoModal.style.display = 'flex';
  }
  function confirmBanish() {
    const g = game(); if (!g) return;
    const selected = document.querySelector('input[name="unconsciousBanish"]:checked');
    if (!selected) { err('Choisissez une carte à bannir.'); return; }
    try { E.banishAfterUnconscious(g, selected.value); commit(false); closeModal(infoModal); renderMain(); } catch (error) { err(error); }
  }

  function openCardPicker(destination) {
    const g = game(); if (!g) return;
    pickerDestination = destination;
    closeModal(pickerModal);
    pickerModal = makeModal('solo-action-overlay', '<div id="soloPickerContent"></div>'); pickerModal.style.display = 'flex';
    renderCardPicker();
  }
  function renderCardPicker() {
    if (!pickerModal) return;
    const content = pickerModal.querySelector('#soloPickerContent');
    const filtered = skills().filter(function (s) { return s.cat === pickerCategory; });
    content.innerHTML = '<h3>Choisir une carte Action · destination : ' + esc(pickerDestination) + '</h3><div class="solo-inline"><label>Catégorie<select id="pickerCategory" onchange="SoloUI.setPickerCategory(this.value)">' + cats().map(function (c) { return '<option value="' + esc(c.id) + '" ' + (c.id === pickerCategory ? 'selected' : '') + '>' + esc(c.label) + '</option>'; }).join('') + '</select></label><button class="ghost" onclick="SoloUI.closePicker()">Fermer</button></div><p class="solo-muted">La carte est déplacée depuis sa zone actuelle. Si elle était exclue du paquet initial, elle est introduite par un effet de jeu. Vérifiez que cet effet vous autorise à la choisir.</p><div class="solo-card-grid">' + filtered.map(function (s) {
      return '<div class="solo-card"><img src="' + skillImg(s.id) + '" alt=""><div class="solo-cardname">' + esc(skillName(s.id)) + '</div><button onclick="SoloUI.pickCard(\'' + esc(s.id) + '\')">Choisir</button></div>';
    }).join('') + '</div>';
  }
  function setPickerCategory(value) { pickerCategory = value; renderCardPicker(); }
  function closePicker() { closeModal(pickerModal); }
  function pickCard(id) {
    const g = game(); if (!g) return;
    try {
      if (g.banished.indexOf(id) >= 0 && !window.confirm('Cette carte est bannie. Un effet explicite doit autoriser son retour. Continuer ?')) return;
      if (E.allActionIds(g).indexOf(id) < 0) { g.deck.push(id); log('Carte ' + id + ' introduite dans la partie par effet.'); }
      E.moveCard(g, id, pickerDestination, Math.random); closeModal(pickerModal); commit();
    } catch (error) { err(error); }
  }

  function startPlacement() {
    const g = game(); if (!g || g.action || g.defeat) return;
    gridMode = 'place'; close(); gridMode = 'place'; window.render();
    window.alert('Cliquez sur une case contenant la carte Terrain où placer la figurine.');
  }
  function startMove() {
    const g = game(); if (!g || g.action || g.defeat || !Number.isInteger(g.position)) return;
    if (E.carriedWeight(g) > g.character.maxWeight) { err('Poids supérieur au maximum : déplacement interdit.'); return; }
    if (!E.handLimitRespected(g)) { err('Défaussez les excès de main avant de vous déplacer.'); return; }
    gridMode = 'move'; close(); gridMode = 'move'; window.render();
    window.alert('Cliquez sur une case orthogonale adjacente. Confirmez ensuite qu’il s’agit bien d’un Terrain révélé.');
  }

  function handleGridClick(index) {
    const g = game(); const mode = gridMode; gridMode = null;
    if (!g || !mode) return false;
    try {
      if (mode === 'place') E.placeFigure(g, index, S.grid);
      else {
        if (!window.confirm('Confirmez que la case ' + index + ' est un Terrain révélé orthogonalement adjacent ?')) { window.render(); return true; }
        E.moveTo(g, index, S.grid, { faceRequired: true });
      }
      commit(false); open();
    } catch (error) { err(error); window.render(); open(); }
    return true;
  }

  function drawGridOverlay() {
    const g = game(); if (!g || !g.started) return;
    if (Number.isInteger(g.position)) {
      const cell = document.getElementById('c' + g.position);
      if (cell) {
        cell.classList.add('solo-figure-origin');
        const token = document.createElement('div'); token.className = 'solo-figure';
        token.style.background = g.character.color; token.textContent = g.character.name.slice(0, 2).toUpperCase();
        token.title = g.character.name + ' · ' + g.hp + ' PV'; cell.appendChild(token);
      }
    }
    if (gridMode === 'move' && Number.isInteger(g.position)) E.adjacentIndices(g.position).forEach(function (i) {
      const cell = document.getElementById('c' + i); if (cell && S.grid[i]) cell.classList.add('solo-target');
    });
  }

  function saveScenario() {
    const g = game(); if (!g) return;
    try { E.markScenarioSaved(g); commit(false); exportTechnical(); renderMain(); }
    catch (error) { err(error); }
  }
  function exportTechnical() {
    syncHand(); saveS(true);
    if (typeof window.exportSave === 'function') window.exportSave();
    else err('La fonction exportSave de la grille est absente.');
  }
  function exportJournal() {
    const g = game(); if (!g) return;
    const text = ['THE 7TH CITADEL - ' + g.character.name + ' - ' + g.scenario, 'Export du ' + new Date().toISOString(), ''].concat(g.log.map(function (entry) { return '[' + entry.at + '] Tour ' + entry.turn + ' - ' + entry.text; })).join('\n');
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = '7th-citadel-journal-solo.txt'; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
  }

  function resumeCompound(key, mandatory) {
    const g = game(); if (!g || g.action || !g.compound[key]) return;
    mandatoryDraft = { key: key, memory: E.copy(g.compound[key]), mandatory: !!mandatory };
    showActionSetup(true);
  }
  function resumeMandatory() {
    const g = game(); if (!g || g.action) return;
    const entries = Object.keys(g.compound);
    if (!entries.length) { g.mandatoryPending = false; log('Aucune action composée mémorisée. Marqueur obligatoire levé manuellement.', 'warning'); commit(); return; }
    resumeCompound(entries[entries.length - 1], true);
  }

  function install() {
    if (installed) return; installed = true;
    if (typeof S !== 'undefined' && !S.solo) S.solo = null;
    const originalRender = window.render;
    window.render = function () { originalRender(); drawGridOverlay(); };
    const originalClick = window.clickCell;
    window.clickCell = function (index) { if (gridMode && handleGridClick(index)) return; return originalClick(index); };
    if (typeof window.openDialogues === 'function') {
      const originalOpenDialogues = window.openDialogues;
      window.openDialogues = function () { const g = game(); if (g) { g.dialogueOpen = true; saveS(true); } return originalOpenDialogues(); };
      const originalCloseDialogues = window.closeDialogues;
      window.closeDialogues = function () { const g = game(); if (g) { g.dialogueOpen = false; saveS(true); } return originalCloseDialogues(); };
    }
    document.addEventListener('keydown', function (event) {
      if (event.key !== 'Escape') return;
      if (infoModal && infoModal.style.display === 'flex') closeModal(infoModal);
      else if (pickerModal && pickerModal.style.display === 'flex') closeModal(pickerModal);
      else if (actionModal && actionModal.style.display === 'flex') closeModal(actionModal);
      else if (overlay && overlay.style.display === 'flex') close();
    });
    window.render();
  }

  window.SoloUI = {
    open: open, close: close, tab: tab, newSetup: newSetup, cancelSetup: cancelSetup, deleteSolo: deleteSolo,
    startNew: startNew, updateCarryAvailability: updateCarryAvailability, setHp: setHp, setScore: setScore, setGroundshiver: setGroundshiver, endTurn: endTurn,
    moveCard: moveCard, shuffleDeck: shuffleDeck, discardTop: discardTop,
    addPurse: addPurse, savePurse: savePurse, removePurse: removePurse,
    importQuest: importQuest, returnQuest: returnQuest, addQuest: addQuest, saveQuest: saveQuest, saveNotes: saveNotes,
    addJournalNote: addJournalNote, exportJournal: exportJournal,
    showActionSetup: showActionSetup, beginAction: beginAction, openActionResult: openActionResult,
    resolveAction: resolveAction, cancelAction: cancelAction, closeAction: closeAction, closeInfo: closeInfo,
    openRecovery: openRecovery, updateRecoveryCost: updateRecoveryCost, performRecovery: performRecovery, closeRecovery: closeRecovery,
    confirmBanish: confirmBanish, openCardPicker: openCardPicker, setPickerCategory: setPickerCategory,
    closePicker: closePicker, pickCard: pickCard, startPlacement: startPlacement, startMove: startMove,
    saveScenario: saveScenario, exportTechnical: exportTechnical, resumeMandatory: resumeMandatory, resumeCompound: resumeCompound
  };
  install();
})();
