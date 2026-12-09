#!/usr/bin/env bash
# Build validation with Maestro. Requires: maestro, a booted iOS simulator/Android emulator,
# the Metro dev server running (npm run dev) and the Supabase project seeded (npm run seed).
#   npm run e2e                       # Expo Go, default
#   APP_ID=com.you.todovault APP_URL=todovault:// npm run e2e   # dev/release build
set -euo pipefail
cd "$(dirname "$0")/.."
APP_ID="${APP_ID:-host.exp.Exponent}"
APP_URL="${APP_URL:-exp://localhost:8081}"
: "${SEED_PASSWORD:?Set SEED_PASSWORD in your environment (same value the users were seeded with)}"
# Target device: DEVICE=<udid|adb serial>, else the first booted iOS simulator (avoids Maestro picking a stray Android emulator).
DEVICE="${DEVICE:-$(xcrun simctl list devices booted 2>/dev/null | grep -oE '[0-9A-F]{8}-([0-9A-F]{4}-){3}[0-9A-F]{12}' | head -1 || true)}"
DEVICE_ARGS=()
[ -n "$DEVICE" ] && DEVICE_ARGS=(--device "$DEVICE")
exec maestro "${DEVICE_ARGS[@]}" test -e APP_ID="$APP_ID" -e APP_URL="$APP_URL" -e PASSWORD="$SEED_PASSWORD" --format junit --output .maestro/report.xml .maestro
