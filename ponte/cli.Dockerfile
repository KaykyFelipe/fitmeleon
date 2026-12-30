# A Claude CLI, para os donos programarem. Os ajustes chegam da ponte; o login fica no volume claude-login.
FROM node:24-bookworm
COPY sinal.sh /usr/local/bin/sinal
RUN chmod 755 /usr/local/bin/sinal && mkdir /etc/claude-code && chown node:node /etc/claude-code
USER node
RUN mkdir -p /home/node/.claude /home/node/projeto /home/node/estado
WORKDIR /tmp
RUN curl -fsSL https://claude.ai/install.sh | bash
ENV PATH=/home/node/.local/bin:$PATH CLAUDE_CONFIG_DIR=/home/node/.claude
WORKDIR /home/node/projeto
CMD ["sinal"]
