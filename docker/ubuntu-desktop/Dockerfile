FROM ubuntu:22.04

ENV DEBIAN_FRONTEND=noninteractive \
    VNC_PORT=5900 \
    NO_VNC_PORT=6080 \
    USER=user \
    HOME=/home/user

# Install desktop environment, VNC, noVNC, and basic tools
RUN apt-get update && apt-get install -y --no-install-recommends \
    ubuntu-desktop \
    tightvncserver \
    xfce4 \
    xfce4-goodies \
    xterm \
    wget \
    curl \
    ca-certificates \
    net-tools \
    fonts-liberation \
    && apt-get clean && rm -rf /var/lib/apt/lists/*

# Install noVNC (browser-based VNC client)
RUN wget -q https://github.com/novnc/noVNC/archive/refs/tags/v1.3.0.tar.gz -O /tmp/novnc.tar.gz \
    && mkdir -p /opt/noVNC && tar xzf /tmp/novnc.tar.gz -C /opt/noVNC --strip-components=1 \
    && rm -f /tmp/novnc.tar.gz

# Create non-root user
RUN useradd -m -s /bin/bash ${USER} && \
    echo "${USER}:${USER}" | chpasswd && \
    usermod -aG sudo ${USER}

# Set up VNC password
RUN mkdir -p /home/${USER}/.vnc && \
    echo "${USER}" | vncpasswd -f > /home/${USER}/.vnc/passwd && \
    chown -R ${USER}:${USER} /home/${USER}/.vnc && \
    chmod 600 /home/${USER}/.vnc/passwd

# VNC startup script
COPY docker/ubuntu-desktop/xstartup /home/${USER}/.vnc/xstartup
RUN chown ${USER}:${USER} /home/${USER}/.vnc/xstartup && chmod +x /home/${USER}/.vnc/xstartup

# Launch script
COPY docker/ubuntu-desktop/entrypoint.sh /usr/local/bin/entrypoint.sh
RUN chmod +x /usr/local/bin/entrypoint.sh

EXPOSE ${VNC_PORT} ${NO_VNC_PORT}
USER ${USER}
WORKDIR /home/${USER}

ENTRYPOINT ["/usr/local/bin/entrypoint.sh"]
