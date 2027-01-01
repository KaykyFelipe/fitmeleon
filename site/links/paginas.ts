import { labelOf, numbersOf, type Attachment } from '../../src/feed/post.ts';

/** O que cada link mostra. Lógica pura: recebe o que o banco respondeu e devolve os pedaços da página. Testes em paginas.test.ts. */

export type Dados = Record<string, unknown>;
export type Pagina = { titulo: string; descricao: string; caminho: string; imagem: string; cartao: 'summary' | 'summary_large_image'; app: string; acao: string; corpo: string };

const MARCA = '/img/marca/compartilhar.jpg';
/** Só imagem do Storage do app: o servidor não busca endereço nenhum que venha de outro lugar. */
const ARQUIVOS = 'https://firebasestorage.googleapis.com/';
const TIPOS = {
  run: { label: 'Corrida', cor: 'corrida' }, gym: { label: 'Treino', cor: 'treino' }, crossfit: { label: 'Crossfit', cor: 'crossfit' }, home: { label: 'Casa', cor: 'casa' },
  sport: { label: 'Esportes', cor: 'casa' }, meal: { label: 'Refeição', cor: 'refeicao' }, free: { label: '', cor: 'progresso' }, progress: { label: 'Progresso', cor: 'progresso' },
} as const;

export const seguro = (v: unknown) => String(v ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const texto = (v: unknown) => (typeof v === 'string' ? v.trim() : '');
const numero = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(0, v) : 0);
const curto = (v: string, max: number) => (v.length > max ? `${v.slice(0, max - 1).trimEnd()}…` : v);
const umaLinha = (v: string) => v.replace(/\s+/g, ' ');
const curtos = new Intl.NumberFormat('pt-BR', { notation: 'compact', maximumFractionDigits: 1 });
/** A partir de 10 mil, abreviado, para os três caberem ao lado da foto. */
const conta = (n: number) => (n < 10_000 ? n.toLocaleString('pt-BR') : curtos.format(n));
const arquivo = (v: unknown) => (texto(v).startsWith(ARQUIVOS) ? texto(v) : null);
const numeros = (lista: [string, string][]) => `<dl class="numeros">${lista.map(([valor, nome]) => `<div><dt>${seguro(nome)}</dt><dd>${seguro(valor)}</dd></div>`).join('')}</dl>`;
const camuflado = (titulo: string, frase: string) => `<section class="camuflado"><svg aria-hidden="true"><use href="#camaleao"/></svg><h1>${seguro(titulo)}</h1><p>${seguro(frase)}</p></section>`;

/** Um valor da API do Firestore em valor comum. */
export function valor(v: Dados): unknown {
  if ('mapValue' in v) return campos((v.mapValue as Dados).fields as Record<string, Dados> | undefined);
  if ('arrayValue' in v) return (((v.arrayValue as Dados).values ?? []) as Dados[]).map(valor);
  if ('integerValue' in v) return Number(v.integerValue);
  return v.stringValue ?? v.doubleValue ?? v.booleanValue ?? v.timestampValue ?? null;
}
export const campos = (f: Record<string, Dados> | undefined): Dados => Object.fromEntries(Object.entries(f ?? {}).map(([k, v]) => [k, valor(v)]));

export const fotoDoPerfil = (d: Dados | null) => (d ? arquivo(d.photoUrl) : null);
export const fotoDoPost = (d: Dados | null) => (d && Array.isArray(d.media) ? arquivo((d.media[0] as Dados | undefined)?.url) : null);

/** A página de um perfil. Sem cartão: o @ não existe, a pessoa ainda não abriu a versão que publica ou a conta foi suspensa. */
export function perfil(nome: string, d: Dados | null): Pagina {
  const base = { caminho: `/@${nome}`, imagem: MARCA, cartao: 'summary_large_image', app: `fitmeleon://u/${nome}`, acao: 'Ver perfil no Fitmeleon' } as const;
  if (!d) return { ...base, titulo: `@${nome} | Fitmeleon`, descricao: 'Abra este perfil no Fitmeleon.', corpo: camuflado(`@${nome}`, 'Abra no app para ver este perfil.') };
  const quem = texto(d.name) || `@${nome}`;
  const [atividades, seguidores, seguindo] = [d.activities, d.followers, d.following].map(numero);
  const lista: [string, string][] = [
    [conta(atividades), atividades === 1 ? 'atividade' : 'atividades'],
    [conta(seguidores), seguidores === 1 ? 'seguidor' : 'seguidores'],
    [conta(seguindo), 'seguindo'],
  ];
  const bio = texto(d.bio);
  const foto = fotoDoPerfil(d);
  return {
    ...base,
    ...(foto && { imagem: `${base.caminho}/foto`, cartao: 'summary' as const }),
    titulo: `${quem} (@${nome}) | Fitmeleon`,
    descricao: curto(umaLinha(bio || lista.map((l) => l.join(' ')).join(' · ')), 160),
    corpo: `<section class="pessoa"><h1>${seguro(quem)}</h1><p>@${seguro(nome)}</p><div class="resumo-pessoa"><div class="aro">${foto ? `<img src="${seguro(base.caminho)}/foto" width="100" height="100" alt="Foto de ${seguro(quem)}">` : `<span aria-hidden="true">${seguro([...quem.replace('@', '')][0]?.toUpperCase())}</span>`}</div>${numeros(lista)}</div></section>${bio ? `<p class="bio">${seguro(bio)}</p>` : ''}${d.private === false ? '' : '<p class="privado"><svg aria-hidden="true"><use href="#camaleao"/></svg>Perfil privado. Só quem é aceito vê os posts.</p>'}`,
  };
}

