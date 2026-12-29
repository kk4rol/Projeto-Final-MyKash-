
import {
  Component,
  OnInit,
  ViewChild,
  ElementRef
} from '@angular/core';

import { FormsModule } from '@angular/forms';

import { MenuLateral } from '../../componentes/menu-lateral/menu-lateral';
import { Cabecalho } from '../../componentes/cabecalho/cabecalho';

import {
  AssistenteInvestimentos,
  HistoricoMensagem,
  ContextoFinanceiro
} from '../../services/assistente-investimentos';

import { marked } from 'marked';

import { CurrencyPipe, DecimalPipe } from '@angular/common';

interface Mensagem {
  autor: 'usuario' | 'assistente';
  texto: string;
}

interface ConversaSalva {
  mensagens: Mensagem[];
  historico: HistoricoMensagem[];
}

interface Investimento {
  nome: string;
  categoria: 'Renda fixa' | 'Fundos' | 'Ações' | 'Criptoativos';
  valorAplicado: number;
  valorAtual: number;
}

interface PerguntaPerfil {
  pergunta: string;
  alternativas: {
    texto: string;
    pontos: number;
  }[];
}

interface ResultadoPerfil {
  perfil: 'Conservador' | 'Moderado' | 'Arrojado';
  pontuacao: number;
  descricao: string;
}

@Component({
  selector: 'app-investimentos',
  imports: [
  MenuLateral,
  Cabecalho,
  FormsModule,
  CurrencyPipe,
  DecimalPipe
],
  templateUrl: './investimentos.html',
  styleUrl: './investimentos.css',
})
export class Investimentos implements OnInit {

  @ViewChild('messagesContainer')
  messagesContainer!: ElementRef<HTMLDivElement>;

  mostrarCarteiraDemonstrativa = false;

  private sessaoConversa = 0;

