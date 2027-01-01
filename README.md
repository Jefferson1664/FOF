# Fields of Fire — Local Turn Assistant

Assistant local et autonome pour Fields of Fire Deluxe. Ouvrir `index.html` directement ou lancer `python3 -m http.server 8000` puis ouvrir `http://localhost:8000`.

## Version 0.5.0

Cette version étend l'architecture de mission à l'ensemble des campagnes intégrées au projet : Normandy, Keep Up The Fire!, Naktong River, Heartbreak Ridge et Vietnam.

Le sélecteur de campagne adapte désormais la liste des scénarios. Les dossiers de mission affichent le type, la durée, la visibilité, la carte, l'objectif, les Potential Contact et les principales particularités du scénario. Le moteur de séquence reste commun aux campagnes.

Le système de Potential Contact utilise les tables spécifiques aux missions lorsqu'elles sont encodées. Keep Up The Fire! dispose de ses packages allemands et de sa table Friendly Higher HQ Events. Les autres campagnes disposent de leurs tables de correspondance PC A/B/C ; lorsque le contenu détaillé d'un Enemy Force Package n'est pas encore transcrit dans l'interface, le numéro du package est affiché afin d'utiliser directement le tableau du livret de mission.

Les explications de phase sont présentées sous forme de paragraphes et restent centrées sur les règles pertinentes à la phase. Le site ne demande jamais de saisir un numéro de carte Action.

## Sources du projet

- Series Rules — 3rd Edition
- Errata & Clarifications — May 10, 2025
- Normandy Campaign
- Naktong River Campaign
- Heartbreak Ridge Campaign
- Vietnam Campaign
- Keep Up The Fire! stand-alone mission
- Player Aids et Field Manuals intégrés au projet

## Limite volontaire de cette version

Les tables détaillées de Friendly/Enemy Higher HQ Events et les descriptions complètes des Enemy Force Packages ne sont pas encore transcrites pour chaque mission de toutes les campagnes. Aucune donnée non vérifiée n'est inventée : lorsque l'interface ne possède pas encore la table détaillée, elle indique de revenir au livret de mission.


## v0.5.2