/** A página de um post para "Todos". Os outros, apagados ou só para seguidores, respondem igual. */
export function post(id: string, d: Dados | null): Pagina {
  const base = { caminho: `/p/${id}`, imagem: MARCA, cartao: 'summary_large_image', app: `fitmeleon://post/${id}`, acao: 'Ver post no Fitmeleon' } as const;
  if (!d || d.visibility !== 'public') return { ...base, titulo: 'Post no Fitmeleon', descricao: 'Abra este post no app.', corpo: camuflado('Este post está em camuflagem', 'Ele é só para seguidores ou não existe mais. Se você segue a pessoa, abra no app.') };
  const quem = texto((d.author as Dados | null)?.name) || 'Alguém';
  const tipo = (Object.hasOwn(TIPOS, String(d.type)) ? d.type : 'free') as keyof typeof TIPOS;
  const treino = d.attachment && typeof d.attachment === 'object' ? (d.attachment as Attachment) : null;
  let nome: string = TIPOS[tipo].label;
  let lista: [string, string][] = [];
  // Um treino com campos faltando não pode derrubar a página: ela sai sem os números.
  try {
    nome = labelOf(tipo as Parameters<typeof labelOf>[0], TIPOS as unknown as Parameters<typeof labelOf>[1], treino);
    if (treino) lista = numbersOf(treino).map((n) => [n.value, n.label]);
  } catch {}
  const fala = texto(d.text);
  const foto = fotoDoPost(d);
  const resumo = lista.map((l) => l.join(' ')).join(' · ');
  return {
    ...base,
    ...(foto && { imagem: `${base.caminho}/foto` }),
    titulo: `${quem} no Fitmeleon${nome ? `: ${nome}` : ''}`,
    descricao: curto(umaLinha(fala || resumo || 'Veja este post no Fitmeleon.'), 160),
    corpo: `<article data-cor="${TIPOS[tipo].cor}"><div class="quem"><h1>${seguro(quem)}</h1>${nome ? `<p>${seguro(nome)}</p>` : ''}</div>${fala ? `<p class="fala">${seguro(fala)}</p>` : ''}${foto ? `<img class="foto" src="${base.caminho}/foto" alt="Foto do post de ${seguro(quem)}">` : ''}${treino ? `<section class="treino"><h2>${seguro(texto(treino.title) || nome)}</h2>${lista.length ? numeros(lista) : ''}</section>` : ''}</article>`,
  };
}

/** Põe a página no molde. Só o corpo já vem pronto em HTML. */
export const encher = (molde: string, p: Pagina) => molde.replace(/%%(\w+)%%/g, (_, chave: keyof Pagina) => (chave === 'corpo' ? p.corpo : seguro(p[chave])));

/** De que link se trata. `null` no que não é de ninguém. */
export function pedido(caminho: string): { tipo: 'perfil' | 'post'; id: string; foto: boolean } | null {
  let p: string;
  try {
    p = decodeURIComponent(caminho);
  } catch {
    return null;
  }
  const [, nome, a] = p.match(/^\/@([a-z0-9][a-z0-9._]{1,18}[a-z0-9_])(\/foto)?\/?$/i) ?? [];
  if (nome && !nome.includes('..')) return { tipo: 'perfil', id: nome.toLowerCase(), foto: Boolean(a) };
  const [, id, b] = p.match(/^\/p\/([\w-]{1,128})(\/foto)?\/?$/) ?? [];
  return id ? { tipo: 'post', id, foto: Boolean(b) } : null;
}
