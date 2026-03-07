export interface Parcela {
  id: string;
  numero: number;
  mes: number;
  ano: number;
  pago: boolean;
  dataPagamento?: string;
  imagem?: string;
  versiculo?: string;
  titulo?: string;
  descricao?: string;
}

export interface Cliente {
  id: string;
  nome: string;
  telefone?: string;
  parcelas: Parcela[];
}

export interface Carne {
  id: string;
  titulo: string;
  descricao: string;
  versiculo: string;
  valorParcela: number;
  quantidadeParcelas: number;
  dataInicio: string;
  clientes: Cliente[];
  pix?: string;
  createdAt: string;
}
