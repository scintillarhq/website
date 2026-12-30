#!/bin/bash
# One-time installation by an operator. Never execute code received via the upload socket.
set -euo pipefail
umask 022
cd "$(dirname "$0")"
top=/opt/scintillar-stage
base=$top/20261220-8affddff
ops=$base/stage-ops
auto=$top/auto
drop=$top/drop
units=/etc/systemd/system
test "$(id -u)" = 0
test ! -e "$drop" && test ! -e "$auto" || exit 1
if id scin-drop >/dev/null 2>&1; then exit 1; fi
test ! -e "$units/scin-drop.socket"
test ! -e "$units/scin-drop@.service"
cmp "$ops/scin-stage.service" "$units/scin-stage.service"
cmp "$ops/scin-proxy.service" "$units/scin-proxy.service"
systemctl is-active --quiet scin-stage
systemctl is-active --quiet scin-proxy
grep -Eq '^ssh-ed25519 [A-Za-z0-9+/]{68}$' stage.pub
test "$(wc -l < stage.pub)" = 1
ssh-keygen -lf stage.pub
(cd "$base/release" && sha256sum --quiet -c SHA256SUMS)
install -d -m 755 "$drop" "$drop/home" "$drop/home/.ssh" "$auto"
install -m 644 receiver.py forward.py "$drop/"
ln -s "$base" "$auto/current"
sed "s|$base/release|$auto/current/release|g" "$ops/scin-stage.service" > "$drop/scin-stage.service"
printf '\n[Service]\nUnsetEnvironment=ALERT_APPROVED ALERT_GATEWAY_SOCKET ALERT_ENVIRONMENT\n' >> "$drop/scin-stage.service"
sed "s|$base/release|$auto/current/release|g" "$ops/stage-nginx.conf"  > "$drop/stage-nginx.conf"
sed "s|$ops/stage-nginx.conf|$drop/stage-nginx.conf|g" "$ops/scin-proxy.service" > "$drop/scin-proxy.service"
grep -q "WorkingDirectory=$auto/current/release/service" "$drop/scin-stage.service"
grep -q "root $auto/current/release/site;" "$drop/stage-nginx.conf"
nginx -t -e stderr -p /run/scin-proxy/ -c "$drop/stage-nginx.conf"
useradd --system --user-group --no-create-home --home-dir "$drop/home" --shell /bin/sh scin-drop
install -m 644 scin-drop.socket scin-drop@.service "$units/"
systemd-analyze verify "$drop/scin-stage.service" "$drop/scin-proxy.service" "$units/scin-drop.socket" "$units/scin-drop@.service"
restore_units() {
  systemctl disable --now scin-drop.socket || true
  install -m 644 "$ops/scin-stage.service" "$ops/scin-proxy.service" "$units/"
  systemctl daemon-reload
  systemctl restart scin-stage scin-proxy
}
trap restore_units ERR
install -m 644 "$drop/scin-stage.service" "$drop/scin-proxy.service" "$units/"
systemctl daemon-reload
systemctl restart scin-stage scin-proxy
curl --silent --fail --retry 8 --retry-connrefused --retry-delay 1 http://127.0.0.1:14175/ready
systemctl start scin-stage-check.service
systemctl enable --now scin-drop.socket
printf 'restrict,command="/usr/bin/python3 -I -B %s/forward.py" %s\n' "$drop" "$(cat stage.pub)" > "$drop/home/.ssh/authorized_keys"
trap - ERR
echo ' restricted upload enabled'
