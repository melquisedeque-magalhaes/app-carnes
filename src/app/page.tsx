"use client";

import { useState, useEffect, ChangeEvent, useRef } from "react";
import NextImage from "next/image";
import { CalendarIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Carne, Cliente, Parcela } from "@/lib/types";
import { supabase } from "@/lib/supabase";

const meses = [
  "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
  "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"
];

function generateId() {
  return Math.random().toString(36).substring(2, 9);
}

function generateParcelas(quantidade: number, dataInicio: string, titulo: string, descricao: string, versiculo: string): Parcela[] {
  const [ano, mes] = dataInicio.split("-").map(Number);
  const parcelas: Parcela[] = [];
  
  for (let i = 0; i < quantidade; i++) {
    const data = new Date(ano, mes - 1 + i, 1);
    parcelas.push({
      id: generateId(),
      numero: i + 1,
      mes: data.getMonth() + 1,
      ano: data.getFullYear(),
      pago: false,
      titulo,
      descricao,
      versiculo,
    });
  }
  return parcelas;
}

function handleImageUpload(e: ChangeEvent<HTMLInputElement>, setImagem: (img: string) => void) {
  const file = e.target.files?.[0];
  if (file) {
    const reader = new FileReader();
    reader.onloadend = () => {
      setImagem(reader.result as string);
    };
    reader.readAsDataURL(file);
  }
}

function carregarImagem(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("Não foi possível carregar a imagem de fundo"));
    image.src = src;
  });
}