  // =========================================
// PERFIL DO INVESTIDOR
// =========================================

mostrarQuestionario = false;

mostrarResultadoPerfil = false;

respostasPerfil: number[] = [];

resultadoPerfil: ResultadoPerfil | null = null;

perguntaAtual = 0;

perguntasPerfil: PerguntaPerfil[] = [

  {
    pergunta: 'Como você descreveria sua experiência com investimentos?',
    alternativas: [
      { texto: 'Nunca investi ou conheço muito pouco.', pontos: 1 },
      { texto: 'Já investi em algumas modalidades mais simples.', pontos: 2 },
      { texto: 'Tenho experiência com diferentes tipos de investimentos.', pontos: 3 }
    ]
  },

  {
    pergunta: 'Qual é seu principal objetivo ao investir?',
    alternativas: [
      { texto: 'Preservar meu dinheiro e evitar perdas.', pontos: 1 },
      { texto: 'Fazer meu patrimônio crescer equilibrando riscos e retornos.', pontos: 2 },
      { texto: 'Buscar altos retornos, mesmo assumindo riscos maiores.', pontos: 3 }
    ]
  },

  {
    pergunta: 'Por quanto tempo você pretende deixar seu dinheiro investido?',
    alternativas: [
      { texto: 'Menos de 1 ano.', pontos: 1 },
      { texto: 'Entre 1 e 5 anos.', pontos: 2 },
      { texto: 'Mais de 5 anos.', pontos: 3 }
    ]
  },

  {
    pergunta: 'Imagine que seus investimentos sofreram uma queda de 15%. O que você faria?',
    alternativas: [
      { texto: 'Resgataria o dinheiro para evitar perdas maiores.', pontos: 1 },
      { texto: 'Manteria os investimentos e acompanharia a situação.', pontos: 2 },
      { texto: 'Consideraria investir mais, aproveitando a queda.', pontos: 3 }
    ]
  },

  {
    pergunta: 'Qual nível de risco você aceitaria para tentar obter melhores rendimentos?',
    alternativas: [
      { texto: 'Baixo. Prefiro segurança e previsibilidade.', pontos: 1 },
      { texto: 'Moderado. Aceito algumas oscilações em busca de melhores resultados.', pontos: 2 },
      { texto: 'Alto. Aceito oscilações significativas em busca de retornos maiores.', pontos: 3 }
    ]
  }

];

// INICIAR QUESTIONÁRIO
iniciarQuestionario(): void {
  this.respostasPerfil = [];
  this.perguntaAtual = 0;
  this.resultadoPerfil = null;

  this.mostrarResultadoPerfil = false;
  this.mostrarQuestionario = true;
}

// SELECIONAR RESPOSTA
selecionarResposta(pontos: number): void {
  this.respostasPerfil[this.perguntaAtual] = pontos;
}

// AVANÇAR PERGUNTA
proximaPergunta(): void {
  if (this.respostasPerfil[this.perguntaAtual] === undefined) {
    return;
  }

  if (this.perguntaAtual < this.perguntasPerfil.length - 1) {
    this.perguntaAtual++;
  } else {
    this.calcularPerfil();
  }
}

// VOLTAR PERGUNTA
perguntaAnterior(): void {
  if (this.perguntaAtual > 0) {
    this.perguntaAtual--;
  }
}

// CALCULAR PERFIL DO INVESTIDOR
calcularPerfil(): void {
  const pontuacao = this.respostasPerfil.reduce(
    (total, pontos) => total + pontos,
    0
  );

  let perfil: ResultadoPerfil['perfil'];
  let descricao: string;

  if (pontuacao <= 8) {
    perfil = 'Conservador';
    descricao =
      'Você demonstra preferência por segurança e previsibilidade. Em geral, tende a priorizar a preservação do dinheiro e a evitar grandes oscilações.';
  } else if (pontuacao <= 12) {
    perfil = 'Moderado';
    descricao =
      'Você demonstra equilíbrio entre segurança e rentabilidade. Aceita algumas oscilações em busca de melhores resultados, considerando os riscos envolvidos.';
  } else {
    perfil = 'Arrojado';
    descricao =
      'Você demonstra maior tolerância a riscos e interesse em buscar retornos mais elevados, mesmo diante de oscilações significativas.';
  }

  this.resultadoPerfil = {
    perfil,
    pontuacao,
    descricao
  };

  localStorage.setItem(
    this.perfilStorageKey,
    JSON.stringify(this.resultadoPerfil)
  );

  this.mostrarQuestionario = false;
  this.mostrarResultadoPerfil = true;
}

// =========================================
// CARTEIRA DEMONSTRATIVA
// =========================================

abrirCarteiraDemonstrativa(): void {

  if (this.carregando) return;

  // Invalida qualquer requisição de uma conversa anterior
  this.sessaoConversa++;

  // Limpa as mensagens
  this.mensagens = [];
  this.historico = [];

  // Limpa os campos do chat
  this.pergunta = '';
  this.erro = '';
  this.perguntaPendente = '';

  // Remove a conversa salva
  localStorage.removeItem(this.storageKey);

  // Abre a carteira demonstrativa
  this.mostrarCarteiraDemonstrativa = true;
}

voltarPerfilIniciante(): void {

  if (this.carregando) return;

  // Invalida qualquer requisição de uma conversa anterior
  this.sessaoConversa++;

  // Limpa as mensagens
  this.mensagens = [];
  this.historico = [];

  // Limpa os campos do chat
  this.pergunta = '';
  this.erro = '';
  this.perguntaPendente = '';

  // Remove a conversa salva
  localStorage.removeItem(this.storageKey);

  // Volta para o perfil iniciante
  this.mostrarCarteiraDemonstrativa = false;
}

investimentos: Investimento[] = [
  {
    nome: 'CDB Banco Inter',
    categoria: 'Renda fixa',
    valorAplicado: 4500,
    valorAtual: 4860
  },
  {
    nome: 'Fundo Multimercado',
    categoria: 'Fundos',
    valorAplicado: 2924,
    valorAtual: 3120
  },
  {
    nome: 'Ações',
    categoria: 'Ações',
    valorAplicado: 2223,
    valorAtual: 2500
  },
  {
    nome: 'Bitcoin',
    categoria: 'Criptoativos',
    valorAplicado: 2043,
    valorAtual: 2000
  }
];

// Aportes realizados no mês
aportesMensais = 1200;

  mensagens: Mensagem[] = [];

  historico: HistoricoMensagem[] = [];

  pergunta = '';
  carregando = false;
  erro = '';

  // Pergunta que apresentou erro e poderá ser reenviada
  perguntaPendente = '';

  private readonly storageKey = 'mykash-investimentos-chat-v1';

  private readonly perfilStorageKey = 'mykash-perfil-investidor';

  constructor(private assistente: AssistenteInvestimentos) {}

