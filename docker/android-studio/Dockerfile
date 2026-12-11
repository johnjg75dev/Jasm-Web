FROM alphabitlabs/ubuntu-desktop:latest

ENV ANDROID_STUDIO_VERSION=2023.2.1.20 \
    ANDROID_HOME=/home/user/android-sdk \
    USER=user \
    HOME=/home/user

# Install Android Studio dependencies
RUN apt-get update && apt-get install -y --no-install-recommends \
    openjdk-17-jdk \
    wget \
    curl \
    unzip \
    git \
    libncurses5 \
    libstdc++6 \
    lib32z1 \
    && apt-get clean && rm -rf /var/lib/apt/lists/*

# Download and install Android Studio
RUN wget -q https://redirector.gvt1.com/edgedl/android/studio/ide-zips/${ANDROID_STUDIO_VERSION}/android-studio-${ANDROID_STUDIO_VERSION}-linux.tar.gz -O /tmp/android-studio.tar.gz \
    && mkdir -p /opt && tar xzf /tmp/android-studio.tar.gz -C /opt \
    && rm -f /tmp/android-studio.tar.gz \
    && ln -s /opt/android-studio/bin/studio.sh /usr/local/bin/android-studio

# Download Android command-line tools
RUN mkdir -p ${ANDROID_HOME} && \
    wget -q https://dl.google.com/android/repository/commandlinetools-linux-11076708_latest.zip -O /tmp/cmdline-tools.zip \
    && unzip -q /tmp/cmdline-tools.zip -d ${ANDROID_HOME} \
    && mv ${ANDROID_HOME}/cmdline-tools ${ANDROID_HOME}/cmdline-tools/latest \
    && rm -f /tmp/cmdline-tools.zip

# Accept SDK licenses
RUN mkdir -p ${ANDROID_HOME}/licenses && \
    echo "d56f5487479472e6d7e2b2c2f5a3c9d1e8f7a6b5" > ${ANDROID_HOME}/licenses/android-sdk-license && \
    chown -R ${USER}:${USER} ${ANDROID_HOME}

ENV PATH=$PATH:/opt/android-studio/bin:${ANDROID_HOME}/cmdline-tools/latest/bin:${ANDROID_HOME}/platform-tools

EXPOSE 5900 6080
USER ${USER}
WORKDIR /home/${USER}

ENTRYPOINT ["/usr/local/bin/entrypoint.sh"]
