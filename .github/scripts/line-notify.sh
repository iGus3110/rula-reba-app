#!/usr/bin/env bash
# ส่งข้อความแจ้งเวอร์ชันใหม่เข้ากลุ่ม LINE (Messaging API push message)
# env: LINE_TOKEN, LINE_GROUP_ID (จาก secrets), TAG, NAME, BODY, RELEASE_URL, APP_URL
#      DRY_RUN=true = พิมพ์ข้อความและ JSON (ไม่มี group ID) แทนการส่ง
# ห้ามเปิด set -x: จะพิมพ์ token ลง log
set -euo pipefail

# 2–3 บรรทัดแรกของ release notes (ตัดบรรทัดว่างและหัวข้อ markdown "#")
notes=$(printf '%s\n' "${BODY:-}" | tr -d '\r' | grep -v '^[[:space:]]*$' | sed 's/^#\+[[:space:]]*//' | head -n 3 || true)

msg="แอปประเมินท่าทาง RULA/REBA ปล่อยเวอร์ชันใหม่ ${TAG:-}"
if [ -n "${NAME:-}" ] && [ "${NAME:-}" != "${TAG:-}" ]; then msg+=$'\n'"${NAME}"; fi
if [ -n "$notes" ]; then msg+=$'\n\n'"${notes}"; fi
msg+=$'\n\n'"เปิดแอป: ${APP_URL}"
if [ -n "${RELEASE_URL:-}" ]; then msg+=$'\n'"รายละเอียด: ${RELEASE_URL}"; fi

# jq สร้าง JSON (กันอักขระพิเศษ) และตัดให้ไม่เกิน 1,000 ตัวอักษร (นับเป็น code point)
build() {
  jq -n --arg to "$1" --arg text "$msg" \
    '{to: $to, messages: [{type: "text",
      text: (if ($text | length) > 1000 then ($text | .[0:999]) + "…" else $text end)}]}'
}

if [ "${DRY_RUN:-false}" = "true" ]; then
  echo "DRY_RUN: ไม่ส่งจริง ข้อความที่จะส่ง:"
  build "<LINE_GROUP_ID>"
  exit 0
fi

if [ -z "${LINE_TOKEN:-}" ] || [ -z "${LINE_GROUP_ID:-}" ]; then
  echo "::notice::ยังไม่ได้ตั้ง secrets LINE_CHANNEL_ACCESS_TOKEN / LINE_GROUP_ID ข้ามการแจ้งเตือน"
  exit 0
fi

code=$(build "$LINE_GROUP_ID" | curl -sS -o resp.json -w '%{http_code}' \
  -X POST https://api.line.me/v2/bot/message/push \
  -H 'Content-Type: application/json' \
  -H "Authorization: Bearer ${LINE_TOKEN}" \
  --data-binary @-)
echo "LINE API ตอบ HTTP ${code}"
if [ "$code" != "200" ]; then
  cat resp.json; echo
  exit 1
fi
