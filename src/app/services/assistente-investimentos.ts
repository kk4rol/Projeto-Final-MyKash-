
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

export interface RespostaAssistente {
  reply: string;
}

export interface HistoricoMensagem {
  role: 'user' | 'model';
  text: string;
}

// Dados financeiros enviados ao agente
export interface ContextoFinanceiro {
  carteiraDemonstrativa: boolean;

    perfilInvestidor: {
      perfil: 'Conservador' | 'Moderado' | 'Arrojado';
      pontuacao: number;
      descricao: string;
    } | null;

  investimentos: {
    nome: string;
    categoria: string;
    valorAplicado: number;
    valorAtual: number;
    rendimento: number;
    rentabilidade: number;
  }[];
  aportesMensais: number;
  totalAplicado: number;
  patrimonioTotal: number;
  rendimentosTotal: number;
  rentabilidadeTotal: number;
  distribuicaoCarteira: {
    categoria: string;
    valor: number;
    percentual: number;
  }[];
}

@Injectable({
  providedIn: 'root'
})
export class AssistenteInvestimentos {

  private readonly apiUrl = `${environment.apiUrl}/api/chat`;

  constructor(private http: HttpClient) {}

  enviarMensagem(
    message: string,
    history: HistoricoMensagem[],
    context: ContextoFinanceiro
  ): Observable<RespostaAssistente> {

    return this.http.post<RespostaAssistente>(this.apiUrl, {
      message,
      history,
      context
    });
  }
}
