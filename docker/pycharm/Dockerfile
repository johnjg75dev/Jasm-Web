FROM alphabitlabs/ubuntu-desktop:latest

ENV PYCHARM_VERSION=2023.2.2 \
    PYCHARM_HOME=/opt/pycharm \
    USER=user \
    HOME=/home/user

# Install PyCharm dependencies
RUN apt-get update && apt-get install -y --no-install-recommends \
    openjdk-17-jdk \
    wget \
    curl \
    git \
    && apt-get clean && rm -rf /var/lib/apt/lists/*

# Download and install PyCharm Community
RUN wget -q https://download.jetbrains.com/python/pycharm-community-${PYCHARM_VERSION}.tar.gz -O /tmp/pycharm.tar.gz \
    && mkdir -p /opt && tar xzf /tmp/pycharm.tar.gz -C /opt \
    && mv /opt/pycharm-community-${PYCHARM_VERSION} ${PYCHARM_HOME} \
    && rm -f /tmp/pycharm.tar.gz \
    && ln -s ${PYCHARM_HOME}/bin/pycharm.sh /usr/local/bin/pycharm

EXPOSE 5900 6080
USER ${USER}
WORKDIR /home/${USER}

ENTRYPOINT ["/usr/local/bin/entrypoint.sh"]
