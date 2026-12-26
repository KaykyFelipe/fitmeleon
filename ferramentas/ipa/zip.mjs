// Lê e escreve .zip só com o Node. O que vem da base é copiado como está: permissões, atalhos e compressão.
import { Buffer } from 'node:buffer';
import { crc32, deflateRawSync, inflateRawSync } from 'node:zlib';

const FIM = 0x06054b50;
const CENTRAL = 0x02014b50;
const LOCAL = 0x04034b50;
const UTF8 = 0x0800;
const JA_COMPRIMIDO = /\.(png|jpe?g|webp|mp3|m4a)$/i;

/** Lista os arquivos do .zip, com os bytes ainda comprimidos. */
export function lerZip(dados) {
  let fim = dados.length - 22;
  while (fim >= 0 && dados.readUInt32LE(fim) !== FIM) fim--;
  if (fim < 0) throw new Error('O arquivo não é um .ipa válido ou veio incompleto.');
  const itens = [];
  let p = dados.readUInt32LE(fim + 16);
  for (let n = dados.readUInt16LE(fim + 10); n > 0; n--) {
    if (dados.readUInt32LE(p) !== CENTRAL) throw new Error('O índice do .ipa está corrompido.');
    const tamanhoNome = dados.readUInt16LE(p + 28);
    const comprimido = dados.readUInt32LE(p + 20);
    const local = dados.readUInt32LE(p + 42);
    const inicio = local + 30 + dados.readUInt16LE(local + 26) + dados.readUInt16LE(local + 28);
    itens.push({
      nome: dados.toString('utf8', p + 46, p + 46 + tamanhoNome),
      criadoPor: dados.readUInt16LE(p + 4),
      // O bit 3 diz que os tamanhos vêm depois dos bytes. Aqui eles vão sempre no cabeçalho.
      sinais: dados.readUInt16LE(p + 8) & ~0x0008,
      metodo: dados.readUInt16LE(p + 10),
      hora: dados.readUInt16LE(p + 12),
      dia: dados.readUInt16LE(p + 14),
      crc: dados.readUInt32LE(p + 16),
      tamanho: dados.readUInt32LE(p + 24),
      atributos: dados.readUInt32LE(p + 38),
      bytes: dados.subarray(inicio, inicio + comprimido),
    });
    p += 46 + tamanhoNome + dados.readUInt16LE(p + 30) + dados.readUInt16LE(p + 32);
  }
  return itens;
}

/** Devolve o conteúdo de um item, conferido. */
export function abrir(item) {
  if (item.metodo !== 0 && item.metodo !== 8) throw new Error(`Compressão desconhecida em ${item.nome}.`);
  const conteudo = item.metodo === 8 ? inflateRawSync(item.bytes) : item.bytes;
  if (crc32(conteudo) !== item.crc) throw new Error(`${item.nome} está corrompido.`);
  return conteudo;
}

/** Um arquivo novo, com permissão comum de leitura. */
export function itemNovo(nome, conteudo) {
  const guardar = JA_COMPRIMIDO.test(nome);
  return {
    nome,
    criadoPor: (3 << 8) | 20,
    sinais: UTF8,
    metodo: guardar ? 0 : 8,
    hora: 0,
    dia: 0x21,
    crc: crc32(conteudo),
    tamanho: conteudo.length,
    atributos: (0o100644 << 16) >>> 0,
    bytes: guardar ? conteudo : deflateRawSync(conteudo),
  };
}

export function escreverZip(itens) {
  const partes = [];
  const indice = [];
  let posicao = 0;
  for (const item of itens) {
    const nome = Buffer.from(item.nome);
    // Os 26 bytes do meio são iguais no cabeçalho do arquivo e no índice.
    const comum = Buffer.alloc(26);
    comum.writeUInt16LE(20, 0);
    comum.writeUInt16LE(item.sinais, 2);
    comum.writeUInt16LE(item.metodo, 4);
    comum.writeUInt16LE(item.hora, 6);
    comum.writeUInt16LE(item.dia, 8);
    comum.writeUInt32LE(item.crc, 10);
    comum.writeUInt32LE(item.bytes.length, 14);
    comum.writeUInt32LE(item.tamanho, 18);
    comum.writeUInt16LE(nome.length, 22);
    const local = Buffer.alloc(4);
    local.writeUInt32LE(LOCAL);
    partes.push(local, comum, nome, item.bytes);

    const antes = Buffer.alloc(6);
    antes.writeUInt32LE(CENTRAL, 0);
    antes.writeUInt16LE(item.criadoPor, 4);
    const depois = Buffer.alloc(14);
    depois.writeUInt32LE(item.atributos, 6);
    depois.writeUInt32LE(posicao, 10);
    indice.push(antes, comum, depois, nome);
    posicao += 30 + nome.length + item.bytes.length;
  }
  const central = Buffer.concat(indice);
  const fim = Buffer.alloc(22);
  fim.writeUInt32LE(FIM, 0);
  fim.writeUInt16LE(itens.length, 8);
  fim.writeUInt16LE(itens.length, 10);
  fim.writeUInt32LE(central.length, 12);
  fim.writeUInt32LE(posicao, 16);
  return Buffer.concat([...partes, central, fim]);
}
