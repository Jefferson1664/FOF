# Steam portable (sans installation)

Lance le client Steam officiel sans l'installer sur la machine.

## Windows — avec un fichier Steam en pièce jointe (recommandé)
1. Depose le fichier Steam à côté de `Lancer-Steam-Portable.bat`, au choix :
   - `SteamSetup.exe` (l'installateur officiel), ou
   - `Steam.zip` (une archive contenant le dossier Steam, avec `Steam.exe` à la racine ou dans un sous-dossier `Steam/`).
2. Double-clique sur `Lancer-Steam-Portable.bat` (aucun droit administrateur requis).
   - Le script détecte le fichier local et l'extrait dans `./Steam/` (7-Zip si disponible, sinon `Expand-Archive` de PowerShell pour le zip, sinon installateur en mode utilisateur dans `%LOCALAPPDATA%` pour l'exe).
   - Si aucun fichier local n'est trouvé, il télécharge `SteamSetup.exe` depuis les serveurs officiels Steam.
3. Lancements suivants : le script démarre directement `./Steam/Steam.exe`.

## Linux
```bash
chmod +x steam-portable.sh
./steam-portable.sh
```
Télécharge le `.deb` officiel et l'extrait dans `./steam/` (`dpkg-deb -x`, ou `ar` + `tar` en secours) — aucune installation, aucun droit root. Puis relance `./steam/usr/bin/steam`.

## Internet
Le script ne touche à aucun réglage réseau (proxy, pare-feu, DNS, fichier hosts) : la connexion internet reste normale pendant et après le lancement de Steam. Le réseau n'est utilisé que pour télécharger le client officiel s'il manque localement.

## Sécurité
Seules les URL officielles Steam (`steamcdn-a.akamaihd.net`) sont utilisées en téléchargement. Aucun compte, mot de passe ou clé n'est demandé ni stocké par ces scripts. Si tu fournis toi-même le fichier Steam, privilégie celui téléchargé sur le site officiel de Steam.