  ngOnInit(): void {
  this.carregarConversa();
  this.carregarPerfil();
}

  // =========================================
  // CARREGAR PERFIL DO INVESTIDOR
  // =========================================

  carregarPerfil(): void {
    try {
      const perfilSalvo = localStorage.getItem(this.perfilStorageKey);

      if (!perfilSalvo) return;

      const perfil: ResultadoPerfil = JSON.parse(perfilSalvo);

      if (
        !['Conservador', 'Moderado', 'Arrojado'].includes(perfil.perfil) ||
        typeof perfil.pontuacao !== 'number' ||
        typeof perfil.descricao !== 'string'
      ) {
        return;
      }

      this.resultadoPerfil = perfil;

    } catch (erro) {
      console.error('Erro ao recuperar perfil do investidor:', erro);
      this.resultadoPerfil = null;
    }
  }

  // =========================================
  // CARREGAR CONVERSA SALVA
  // =========================================

  carregarConversa(): void {

    try {

      const conversaSalva = localStorage.getItem(this.storageKey);

      if (!conversaSalva) return;

      const dados: ConversaSalva = JSON.parse(conversaSalva);

      if (Array.isArray(dados.mensagens)) {
        this.mensagens = dados.mensagens.filter(
          mensagem =>
            (mensagem.autor === 'usuario' ||
             mensagem.autor === 'assistente') &&
            typeof mensagem.texto === 'string'
        );
      }

      if (Array.isArray(dados.historico)) {
        this.historico = dados.historico.filter(
          mensagem =>
            (mensagem.role === 'user' ||
             mensagem.role === 'model') &&
            typeof mensagem.text === 'string'
        );
      }

      // Recupera a posição da conversa
      this.rolarParaFinal();

    } catch (erro) {

      console.error('Erro ao recuperar conversa:', erro);

      this.mensagens = [];
      this.historico = [];

    }

  }

  // =========================================
  // SALVAR CONVERSA
  // =========================================

  salvarConversa(): void {

    try {

      const conversa: ConversaSalva = {
        mensagens: this.mensagens,
        historico: this.historico
      };

      localStorage.setItem(
        this.storageKey,
        JSON.stringify(conversa)
      );

    } catch (erro) {

      console.error('Erro ao salvar conversa:', erro);

    }

  }

  // =========================================
  // ENVIAR MENSAGEM
  // =========================================

  enviarMensagem(): void {

    const mensagem = this.pergunta.trim();

    if (!mensagem || this.carregando) return;

    // Exibe a mensagem do usuário
    this.mensagens.push({
      autor: 'usuario',
      texto: mensagem
    });

    this.pergunta = '';
    this.erro = '';
    this.perguntaPendente = '';

    this.salvarConversa();
    this.rolarParaFinal();

    this.solicitarResposta(mensagem);

  }

  // =========================================
  // SOLICITAR RESPOSTA AO GEMINI
  // =========================================

  private solicitarResposta(mensagem: string): void {

    this.carregando = true;
    this.erro = '';

    // Identifica a sessão em que a pergunta foi enviada
    const sessaoAtual = this.sessaoConversa;

    const contextoFinanceiro = this.obterContextoFinanceiro();

    this.assistente.enviarMensagem(
      mensagem,
      this.historico,
      contextoFinanceiro
    ).subscribe({

      next: (resposta) => {

        // Ignora respostas de sessões anteriores
        if (sessaoAtual !== this.sessaoConversa) return;

        this.mensagens.push({
          autor: 'assistente',
          texto: resposta.reply
        });

        this.historico.push(
          {
            role: 'user',
            text: mensagem
          },
          {
            role: 'model',
            text: resposta.reply
          }
        );

        this.perguntaPendente = '';

        this.salvarConversa();

        this.carregando = false;

        this.rolarParaFinal();

      },

      error: (erro) => {

        // Ignora erros de sessões anteriores
        if (sessaoAtual !== this.sessaoConversa) return;

        console.error('Erro ao conversar com o assistente:', erro);

        this.erro = 'Não foi possível obter uma resposta. Verifique sua conexão e tente novamente.';

        this.perguntaPendente = mensagem;

        this.carregando = false;

        this.rolarParaFinal();

      }

    });

  }

  // =========================================
  // TENTAR NOVAMENTE
  // =========================================

