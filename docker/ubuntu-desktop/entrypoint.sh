#!/bin/bash
set -e

# Start VNC server
vncserver :${VNC_PORT:-5900} -geometry 1280x800 -depth 24

# Start noVNC web server to proxy VNC to the browser
/opt/noVNC/utils/novnc_proxy.py --vnc localhost:${VNC_PORT:-5900} --listen ${NO_VNC_PORT:-6080} &

# Keep container running
wait
