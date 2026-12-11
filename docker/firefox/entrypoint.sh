#!/bin/bash
set -e

# Start VNC server
vncserver :${VNC_PORT:-5900} -geometry 1280x800 -depth 24

# Start noVNC web server
/opt/noVNC/utils/novnc_proxy.py --vnc localhost:${VNC_PORT:-5900} --listen ${NO_VNC_PORT:-6080} &

# Launch Firefox (session app)
firefox &

# Keep container running
wait
