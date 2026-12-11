FROM alphabitlabs/ubuntu-desktop:latest

ENV FIREFOX_VERSION=120.0 \
    USER=user \
    HOME=/home/user

# Install Firefox
RUN apt-get update && apt-get install -y --no-install-recommends \
    firefox \
    wget \
    curl \
    ca-certificates \
    && apt-get clean && rm -rf /var/lib/apt/lists/*

EXPOSE 5900 6080
USER ${USER}
WORKDIR /home/${USER}

ENTRYPOINT ["/usr/local/bin/entrypoint.sh"]
