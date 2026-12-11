FROM alphabitlabs/ubuntu-desktop:latest

ENV VSCODE_VERSION=1.82.0 \
    USER=user \
    HOME=/home/user

# Install VS Code dependencies
RUN apt-get update && apt-get install -y --no-install-recommends \
    libgtk-3-0 \
    libxkbfile2 \
    libsecret-1-dev \
    libnss3 \
    libxss1 \
    libasound2 \
    wget \
    curl \
    git \
    && apt-get clean && rm -rf /var/lib/apt/lists/*

# Download and install VS Code
RUN wget -q https://update.code.visualstudio.com/${VSCODE_VERSION}/linux-x64/stable -O /tmp/vscode.tar.gz \
    && mkdir -p /opt && tar xzf /tmp/vscode.tar.gz -C /opt \
    && mv /opt/VS-code-linux-x64 /opt/vscode \
    && rm -f /tmp/vscode.tar.gz \
    && ln -s /opt/vscode/bin/code /usr/local/bin/code

# Install common extensions
RUN su - ${USER} -c 'code --install-extension ms-python.python' || true
RUN su - ${USER} -c 'code --install-extension ms-vscode.cpptools' || true

EXPOSE 5900 6080
USER ${USER}
WORKDIR /home/${USER}

ENTRYPOINT ["/usr/local/bin/entrypoint.sh"]