- Traduction complète de la phase 3.1 Friendly Higher HQ dans l’interface.
- Traduction française de toutes les entrées des tables Friendly Higher HQ actuellement intégrées.
- Conservation des termes de jeu officiels (CO HQ, BN HQ, Commands, PC Marker, R#, etc.) lorsque nécessaire.

## v0.5.1
- Ajout de la campagne **Battle of the Bulge** issue des *Missions Living Rules 2025*.
- 7 missions intégrées avec type, durée, visibilité, objectifs, Potential Contact, Enemy Activity/Experience et particularités de mission.
- La campagne est disponible dans le sélecteur avec les autres campagnes.


## v0.7.1 — Tables missionnelles complètes
- Reconstruction des tables propres à chaque mission à partir des livrets de campagne intégrés.
- Tables intégrées selon disponibilité : appui-feu, événements HQ supérieur ami, événements HQ supérieur ennemi, packages de forces ennemies/allemands, packages de contact, table de déclenchement des attaques, contre-attaque PC A et placement des unités/packages.
- Affichage contextuel des tables dans les phases concernées et accès à l’ensemble du dossier des tables de la mission.
- Traduction française des tableaux, avec conservation des termes techniques officiels de Fields of Fire (VOF, PDF, PC A, R#, LOS, Exposed, Pinned, Commands, etc.).
- Données de mission issues des livrets intégrés au projet, notamment Normandy, Heartbreak Ridge, Naktong River, Vietnam, Battle of the Bulge et Keep Up The Fire!.


### v0.7.1
- Les « tables complètes » sont maintenant rendues comme de véritables tableaux HTML avec colonnes et la même fonte que l’interface.
- Le déroulement détaillé des phases utilise de nouveau des listes à puces.


## v0.7.2
- Ajout d’un bouton « Séquence précédente » à côté du bouton de progression pour chaque séquence.
- La navigation arrière fonctionne également à l’intérieur des sous-séquences de la Mutual Combat Phase (3.7).
- En début de tour, le retour précédent ramène à la dernière phase du tour précédent.


## v0.7.3

- 3.7.4 : ajout d’une table de référence des résultats de combat.
- Conservation des références officielles `MISS`, `PIN`, `HIT`, `C`, `P`, `L`, `F` et `A`.
- Explications des effets entièrement présentées en français.


## v0.7.4
- Suppression de la colonne latérale gauche de l'interface.
- L'espace principal utilise désormais toute la largeur disponible.


## v0.7.4
Correction des tables 3.7 : les German/Enemy Force Packages conservent désormais toutes les lignes et les colonnes, y compris les variantes N/D et les mentions entre parenthèses. La table Package Placement détecte également les différents formats utilisés par les livrets de campagne (Package de forces, German Contact Package Placement Tables et Contact Column).


## v0.7.6
- Vérification des tables de packages pour l'ensemble des campagnes et scénarios.
- Ajout des NVA Enemy Packages manquants pour les missions Vietnam 5, 6 et 7 (7A/7B).
- Ajout de l'information de placement des packages pour Heartbreak Ridge, où le placement est toujours droit devant.
- Version affichée dans l'écran « Commencer la partie » portée à 0.7.5.


## v0.7.6
Vérification des tables de mission à partir des tableaux PDF structurés pour toutes les missions : Enemy Higher HQ Events, Enemy Force Packages et, lorsqu’elle existe, Package Placement. Les cellules sont désormais conservées intégralement et rendues en véritables colonnes sans troncature.

## The 7th Citadel : assistant solo v2.24

- Application : https://jefferson1664.github.io/FOF/
- Fichier maître : `index.html`. Les prochaines versions sont à modifier dans ce fichier uniquement.
- Version 2.24 : le lecteur interactif du Livre des dialogues propose les boutons « ← Page » et « Page → » pour parcourir manuellement les 84 pages utiles, de 4 à 87. Cette navigation permet de lire la suite d’un paragraphe réparti sur plusieurs pages. Le paragraphe courant et l’historique Retour sont conservés ; le surlignage et le défilement automatique ne s’appliquent que lorsque la page contenant le début du paragraphe est affichée. Les renvois imprimés restent cliquables sur chaque page consultée, le zoom est conservé et les boutons sont désactivés aux limites du livre. Les chargements asynchrones sont protégés contre les réponses arrivant dans le désordre. Validation simulée sous Node : 821 contrôles fonctionnels, sans essai sur iPad physique ni capture navigateur.
- Version 2.23 : dans « Personnage », chaque carte Action bloquée porte un bouton « Débloquer » qui la transfère vers le premier emplacement libre de la main, puis synchronise la résolution, les rendus et la sauvegarde. Si la main est pleine, le transfert est refusé sans aucune mutation. Sur les rectos Aventure, variantes et Exploration, 180 rectangles blancs numérotés répartis sur 128 images de cartes ouvrent maintenant le Livre des dialogues sans retourner la carte ni déplacer la grille. Le lecteur interactif couvre 603 paragraphes et 485 renvois : paragraphe cible surligné et scrollé dans la vue, renvois cliquables, historique Retour, zoom de 50 à 300 %, ajustement, fermeture par bouton ou touche Échap. Les 84 pages utiles sont servies à la demande en 28 fragments de trois pages, sans alourdir le chargement initial. L’onglet Dialogues permet aussi de saisir directement un paragraphe de 1 à 603. Le PDF original de 88 pages reste disponible, avec un bouton « Fermer le PDF » qui révoque son URL, vide l’iframe et rétablit « Charger le PDF ». Validation simulée sous Node : 809 contrôles fonctionnels, 588 cas exhaustifs, 2 086 textes FR/IT et 37 contrôles d’intégrité, avec rejeu de la transformation produisant exactement le maître final. Aucun essai sur iPad physique, dans un navigateur graphique ou par capture d’écran.
- Version 2.22 : dans « Résolution », chaque Action tirée affiche désormais un bouton « Mettre en main » directement sous « Retirer de la sélection ». Ce bouton règle la destination sur la main et synchronise le menu, sans déplacer la carte immédiatement ; « Résoudre l’action » effectue le transfert dans le premier emplacement libre, avec refus atomique si la main dépasse quatre cartes. Le libellé devient « Mise en main sélectionnée ». Les autres destinations, le tirage, les traductions et les commandes de grille sont inchangés. Validation simulée sous Node : 776 vérifications fonctionnelles, 588 cas exhaustifs et 33 contrôles d’intégrité, sans essai sur iPad physique ni capture navigateur.
- Version 2.21 : les icônes T, épée et croix reprennent la taille et le fonctionnement de la croix initiale, sans suivre le zoom des cartes. Elles sont des spans `del` fixes de 32 × 32 px, avec une police de 22 px et une line-height de 32 px, masquées par défaut puis affichées au survol ou au focus dans la cellule. Aucun redimensionnement JavaScript n’est appliqué lors du zoom. Le T en haut à gauche ouvre toujours la traduction, l’épée en bas à gauche ouvre toujours Résolution sans retirer la carte, et la croix en haut à droite conserve son HTML et son clic d’options initiaux. Les suppressions de la v2.19 (survol de traduction, appui long et clic droit), le retournement central, les numéros verts, la pastille et les gestes de grille sont conservés. Validation simulée sous Node : 768 vérifications fonctionnelles, 588 cas exhaustifs, 2 086 textes FR/IT et 37 contrôles d’intégrité, sans essai sur iPad physique ni capture navigateur.
- Version 2.20 : les commandes T, épée et croix suivent désormais le zoom et le dézoom des cartes. Leur taille est exactement égale à la moitié de la case, sans les anciennes bornes de 16 à 32 px : 16 px pour une case de 32 px, 30 px pour 60 px et 280 px pour 560 px. Les dimensions fractionnaires sont conservées aux zooms intermédiaires et la police suit le même ratio. Le retournement central, les traductions, la résolution, les numéros verts, la pastille et les gestes de grille sont inchangés. Validation simulée sous Node : 769 vérifications fonctionnelles, 588 cas exhaustifs, 2 086 textes FR/IT et 35 contrôles d’intégrité, sans essai sur iPad physique ni capture navigateur.
- Version 2.19 : sur la grille, les anciennes interactions de traduction par survol ou appui long et l’ouverture des options par clic droit sont supprimées. Un bouton T en haut à gauche affiche la face visible et sa traduction FR/IT pour les cartes Aventure et Zone ; une épée SVG en bas à gauche ouvre directement « Résolution » sur toute case occupée sans retirer la carte ; la croix en haut à droite conserve les autres options. Les trois boutons sont toujours visibles et partagent la même taille, adaptée au zoom sans chevauchement, de 16 à 32 px. Le clic ou toucher central retourne toujours la carte, et le déplacement de la pastille, les numéros verts, le glissement et le pincement sont conservés. Validation simulée sous Node : 763 vérifications fonctionnelles, 588 cas exhaustifs, 2 086 textes FR/IT et 48 contrôles d’intégrité, sans essai sur iPad physique ni capture navigateur.
- Version 2.18 : sur la grille, le survol d’une carte Aventure affiche la face visible, son libellé et sa traduction française ou italienne selon `S.lang`. Sur écran tactile, un appui long de 550 ms ouvre un aperçu centré ; le simple toucher continue de retourner la carte. Glisser, pincer, utiliser les numéros verts, la croix ou la pastille ne déclenche pas de traduction parasite, et le menu contextuel natif est bloqué pendant ce geste sans supprimer l’ancien menu hors geste. L’infobulle est contenue dans l’écran et masquée lors du rendu, d’une modale, d’un changement d’onglet ou du zoom. Les retours à la ligne sources sont remplacés par des espaces et le HTML est échappé ; seul le wrapping automatique selon la largeur subsiste. La limite des 164 cartes Action sans texte OCR traduit reste celle de la version 2.17. Validation simulée sous Node : 763 vérifications fonctionnelles, 588 cas exhaustifs, 2 086 textes FR/IT contrôlés sans saut de ligne et 66 contrôles d’intégrité, sans essai sur iPad physique ni capture navigateur.
- Version 2.17 : dans « Résolution », les traductions françaises ou italiennes disponibles sont affichées sous le recto et le nom de la carte cible, des cartes Besace et Quêtes, des Actions en main et des cartes sélectionnées. La langue `S.lang`, choisie à la création de la partie avec le français par défaut, reste persistée et exportée. Les retours à la ligne et espaces répétés des textes sources sont remplacés par des espaces, et le HTML est échappé ; seul le retour automatique à la ligne rendu nécessaire par la largeur de l’écran subsiste. Les 164 cartes Action n’ont pas encore de texte OCR traduit : un message l’indique et les champs `fr`/`it` sont déjà pris en charge pour une intégration ultérieure, sans inventer de contenu. Validation simulée sous Node : 725 vérifications fonctionnelles, 588 cas exhaustifs, 2 086 textes FR/IT contrôlés sans saut de ligne et 53 contrôles d’intégrité, sans essai sur iPad physique ni capture navigateur.
- Version 2.16 : dans « Résolution », un panneau « Actions en main » est placé entre « Quêtes » et « Cartes sélectionnées ». Il affiche les quatre emplacements, vides ou occupés, sur quatre colonnes avec repli à deux sur écran étroit. Les Actions déjà en main sont cliquables et rejoignent la revue commune ; elles sont défaussées par défaut après les conséquences, avec les choix « Conserver en main » et « Remettre dans le paquet ». La capacité est calculée après les départs et les arrivées, avec refus atomique si la main dépasserait quatre cartes. Les mutations de main invalident les sélections obsolètes, les sélections de session ne sont pas exportées et l’inconscience bloque leur utilisation. Validation simulée sous Node : 704 vérifications fonctionnelles et 588 cas exhaustifs, sans essai sur iPad physique ni capture navigateur.
- Version 2.15 : les cartes des onglets « Personnage », « Besace » et « Quêtes » passent à trois fois leur taille initiale en largeur et en hauteur, au lieu de quatre fois. La carte du personnage fait 330 × 330 px, le paquet Action, la défausse, les quatre mains et la zone Bloquées 270 × 270 px, et les douze emplacements de Besace et de Quêtes 300 × 300 px. Les mini-cartes bloquées font 108 × 144 px. Dans « Personnage », les blocs « Points de vie », « Ajuster PV » et « Repos » sont retirés, avec leurs boutons, libellés et actions associés. Les commandes PV de « Résolution », le mode de récupération et les mécanismes de jeu et de sauvegarde sont conservés. Validation simulée sous Node : 677 vérifications fonctionnelles et 588 cas exhaustifs, sans essai sur iPad physique.
- Version 2.14 : les cartes des onglets « Personnage », « Besace » et « Quêtes » sont quatre fois plus grandes en largeur et en hauteur. La carte du personnage passe de 110 × 110 à 440 × 440 px, le paquet Action, la défausse, les quatre mains et la zone Bloquées de 90 × 90 à 360 × 360 px, et les douze emplacements de Besace et de Quêtes de 100 × 100 à 400 × 400 px. Les mini-cartes bloquées passent de 36 × 48 à 144 × 192 px. Les grilles adaptent automatiquement leur nombre de colonnes et conservent un défilement horizontal si nécessaire. Les autres onglets sont inchangés. Validation simulée sous Node : 673 vérifications fonctionnelles et 588 cas exhaustifs, sans essai sur iPad physique.
- Version 2.13 : dans « Personnage », un sélecteur « Mode de récupération » propose Standard, Histoire et Survie. Il partage le même réglage persisté que l’onglet « Résolution » et pilote le coût en PV de la récupération, sans automatiser d’autres règles de campagne. Un clic sur le paquet Action envoie sa carte du dessus dans la défausse. Un clic sur la défausse présente sa carte du dessus et les quatre destinations Main 1 à Main 4 ; une main occupée refuse le transfert sans déplacement. Un clic sur un emplacement de main occupé défausse directement sa carte. Les boutons « Gérer » conservent les anciens gestionnaires et « Options » conserve le détail, le blocage et le retour au paquet d’une carte en main. Les transferts invalident le tirage de « Résolution » et les blocages d’inconscience existants sont conservés. Validation simulée sous Node : 666 vérifications fonctionnelles et 588 cas exhaustifs, sans essai sur iPad physique.
- Version 2.12.1 : la pastille du personnage utilise maintenant une opacité CSS de `0.85`, soit 85 % d’opacité, pour laisser partiellement visible la carte dessous tout en conservant un repère lisible. Les couleurs, la position sauvegardée, le placement initial et le déplacement sont inchangés. Validation simulée sous Node : 647 vérifications fonctionnelles et 588 cas exhaustifs, sans essai sur iPad physique.
- Version 2.12 : une pastille colorée représente le personnage sur la grille. Arthen est bleu `#4b96c8`, Brooks jaune `#d8b431`, Casek vert `#9aa735` et Denhom rouge `#c94b4b`, pour les deux variantes de chaque personnage. Au démarrage validé d’un scénario, la position `S.figure` est placée sur la première carte Aventure, même si le personnage est choisi plus tard, puis persistée dans `localStorage` et dans l’export/import JSON. Un toucher sur la pastille puis sur une case orthogonale adjacente déjà occupée la déplace ; les destinations sont surlignées et un bouton Annuler est disponible. Le bouton « Placer la pastille » permet aussi un placement manuel pour les anciennes sauvegardes. La carte portant la pastille ne peut être ni retirée ni écrasée avant déplacement, sauf vidage explicite de la grille. Ce déplacement manuel ne déduit aucune carte Action et ne valide pas automatiquement le type Terrain ou la charge maximale. La croix des options de carte passe de 16 × 16 px à 32 × 32 px. Dans « Personnage », le gestionnaire du paquet propose « Défausser » à la position exacte de chaque carte, tandis que « × » la retire toujours sans défausser. La défausse propose « Main 1 » à « Main 4 » pour chaque carte, avec refus atomique si la destination est occupée ou invalide ; « Remettre sous le paquet » reste disponible. Ces transferts invalident le tirage de « Résolution » et sont bloqués pendant l’inconscience. Validation simulée sous Node : 646 vérifications fonctionnelles et 588 cas exhaustifs, sans essai sur iPad physique.
- Version 2.11 : dans « Résolution », le deck Action reste une pile face cachée. Chaque appui sur le dos augmente le nombre à tirer, puis « Tirer » sélectionne les cartes du dessus et affiche leurs rectos dans la revue, sans les retirer du deck avant la résolution. Le bouton de récupération demande désormais le nombre de cartes et le mode Standard, Histoire ou Survie : les cartes sont prises au hasard dans la défausse, tout le deck est mélangé et le coût est respectivement `ceil(n/2)`, `ceil(n/3)` ou `ceil(2n/3)` PV. Le mode est persisté dans le JSON. À 0 PV, le personnage est inconscient : tirages, récupération et résolution sont bloqués, tandis que « + » permet de reprendre conscience. Une récupération peut elle-même ramener les PV à 0 ; les autres pénalités complètes de l’inconscience restent manuelles. L’ancien gestionnaire manuel de la défausse est conservé hors « Résolution ». Validation simulée sous Node : 588 vérifications fonctionnelles et 588 cas exhaustifs, sans essai sur iPad physique.
- Version 2.10 : dans « Résolution », les boutons + et − ajustent les mêmes points de vie que l’onglet Personnage, avec persistance et bornes 0/maximum. Le bouton « Défausse → deck » ouvre la défausse et chaque carte cliquée est retirée de celle-ci puis ajoutée sous le paquet Action. Le deck Action est désormais présenté face cachée, sous forme de pile et non de cartes étalées : les boutons Précédente/Suivante le parcourent une carte à la fois et un clic sur le dos sélectionne la carte affichée. Son recto apparaît uniquement dans la zone de sélection. Toute modification du paquet réinitialise les anciennes sélections d’Actions. Validation simulée sous Node : 540 vérifications fonctionnelles et 588 cas exhaustifs, sans essai sur iPad physique.
- Version 2.9 : le menu de la croix propose « Résolution » et ouvre un onglet dédié sans retirer la carte de la grille. Cet onglet affiche la carte cible en grand, le constructeur de deck 15 Character + 5 X avec ses quatre presets, la modification et l’ajout de compétences, puis toutes les cartes du deck dans l’ordre du dessus. Les Actions, cartes Besace et Quêtes se sélectionnent par clic et leurs rectos sont revus plus bas. « Résoudre l’action » défausse les Actions par défaut après les conséquences, avec des choix explicites Main ou Paquet pour les effets particuliers. Les cartes Besace et Quêtes sont conservées par défaut, avec destination Ranger, Défausser ou Bannir au choix selon leur texte. La case cible est sauvegardée dans le JSON, pas les sélections de session. Validation simulée sous Node : 519 vérifications fonctionnelles et 588 cas exhaustifs, sans essai sur iPad physique.
- Version 2.8 : le menu de la croix propose « Résoudre ». La carte rejoint le bac à sable et s’affiche en grand, jusqu’à 560 px. Le bac synchronise le paquet Action, la défausse et la main de 4 cartes, avec tirage numéroté depuis le dessus et déplacement ou défausse des cartes. « Quitter le bac » retourne à la grille sans ranger la carte ; « Remettre dans le paquet » la rend à nouveau disponible.
- Version 2.7 : une carte Aventure déjà révélée ou engagée sur la grille, en besace, en quête ou dans le bac à sable ne peut plus être choisie une seconde fois. Les autres exemplaires du même numéro restent disponibles. Le bouton « Ranger » remet la carte dans le paquet et la rend à nouveau choisissable.
- Version 2.6 : au démarrage validé d’un nouveau scénario, la grille est vidée avant la pose de la préparation. Annuler conserve la grille.
- Ancienne adresse : https://jefferson1664.github.io/FOF/7th-citadel-v2.html, conservée en version 2.5 et à ne plus utiliser.
- Sur iPad, ouvrir l’adresse racine dans Edge plutôt que le HTML local. iOS peut isoler un fichier ouvert depuis Fichiers et lui interdire de lire les dossiers `grille-data/` et `campagne/`, même lorsqu’ils sont visibles à côté du HTML.
- Les sauvegardes `localStorage` sont séparées entre une page locale `file://` et le site HTTPS. Utiliser l’export/import JSON pour les transférer.