  tentarNovamente(): void {

    if (!this.perguntaPendente || this.carregando) return;

    const mensagem = this.perguntaPendente;

    this.erro = '';

    this.solicitarResposta(mensagem);

  }

  // =========================================
  // NOVA CONVERSA
  // =========================================

  novaConversa(): void {

    if (this.carregando) return;

    if (this.mensagens.length > 0) {

      const confirmar = window.confirm(
        'Deseja iniciar uma nova conversa? O histórico atual será apagado.'
      );

      if (!confirmar) return;

    }

    this.mensagens = [];
    this.historico = [];

    this.pergunta = '';
    this.erro = '';
    this.perguntaPendente = '';

    localStorage.removeItem(this.storageKey);

  }

  // =========================================
  // ROLAGEM AUTOMÁTICA
  // =========================================

  rolarParaFinal(): void {

    setTimeout(() => {

      const container = this.messagesContainer?.nativeElement;

      if (container) {

        container.scrollTo({
          top: container.scrollHeight,
          behavior: 'smooth'
        });

      }

    }, 100);

  }

  // =========================================
  // FORMATAR RESPOSTAS
  // =========================================

  formatarMensagem(texto: string): string {

    return marked.parse(texto, {
      async: false
    }) as string;

  }

  // =========================================
// INDICADORES DA CARTEIRA
// =========================================

// Soma dos valores aplicados
get totalAplicado(): number {
  return this.investimentos.reduce(
    (total, investimento) => total + investimento.valorAplicado,
    0
  );
}

// Patrimônio atual
get patrimonioTotal(): number {
  return this.investimentos.reduce(
    (total, investimento) => total + investimento.valorAtual,
    0
  );
}

// Rendimentos acumulados
get rendimentosTotal(): number {
  return this.patrimonioTotal - this.totalAplicado;
}

// Rentabilidade total em percentual
get rentabilidadeTotal(): number {
  if (this.totalAplicado === 0) return 0;

  return (this.rendimentosTotal / this.totalAplicado) * 100;
}

// Distribuição percentual por categoria
get distribuicaoCarteira() {
  const categorias = [
    'Renda fixa',
    'Fundos',
    'Ações',
    'Criptoativos'
  ] as const;

  return categorias.map(categoria => {
    const valor = this.investimentos
      .filter(investimento => investimento.categoria === categoria)
      .reduce(
        (total, investimento) => total + investimento.valorAtual,
        0
      );

    return {
      categoria,
      valor,
      percentual: this.patrimonioTotal > 0
        ? (valor / this.patrimonioTotal) * 100
        : 0
    };
  });
}

// =========================================
// CONTEXTO FINANCEIRO PARA O AGENTE
// =========================================

obterContextoFinanceiro(): ContextoFinanceiro {

  return {
    carteiraDemonstrativa: this.mostrarCarteiraDemonstrativa,

    perfilInvestidor: this.resultadoPerfil
      ? {
          perfil: this.resultadoPerfil.perfil,
          pontuacao: this.resultadoPerfil.pontuacao,
          descricao: this.resultadoPerfil.descricao
        }
      : null,

    investimentos: this.mostrarCarteiraDemonstrativa
      ? this.investimentos.map(investimento => {

      const rendimento =
        investimento.valorAtual - investimento.valorAplicado;

      const rentabilidade = investimento.valorAplicado > 0
        ? (rendimento / investimento.valorAplicado) * 100
        : 0;

      return {
        nome: investimento.nome,
        categoria: investimento.categoria,
        valorAplicado: investimento.valorAplicado,
        valorAtual: investimento.valorAtual,
        rendimento,
        rentabilidade
        };

      })
    : [],

    aportesMensais: this.mostrarCarteiraDemonstrativa
      ? this.aportesMensais
      : 0,

    totalAplicado: this.mostrarCarteiraDemonstrativa
      ? this.totalAplicado
      : 0,

    patrimonioTotal: this.mostrarCarteiraDemonstrativa
      ? this.patrimonioTotal
      : 0,

    rendimentosTotal: this.mostrarCarteiraDemonstrativa
      ? this.rendimentosTotal
      : 0,

    rentabilidadeTotal: this.mostrarCarteiraDemonstrativa
      ? this.rentabilidadeTotal
      : 0,

    distribuicaoCarteira: this.mostrarCarteiraDemonstrativa
      ? this.distribuicaoCarteira
      : []

  };

}

}
