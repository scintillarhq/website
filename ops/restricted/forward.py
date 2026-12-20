"""OpenSSH forced command for a dedicated non-interactive, unprivileged account."""
import os
import signal
import socket
import sys

LIMIT = 6 * 1024 * 1024
command = os.environ.get("SSH_ORIGINAL_COMMAND")
if command == "probe":
    print("restricted-upload-only")
    sys.exit(0)
if command != "deliver":
    sys.exit(64)
if hasattr(signal, "alarm"):
    signal.alarm(165)
data = sys.stdin.buffer.read(LIMIT + 1)
if not 0 < len(data) <= LIMIT:
    sys.exit(65)
with socket.socket(socket.AF_UNIX, socket.SOCK_STREAM) as client:
    client.connect("/run/scin-drop.sock")
    client.sendall(data)
    client.shutdown(socket.SHUT_WR)
    reply = client.makefile("rb").read(128)
    if not reply.startswith(b"ready "):
        sys.exit(1)
    sys.stdout.buffer.write(reply)