async function gerarImagemParcela(
  canvasRef: React.RefObject<HTMLCanvasElement | null>,
  parcela: Parcela,
  valor: number,
  cliente: string,
  tituloCarne: string,
  descricaoCarne: string,
  versiculoCarne: string,
  pixCarne: string,
  quantidadeTotal: number
): Promise<string | null> {
  const canvas = canvasRef.current;
  if (!canvas) return null;
  
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  if (parcela.imagem) {
    try {
      const bgImg = await carregarImagem(parcela.imagem);
      ctx.drawImage(bgImg, 0, 0, canvas.width, canvas.height);
      ctx.fillStyle = "rgba(0, 0, 0, 0.6)";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    } catch {
      const gradient = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
      gradient.addColorStop(0, "#1a1a2e");
      gradient.addColorStop(1, "#16213e");
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
  } else {
    const gradient = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
    gradient.addColorStop(0, "#1a1a2e");
    gradient.addColorStop(1, "#16213e");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }

  desenharTexto(ctx, canvas, parcela, valor, cliente, tituloCarne, descricaoCarne, versiculoCarne, pixCarne, quantidadeTotal);
  return canvas.toDataURL("image/png");
}

function desenharTexto(
  ctx: CanvasRenderingContext2D, 
  canvas: HTMLCanvasElement, 
  parcela: Parcela, 
  valor: number, 
  cliente: string, 
  tituloCarne: string,
  descricaoCarne: string,
  versiculoCarne: string,
  pixCarne: string,
  quantidadeTotal: number
) {
  const tituloExibicao = parcela.titulo || tituloCarne;
  const descricaoExibicao = parcela.descricao || descricaoCarne;
  const versiculoExibicao = parcela.versiculo || versiculoCarne;

  const margin = 40;
  const cardX = margin;
  const cardY = margin;
  const cardW = canvas.width - margin * 2;
  const cardH = canvas.height - margin * 2;
  const centerX = cardX + cardW / 2;

  const drawWrappedText = (
    text: string,
    x: number,
    startY: number,
    maxWidth: number,
    lineHeight: number,
    maxLines?: number
  ) => {
    const words = text.split(" ");
    let line = "";
    let y = startY;
    let lines = 0;

    for (let i = 0; i < words.length; i++) {
      const testLine = line + words[i] + " ";
      const metrics = ctx.measureText(testLine);
      if (metrics.width > maxWidth && i > 0) {
        lines += 1;
        if (maxLines && lines > maxLines) {
          break;
        }
        ctx.fillText(line.trim(), x, y);
        line = words[i] + " ";
        y += lineHeight;
      } else {
        line = testLine;
      }
    }

    if (line.trim() && (!maxLines || lines < maxLines)) {
      ctx.fillText(line.trim(), x, y);
      y += lineHeight;
    }

    return y;
  };

  ctx.fillStyle = "rgba(15, 23, 42, 0.86)";
  ctx.fillRect(cardX, cardY, cardW, cardH);

  ctx.strokeStyle = "#fbbf24";
  ctx.lineWidth = 2;
  ctx.strokeRect(cardX, cardY, cardW, cardH);

  const headerH = 150;
  ctx.fillStyle = "rgba(251, 191, 36, 0.08)";
  ctx.fillRect(cardX, cardY, cardW, headerH);

  ctx.textAlign = "center";

  if (tituloExibicao) {
    ctx.font = "bold 52px system-ui";
    ctx.fillStyle = "#fbbf24";
    ctx.fillText(tituloExibicao.toUpperCase(), centerX, cardY + 64);
  }

  const descricaoHeader = descricaoExibicao || "SEM DESCRIÇÃO";
  ctx.font = "600 24px system-ui";
  ctx.fillStyle = "#f8fafc";
  drawWrappedText(descricaoHeader, centerX, cardY + 110, cardW - 120, 26, 2);

  const contentX = cardX + 42;
  const valueX = cardX + cardW - 42;
  let y = cardY + headerH + 52;

  const drawRow = (label: string, value: string, highlight = false) => {
    ctx.textAlign = "left";
    ctx.font = "600 24px system-ui";
    ctx.fillStyle = "#cbd5e1";
    ctx.fillText(label, contentX, y);

    ctx.textAlign = "right";
    ctx.font = highlight ? "bold 34px system-ui" : "700 26px system-ui";
    ctx.fillStyle = highlight ? "#4ade80" : "#f8fafc";
    ctx.fillText(value, valueX, y);

    y += highlight ? 60 : 50;
  };

  drawRow("Contribuidor", cliente || "-", false);
  drawRow("PIX", pixCarne || "-", false);
  drawRow("Valor", `R$ ${valor.toFixed(2)}`, true);
  drawRow("Parcela", `${parcela.numero} de ${quantidadeTotal}`, false);
  drawRow("Referência", `${meses[parcela.mes - 1]} de ${parcela.ano}`, false);

  const stubY = cardY + cardH - 92;

  ctx.textAlign = "center";
  if (versiculoExibicao) {
    ctx.font = "italic 18px system-ui";
    ctx.fillStyle = "#94a3b8";
    drawWrappedText(versiculoExibicao, centerX, stubY + 42, cardW - 180, 24, 2);
  }
}

export default function Home() {
  const [carnes, setCarnes] = useState<Carne[]>([]);
  const [isDataLoaded, setIsDataLoaded] = useState(false);
  const [isOpenCriarCarne, setIsOpenCriarCarne] = useState(false);
  const [isOpenAddCliente, setIsOpenAddCliente] = useState(false);
  const [isEditParcelaOpen, setIsEditParcelaOpen] = useState(false);
  const [carneSelecionado, setCarneSelecionado] = useState<Carne | null>(null);
  const [parcelaSelecionada, setParcelaSelecionada] = useState<{carneId: string; clienteId: string; parcela: Parcela} | null>(null);
  
  const [novoTitulo, setNovoTitulo] = useState("");
  const [novaDescricao, setNovaDescricao] = useState("");
  const [novoVersiculo, setNovoVersiculo] = useState("");
  const [novoValor, setNovoValor] = useState("");
  const [novaQuantidade, setNovaQuantidade] = useState("12");
  const [novoPix, setNovoPix] = useState("");
  const [novaDataInicio, setNovaDataInicio] = useState(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  });
  const mesSelecionado = Number(novaDataInicio.split("-")[1]);
  const anoSelecionado = Number(novaDataInicio.split("-")[0]);
  const anoAtual = new Date().getFullYear();
  const anosDisponiveis = Array.from({ length: 11 }, (_, index) => String(anoAtual - 2 + index));
  const [isDataInicioOpen, setIsDataInicioOpen] = useState(false);
  
  const [nomeCliente, setNomeCliente] = useState("");
  const [expandedCliente, setExpandedCliente] = useState<string | null>(null);
  
  const [isOpenEnviar, setIsOpenEnviar] = useState(false);
  const [envioSelecionado, setEnvioSelecionado] = useState<{carneId: string; clienteId: string; parcela: Parcela} | null>(null);
  const [imagemGerada, setImagemGerada] = useState<string>("");
  
  const [imagemTemp, setImagemTemp] = useState("");
  const [versiculoTemp, setVersiculoTemp] = useState("");
  const [tituloTemp, setTituloTemp] = useState("");
  const [descricaoTemp, setDescricaoTemp] = useState("");
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const carregarDados = async () => {
      if (!supabase) {
        console.error("Supabase não configurado. Defina NEXT_PUBLIC_SUPABASE_URL e NEXT_PUBLIC_SUPABASE_ANON_KEY.");
        setIsDataLoaded(true);
        return;
      }

      const { data, error } = await supabase
        .from("app_state")
        .select("data")
        .eq("id", "carnes")
        .maybeSingle();

      if (error) {
        console.error("Erro ao carregar dados do Supabase:", error.message);
        setCarnes([]);
        setIsDataLoaded(true);
        return;
      }

      setCarnes((data?.data as Carne[]) || []);
      setIsDataLoaded(true);
    };

    carregarDados();
  }, []);

  useEffect(() => {
    if (!isDataLoaded) return;

    const persistirDados = async () => {
      if (!supabase) return;

      const { error } = await supabase.from("app_state").upsert({
        id: "carnes",
        data: carnes,
        updated_at: new Date().toISOString(),
      });

      if (error) {
        console.error("Erro ao salvar dados no Supabase:", error.message);
      }
    };

    persistirDados();
  }, [carnes, isDataLoaded]);

  const handleCriarCarne = () => {
    if (!novoTitulo || !novoValor || !novaDataInicio) return;

    const novoCarne: Carne = {
      id: generateId(),
      titulo: novoTitulo,
      descricao: novaDescricao,
      versiculo: novoVersiculo,
      valorParcela: Number(novoValor),
      quantidadeParcelas: Number(novaQuantidade),
      dataInicio: novaDataInicio,
      clientes: [],
      pix: novoPix,
      createdAt: new Date().toISOString(),
    };

    setCarnes([...carnes, novoCarne]);
    setNovoTitulo("");
    setNovaDescricao("");
    setNovoVersiculo("");
    setNovoValor("");
    setNovaQuantidade("12");
    setNovoPix("");
    setIsOpenCriarCarne(false);
  };

  const handleAddCliente = async () => {
    if (!carneSelecionado || !nomeCliente) return;

    const parcelas = generateParcelas(
      carneSelecionado.quantidadeParcelas,
      carneSelecionado.dataInicio,
      carneSelecionado.titulo,
      carneSelecionado.descricao,
      carneSelecionado.versiculo
    );

    const novoCliente: Cliente = {
      id: generateId(),
      nome: nomeCliente,
      parcelas,
    };

    const updatedCarnes = carnes.map(c => {
      if (c.id !== carneSelecionado.id) return c;
      return {
        ...c,
        clientes: [...c.clientes, novoCliente],
      };
    });

    setCarnes(updatedCarnes);

    if (supabase) {
      const { error } = await supabase.from("app_state").upsert({
        id: "carnes",
        data: updatedCarnes,
        updated_at: new Date().toISOString(),
      });

      if (error) {
        console.error("Erro ao salvar novo cliente no Supabase:", error.message);
      }
    }

    setNomeCliente("");
    setIsOpenAddCliente(false);
  };

  const togglePagamento = (carneId: string, clienteId: string, parcelaId: string) => {
    setCarnes(carnes.map((c: Carne) => {
      if (c.id !== carneId) return c;
      return {
        ...c,
        clientes: c.clientes.map(cliente => {
          if (cliente.id !== clienteId) return cliente;
          return {
            ...cliente,
            parcelas: cliente.parcelas.map((p: Parcela) => {
              if (p.id !== parcelaId) return p;
              return {
                ...p,
                pago: !p.pago,
                dataPagamento: !p.pago ? new Date().toISOString() : undefined,
              };
            }),
          };
        }),
      };
    }));
  };

  const openEditParcela = (carneId: string, clienteId: string, parcela: Parcela) => {
    setParcelaSelecionada({ carneId, clienteId, parcela });
    setImagemTemp(parcela.imagem || "");
    setVersiculoTemp(parcela.versiculo || "");
    setTituloTemp(parcela.titulo || "");
    setDescricaoTemp(parcela.descricao || "");
    setIsEditParcelaOpen(true);
  };

  const saveParcela = () => {
    if (!parcelaSelecionada) return;
    
    setCarnes(carnes.map((c: Carne) => {
      if (c.id !== parcelaSelecionada.carneId) return c;
      return {
        ...c,
        clientes: c.clientes.map(cliente => {
          if (cliente.id !== parcelaSelecionada.clienteId) return cliente;
          return {
            ...cliente,
            parcelas: cliente.parcelas.map((p: Parcela) => {
              if (p.id !== parcelaSelecionada.parcela.id) return p;
              return {
                ...p,
                imagem: imagemTemp,
                versiculo: versiculoTemp,
                titulo: tituloTemp,
                descricao: descricaoTemp,
              };
            }),
          };
        }),
      };
    }));
    
    setIsEditParcelaOpen(false);
    setParcelaSelecionada(null);
  };

  const baixarImagem = async () => {
    if (!parcelaSelecionada || !canvasRef.current) return;
    
    const carne = carnes.find(c => c.id === parcelaSelecionada.carneId);
    const cliente = carne?.clientes.find(cl => cl.id === parcelaSelecionada.clienteId);
    if (!carne || !cliente) return;
    
    const imagem = await gerarImagemParcela(
      canvasRef, 
      parcelaSelecionada.parcela, 
      carne.valorParcela, 
      cliente.nome,
      carne.titulo,
      carne.descricao,
      carne.versiculo,
      carne.pix || "",
      carne.quantidadeParcelas
    );
    if (!imagem) return;
    
    const link = document.createElement("a");
    link.download = `carne-${meses[parcelaSelecionada.parcela.mes - 1]}-${parcelaSelecionada.parcela.ano}-${cliente.nome}.png`;
    link.href = imagem;
    link.click();
  };

  const deleteCarne = (carneId: string) => {
    if (confirm("Tem certeza que deseja excluir este carnê e todos os clientes?")) {
      setCarnes(carnes.filter(c => c.id !== carneId));
    }
  };

  const deleteCliente = (carneId: string, clienteId: string) => {
    if (confirm("Tem certeza que deseja excluir este cliente?")) {
      setCarnes(carnes.map(c => {
        if (c.id !== carneId) return c;
        return {
          ...c,
          clientes: c.clientes.filter(cliente => cliente.id !== clienteId),
        };
      }));
    }
  };

  const getTotalPago = (carne: Carne, cliente: Cliente): number => {
    return cliente.parcelas.filter((p: Parcela) => p.pago).reduce((acc: number) => acc + carne.valorParcela, 0);
  };

  const getTotalAPagar = (carne: Carne, cliente: Cliente): number => {
    return cliente.parcelas.length * carne.valorParcela;
  };

  const openAddCliente = (carne: Carne) => {
    setCarneSelecionado(carne);
    setIsOpenAddCliente(true);
  };

  const openEnviarImagem = async (carneId: string, clienteId: string, parcela: Parcela) => {
    const carne = carnes.find(c => c.id === carneId);
    const cliente = carne?.clientes.find(cl => cl.id === clienteId);
    if (!carne || !cliente) return;
    
    setEnvioSelecionado({ carneId, clienteId, parcela });
    
    const imagem = await gerarImagemParcela(
      canvasRef, 
      parcela, 
      carne.valorParcela, 
      cliente.nome,
      carne.titulo,
      carne.descricao,
      carne.versiculo,
      carne.pix || "",
      carne.quantidadeParcelas
    );
    if (!imagem) return;

    setImagemGerada(imagem);
    
    setIsOpenEnviar(true);
  };

  const baixarImagemCobranca = () => {
    if (!envioSelecionado || !imagemGerada) return;
    
    const carne = carnes.find(c => c.id === envioSelecionado.carneId);
    const cliente = carne?.clientes.find(cl => cl.id === envioSelecionado.clienteId);
    if (!carne || !cliente) return;
    
    const link = document.createElement("a");
    link.download = `carne-${meses[envioSelecionado.parcela.mes - 1]}-${envioSelecionado.parcela.ano}-${cliente.nome}.png`;
    link.href = imagemGerada;
    link.click();
  };

  return (
    <div className="min-h-screen bg-zinc-50 px-4 py-6 sm:px-6 lg:px-8">
      <canvas ref={canvasRef} width={900} height={600} className="hidden" />
      
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <h1 className="text-2xl sm:text-3xl font-bold text-zinc-900">Gerenciamento de Carnês</h1>
          <Dialog open={isOpenCriarCarne} onOpenChange={setIsOpenCriarCarne}>
            <DialogTrigger asChild>
              <Button>Novo Carnê</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Criar Novo Carnê</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 mt-4">
                <div>
                  <Label htmlFor="titulo" className="mb-2 block">Título do Carnê</Label>
                  <Input
                    id="titulo"
                    value={novoTitulo}
                    onChange={(e: ChangeEvent<HTMLInputElement>) => setNovoTitulo(e.target.value)}
                    placeholder="Ex: MENSALIDADE"
                  />
                </div>
                <div>
                  <Label htmlFor="descricao" className="mb-2 block">Descrição</Label>
                  <Input
                    id="descricao"
                    value={novaDescricao}
                    onChange={(e: ChangeEvent<HTMLInputElement>) => setNovaDescricao(e.target.value)}
                    placeholder="Ex: Obrigado pela parceria"
                  />
                </div>
                <div>
                  <Label htmlFor="versiculo" className="mb-2 block">Versículo Bíblico</Label>
                  <Input
                    id="versiculo"
                    value={novoVersiculo}
                    onChange={(e: ChangeEvent<HTMLInputElement>) => setNovoVersiculo(e.target.value)}
                    placeholder="Ex: João 3:16 - Porque amou..."
                  />
                </div>
                <div>
                  <Label htmlFor="valor" className="mb-2 block">Valor da Parcela (R$)</Label>
                  <Input
                    id="valor"
                    type="number"
                    value={novoValor}
                    onChange={(e: ChangeEvent<HTMLInputElement>) => setNovoValor(e.target.value)}
                    placeholder="0,00"
                  />
                </div>
                <div>
                  <Label htmlFor="quantidade" className="mb-2 block">Quantidade de Parcelas</Label>
                  <Input
                    id="quantidade"
                    type="number"
                    value={novaQuantidade}
                    onChange={(e: ChangeEvent<HTMLInputElement>) => setNovaQuantidade(e.target.value)}
                    min="1"
                    max="120"
                  />
                </div>
                <div>
                  <Label htmlFor="dataInicio" className="mb-2 block">Data de Início</Label>
                  <Popover
                    open={isDataInicioOpen}
                    onOpenChange={(open) => {
                      setIsDataInicioOpen(open);
                    }}
                  >
                    <PopoverTrigger asChild>
                      <Button
                        id="dataInicio"
                        type="button"
                        variant="outline"
                        className="w-full justify-start text-left font-normal"
                      >
                        <CalendarIcon className="mr-2 size-4" />
                        {meses[Number(novaDataInicio.split("-")[1]) - 1]} {novaDataInicio.split("-")[0]}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-72" align="start">
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <Label className="mb-1 block text-xs">Mês</Label>
                          <Select
                            value={String(mesSelecionado)}
                            onValueChange={(value) => {
                              setNovaDataInicio(`${anoSelecionado}-${String(Number(value)).padStart(2, "0")}`);
                            }}
                          >
                            <SelectTrigger className="w-full">
                              <SelectValue placeholder="Mês" />
                            </SelectTrigger>
                            <SelectContent>
                              {meses.map((mes, index) => (
                                <SelectItem key={mes} value={String(index + 1)}>
                                  {mes}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>

                        <div>
                          <Label className="mb-1 block text-xs">Ano</Label>
                          <Select
                            value={String(anoSelecionado)}
                            onValueChange={(value) => {
                              setNovaDataInicio(`${value}-${String(mesSelecionado).padStart(2, "0")}`);
                            }}
                          >
                            <SelectTrigger className="w-full">
                              <SelectValue placeholder="Ano" />
                            </SelectTrigger>
                            <SelectContent>
                              {anosDisponiveis.map((ano) => (
                                <SelectItem key={ano} value={ano}>
                                  {ano}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      </div>

                      <Button type="button" size="sm" className="mt-3 w-full" onClick={() => setIsDataInicioOpen(false)}>
                        Confirmar mês
                      </Button>
                    </PopoverContent>
                  </Popover>
                </div>
                <div>
                  <Label htmlFor="pix" className="mb-2 block">Chave PIX</Label>
                  <Input
                    id="pix"
                    value={novoPix}
                    onChange={(e: ChangeEvent<HTMLInputElement>) => setNovoPix(e.target.value)}
                    placeholder="CPF, CNPJ, telefone ou email"
                  />
                </div>
                <Button onClick={handleCriarCarne} className="w-full">
                  Criar Carnê
                </Button>
              </div>
            </DialogContent>
          </Dialog>

          <Dialog open={isOpenAddCliente} onOpenChange={setIsOpenAddCliente}>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Adicionar Cliente ao Carnê: {carneSelecionado?.titulo}</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 mt-4">
                <div>
                  <Label htmlFor="nomeCliente" className="mb-2 block">Nome do Cliente</Label>
                  <Input
                    id="nomeCliente"
                    value={nomeCliente}
                    onChange={(e: ChangeEvent<HTMLInputElement>) => setNomeCliente(e.target.value)}
                    placeholder="Digite o nome do cliente"
                  />
                </div>
                <Button onClick={handleAddCliente} className="w-full">
                  Adicionar Cliente
                </Button>
              </div>
            </DialogContent>
          </Dialog>

          <Dialog open={isEditParcelaOpen} onOpenChange={setIsEditParcelaOpen}>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>
                  Editar Parcela {parcelaSelecionada?.parcela.numero} - {parcelaSelecionada ? meses[parcelaSelecionada.parcela.mes - 1] : ""}
                </DialogTitle>
              </DialogHeader>
              <div className="space-y-4 mt-4">
                <div>
                  <Label className="mb-2 block">Imagem de Fundo</Label>
                  <div className="mt-2 border-2 border-dashed border-zinc-300 rounded-lg p-4 text-center">
                    {imagemTemp ? (
                      <div className="relative">
                        <NextImage
                          src={imagemTemp}
                          alt="Preview"
                          width={320}
                          height={160}
                          unoptimized
                          className="max-h-40 w-auto mx-auto rounded"
                        />
                        <Button
                          variant="destructive"
                          size="sm"
                          className="mt-2"
                          onClick={() => setImagemTemp("")}
                        >
                          Remover
                        </Button>
                      </div>
                    ) : (
                      <div>
                        <Input
                          type="file"
                          accept="image/*"
                          onChange={(e: ChangeEvent<HTMLInputElement>) => handleImageUpload(e, setImagemTemp)}
                          className="hidden"
                          id="imagem-parcela"
                        />
                        <Label htmlFor="imagem-parcela" className="cursor-pointer text-zinc-500 hover:text-zinc-700">
                          Clique para adicionar uma imagem
                        </Label>
                      </div>
                    )}
                  </div>
                </div>
                <div>
                  <Label htmlFor="titulo-parcela" className="mb-2 block">Título</Label>
                  <Input
                    id="titulo-parcela"
                    value={tituloTemp}
                    onChange={(e: ChangeEvent<HTMLInputElement>) => setTituloTemp(e.target.value)}
                    placeholder="Ex: MENSALIDADE"
                  />
                </div>
                <div>
                  <Label htmlFor="descricao-parcela" className="mb-2 block">Descrição</Label>
                  <Input
                    id="descricao-parcela"
                    value={descricaoTemp}
                    onChange={(e: ChangeEvent<HTMLInputElement>) => setDescricaoTemp(e.target.value)}
                    placeholder="Ex: Obrigado pela parceria..."
                  />
                </div>
                <div>
                  <Label htmlFor="versiculo-parcela" className="mb-2 block">Versículo Bíblico</Label>
                  <Input
                    id="versiculo-parcela"
                    value={versiculoTemp}
                    onChange={(e: ChangeEvent<HTMLInputElement>) => setVersiculoTemp(e.target.value)}
                    placeholder="Ex: João 3:16 - Porque amou..."
                  />
                </div>
                <div className="flex gap-2">
                  <Button onClick={saveParcela} className="flex-1">
                    Salvar
                  </Button>
                  <Button variant="outline" onClick={baixarImagem} className="flex-1">
                    Baixar Imagem
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>

          <Dialog open={isOpenEnviar} onOpenChange={setIsOpenEnviar}>
            <DialogContent className="max-w-lg">
              <DialogHeader>
                <DialogTitle>
                  Gerar Imagem - Parcela {envioSelecionado?.parcela.numero} de {envioSelecionado ? meses[envioSelecionado.parcela.mes - 1] : ""}
                </DialogTitle>
              </DialogHeader>
              <div className="space-y-4 mt-4">
                {imagemGerada && (
                  <div className="border rounded-lg p-2">
                    <NextImage
                      src={imagemGerada}
                      alt="Preview"
                      width={900}
                      height={600}
                      unoptimized
                      className="w-full h-auto rounded"
                    />
                  </div>
                )}
                
                <Button onClick={baixarImagemCobranca} className="w-full">
                  Baixar Imagem
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        {!isDataLoaded ? (
          <Card>
            <CardContent className="py-10 text-center text-zinc-500 space-y-2">
              <p className="font-medium text-zinc-700">Carregando dados...</p>
              <p className="text-sm">Sincronizando carnês.</p>
            </CardContent>
          </Card>
        ) : carnes.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center text-zinc-500">
              Nenhum carnê criado ainda. Clique em &quot;Novo Carnê&quot; para começar.
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 sm:gap-5">
            {carnes.map((carne) => (
              <Card key={carne.id}>
                <CardHeader className="pb-3">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                      <CardTitle className="text-xl text-amber-600">{carne.titulo}</CardTitle>
                      {carne.descricao && (
                        <p className="text-sm text-zinc-500 mt-1">{carne.descricao}</p>
                      )}
                      <p className="text-xs text-zinc-400 mt-1">
                        R$ {carne.valorParcela.toFixed(2)} por parcela | {carne.quantidadeParcelas}x | Início: {meses[parseInt(carne.dataInicio.split("-")[1]) - 1]} {carne.dataInicio.split("-")[0]}
                      </p>
                      {carne.versiculo && (
                        <p className="text-xs text-zinc-400 mt-1 italic">&quot;{carne.versiculo}&quot;</p>
                      )}
                    </div>
                    <div className="flex gap-2 flex-wrap">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => openAddCliente(carne)}
                      >
                        + Cliente
                      </Button>
                      <Button
                        variant="destructive"
                        size="sm"
                        onClick={() => deleteCarne(carne.id)}
                      >
                        Excluir
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  {carne.clientes.length === 0 ? (
                    <p className="text-zinc-400 text-sm">Nenhum cliente cadastrado. Clique em &quot;+ Cliente&quot; para adicionar.</p>
                  ) : (
                    <div className="space-y-3 sm:space-y-4">
                      {carne.clientes.map((cliente) => (
                        <div key={cliente.id} className="border rounded-lg p-3 sm:p-4">
                          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between mb-3">
                            <h3 className="font-semibold text-lg">{cliente.nome}</h3>
                            <div className="flex gap-2 items-center flex-wrap">
                              <span className="text-sm text-zinc-500">
                                <span className="text-green-600 font-medium">
                                  R$ {getTotalPago(carne, cliente).toFixed(2)}
                                </span>{" "}
                                / R$ {getTotalAPagar(carne, cliente).toFixed(2)}
                              </span>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setExpandedCliente(expandedCliente === `${carne.id}-${cliente.id}` ? null : `${carne.id}-${cliente.id}`)}
                              >
                                {expandedCliente === `${carne.id}-${cliente.id}` ? "Ocultar" : "Ver"} Parcelas
                              </Button>
                              <Button
                                variant="destructive"
                                size="sm"
                                onClick={() => deleteCliente(carne.id, cliente.id)}
                              >
                                Excluir
                              </Button>
                            </div>
                          </div>
                          <p className="text-xs text-zinc-400">
                            {cliente.parcelas.filter((p: Parcela) => p.pago).length}/{cliente.parcelas.length} parcelas pagas
                          </p>

                          {expandedCliente === `${carne.id}-${cliente.id}` && (
                            <Table className="mt-3">
                              <TableHeader>
                                <TableRow>
                                  <TableHead>Nº</TableHead>
                                  <TableHead>Mês</TableHead>
                                  <TableHead>Valor</TableHead>
                                  <TableHead>Título</TableHead>
                                  <TableHead>Descrição</TableHead>
                                  <TableHead>Imagem</TableHead>
                                  <TableHead>Versículo</TableHead>
                                  <TableHead>Status</TableHead>
                                  <TableHead>Ações</TableHead>
                                </TableRow>
                              </TableHeader>
                              <TableBody>
                                {cliente.parcelas.map((parcela: Parcela) => (
                                  <TableRow key={parcela.id}>
                                    <TableCell>{parcela.numero}</TableCell>
                                    <TableCell>
                                      {meses[parcela.mes - 1]}/{parcela.ano}
                                    </TableCell>
                                    <TableCell className="font-medium">R$ {carne.valorParcela.toFixed(2)}</TableCell>
                                    <TableCell className="max-w-20 truncate text-xs">
                                      {parcela.titulo || "-"}
                                    </TableCell>
                                    <TableCell className="max-w-30 truncate text-xs">
                                      {parcela.descricao || "-"}
                                    </TableCell>
                                    <TableCell>
                                      {parcela.imagem ? (
                                        <span className="text-green-600">✓</span>
                                      ) : (
                                        <span className="text-zinc-400">-</span>
                                      )}
                                    </TableCell>
                                    <TableCell className="max-w-30 truncate text-xs">
                                      {parcela.versiculo || "-"}
                                    </TableCell>
                                    <TableCell>
                                      <span className={parcela.pago ? "text-green-600 font-medium" : "text-red-600"}>
                                        {parcela.pago ? "Pago" : "Pendente"}
                                      </span>
                                    </TableCell>
                                    <TableCell>
                                      <div className="flex gap-1 flex-wrap">
                                        <Button
                                          size="sm"
                                          variant="outline"
                                          onClick={() => openEditParcela(carne.id, cliente.id, parcela)}
                                        >
                                          Editar
                                        </Button>
                                        <Button
                                          size="sm"
                                          variant="outline"
                                          onClick={() => openEnviarImagem(carne.id, cliente.id, parcela)}
                                          className="text-green-600 border-green-600 hover:bg-green-50"
                                        >
                                          Enviar
                                        </Button>
                                        <Button
                                          size="sm"
                                          variant={parcela.pago ? "outline" : "default"}
                                          onClick={() => togglePagamento(carne.id, cliente.id, parcela.id)}
                                        >
                                          {parcela.pago ? "Desfazer" : "Pagar"}
                                        </Button>
                                      </div>
                                    </TableCell>
                                  </TableRow>
                                ))}
                              </TableBody>
                            </Table>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
