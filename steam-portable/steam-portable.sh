#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
STEAM_DIR="$ROOT/steam"
DEB="$ROOT/steam.deb"
URL="https://steamcdn-a.akamaihd.net/client/installer/steam.deb"

if [ ! -x "$STEAM_DIR/usr/bin/steam" ]; then
  echo "[1/3] Telechargement du paquet Steam officiel..."
  if command -v curl >/dev/null 2>&1; then
    curl -L -o "$DEB" "$URL"
  elif command -v wget >/dev/null 2>&1; then
    wget -O "$DEB" "$URL"
  else
    echo "curl ou wget est requis pour le telechargement." >&2
    exit 1
  fi

  echo "[2/3] Extraction sans installation (aucun droit root requis)..."
  mkdir -p "$STEAM_DIR"
  if command -v dpkg-deb >/dev/null 2>&1; then
    dpkg-deb -x "$DEB" "$STEAM_DIR"
  elif command -v ar >/dev/null 2>&1; then
    tmp="$(mktemp -d)"
    cp "$DEB" "$tmp/steam.deb"
    (cd "$tmp" && ar x steam.deb && tar -xf data.tar.* -C "$STEAM_DIR")
    rm -rf "$tmp"
  else
    echo "dpkg-deb ou ar est requis pour extraire le paquet." >&2
    exit 1
  fi
fi

if [ ! -x "$STEAM_DIR/usr/bin/steam" ]; then
  echo "Extraction incomplete : relance le script." >&2
  exit 1
fi

echo "[3/3] Lancement de Steam..."
cd "$STEAM_DIR"
./usr/bin/steam %U &

echo "Steam est pret. Ce script ne modifie aucun reglage reseau (proxy, pare-feu, DNS) : internet reste pleinement utilisable ensuite."
