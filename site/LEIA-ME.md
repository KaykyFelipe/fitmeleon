# Site do Fitmeleon

Página de apresentação do app, Termos de Uso, Política de Privacidade e página da LGPD, em **https://fitmeleon.com**.

São arquivos prontos (HTML, CSS e JavaScript), sem bibliotecas e sem cookies. Só as páginas de perfil (`/@nome`) e de post (`/p/id`) são feitas na hora, por um segundo contêiner, o `fitmeleon-links`, que lê o banco do app como um visitante sem conta. Os textos legais vêm do código do app: mudou lá, muda aqui na próxima publicação. O boneco e o corpo em linhas são só do site e ficam em `desenhos/`.

## Colocar no ar
Domínio e VPS são da Hostinger. São três passos, todos pelo navegador.

### 1. Copie o IP da VPS
No [hPanel](https://hpanel.hostinger.com), abra **VPS → Gerenciar**. O IP tem quatro números separados por ponto, como `203.0.113.10`.

### 2. Aponte o domínio para a VPS
No hPanel, abra **Domínios → fitmeleon.com → DNS / Nameservers**. O domínio hoje mostra a página de espera da Hostinger.

1. Apague os registros **A**, **AAAA** e **CNAME** que tiverem `@` ou `www` no nome.
2. Não mexa nos registros **MX** e **TXT**: eles são do e-mail.
3. Crie estes dois:

| Tipo | Nome | Aponta para | TTL |
|---|---|---|---|
| A | `@` | o IP da VPS | o que já vier |
| A | `www` | o IP da VPS | o que já vier |

Costuma valer em minutos, mas pode levar até 24 horas.

### 3. Instale o site na VPS
Na página da VPS, clique em **Terminal** (abre no navegador, já como `root`). Cole e aperte Enter:

```bash
curl -fsSL https://raw.githubusercontent.com/KaykyFelipe/fitmeleon/main/site/servidor/instalar.sh | bash
```

O script:
- para sem mudar nada, se outro programa já usar as portas do site;
- instala o Docker, se a VPS ainda não tiver;
- baixa este repositório, monta as páginas e liga o contêiner **`fitmeleon-site`**, que volta sozinho quando a VPS reinicia. Dentro dele, o [Caddy](https://caddyserver.com) pede e renova o HTTPS;
- confere se o domínio aponta para a VPS e termina com **No ar: https://fitmeleon.com**.

Se ele disser que o domínio ainda não aponta para a VPS, espere o DNS e rode o mesmo comando. O contêiner fica parado até lá.

O repositório precisa continuar público; se virar privado, o download para de funcionar.

## Atualizar
Depois que a mudança entrar na `main`, rode o comando do passo 3 de novo. O site só sai do ar por alguns segundos, na troca do contêiner. Os certificados e os registros de acesso ficam guardados.

Para testar uma branch antes, troque `main` no endereço e diga o nome dela:

```bash
curl -fsSL https://raw.githubusercontent.com/KaykyFelipe/fitmeleon/NOME-DA-BRANCH/site/servidor/instalar.sh | RAMO=NOME-DA-BRANCH bash
```

## Se der problema
| O que aparece | O que fazer |
|---|---|
| "As portas 80 e 443 já estão em uso" | Veja **Já tem outro programa na VPS**, abaixo. |
| "O domínio ainda não aponta só para ela" | Confira os registros do passo 2. Os dois precisam do IP da VPS, sem sobrar registro antigo. |
| "O site ainda não respondeu com HTTPS" | No hPanel, em **VPS → Firewall**, libere as portas TCP 80 e 443, ou deixe sem firewall. Rode o comando de novo. |
| O navegador mostra a página antiga da Hostinger | É memória do navegador. Abra em janela anônima ou pelo 4G. |

Ver se o contêiner está ligado:

```bash
docker ps --filter name=fitmeleon-site
```

Se só os links de perfil e de post não abrem, ou abrem sem os dados, veja o que o contêiner deles diz. Sem as regras novas do banco publicadas, toda página diz "Abra no app para ver este perfil":

```bash
docker logs --tail 30 fitmeleon-links
```

Ver o que o servidor está dizendo:

```bash
docker logs --tail 30 fitmeleon-site
```

### Já tem outro programa na VPS
O script diz qual é. Os casos comuns:

- **`nginx` ou `apache2` sem uso**, que vieram com a imagem da VPS: desligue e rode a instalação de novo.
  ```bash
  systemctl disable --now nginx apache2
  ```
- **Um Caddy em contêiner**, como o `bot-caddy`: o site entra por ele, em uma porta interna. Rode uma vez, com o nome do contêiner:
  ```bash
  curl -fsSL https://raw.githubusercontent.com/KaykyFelipe/fitmeleon/main/site/servidor/instalar.sh | CADDY=bot-caddy bash
  ```
  O script guarda uma cópia do Caddyfile dele, acrescenta o `fitmeleon.com` e recarrega sem reiniciar. Se algo falhar, desfaz. Depois disso, o comando normal já serve para atualizar. Se um dia o Caddyfile do outro projeto for trocado, rode de novo.
- **Outro contêiner** (Traefik do n8n, Coolify, EasyPanel) ou um painel de hospedagem: **não desligue**, porque derruba o que já funciona ali. O site precisa entrar por dentro desse programa; peça ajuda dizendo qual é.

## Antes de divulgar
Ao montar, o site lista o que ainda está em branco:

| O que falta | Onde preencher |
|---|---|
| Link da App Store | `appStore`, em `site/config.mjs` |
| Link do Google Play | `googlePlay`, em `site/config.mjs` |

Sem o link, o botão da loja mostra "Em breve". Com o link, vira "Baixar" sozinho. Os textos legais são rascunho até a revisão de um advogado.

## Mexer no site
Precisa do Node.js 22.13 ou superior.

```bash
node site/montar.mjs
```

```bash
npx serve site/pronto
```

| Pasta ou arquivo | O que tem |
|---|---|
| `paginas/` | Textos e estrutura de cada página |
| `publico/` | Estilo, animações, fontes e imagens, copiados como estão |
| `Dockerfile`, `docker-compose*.yml` | O contêiner `fitmeleon-site` |
| `links/` | As páginas de perfil e de post abertas por um link, sem senha nem dependência |
| `servidor/` | Instalação na VPS e configuração do Caddy |
| `config.mjs` | Endereço do site e links das lojas |
| `montar.mjs` | Junta tudo em `pronto/`, que não vai para o git |

- **Telas do app:** são reais, tiradas do **Dados de exemplo** (Perfil → engrenagem). Para trocar uma, ponha a nova em `publico/img/telas/` com o mesmo nome, em WebP de 780 × 1688.
- **Reduzir movimento:** com essa opção ligada no aparelho, ou sem JavaScript, a página aparece inteira e parada.
- **Logos:** só as novas, em neon. O nome veio de `assets/brand/`; o rosto e o halter foram redesenhados em vetor, a partir das imagens enviadas pelo cliente em 24/12/2026 (`assets/brand/*-neon.svg`). No site, o traço é vetor (`*-neon.svg`) e só o brilho atrás dele é imagem (`*-brilho.webp`).
- **Fontes:** Space Grotesk, Inter e Caveat Brush, as mesmas do app, com licença livre SIL OFL 1.1.
