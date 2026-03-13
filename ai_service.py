#!/usr/bin/env python3
"""
Meu Super Pro - AI Service
Microserviço de Inteligência Artificial para análise de faturas e assistente virtual
"""

import os
import sys
import json
import re
import math
from datetime import datetime, timedelta
from typing import Dict, List, Any, Optional, Tuple
from dataclasses import dataclass, asdict

from flask import Flask, request, jsonify
from flask_cors import CORS
import pandas as pd
import numpy as np
from sklearn.ensemble import IsolationForest, RandomForestClassifier, GradientBoostingRegressor
from sklearn.preprocessing import StandardScaler
from sklearn.model_selection import train_test_split
from sklearn.metrics import classification_report, mean_absolute_error

# Configuração do Flask
app = Flask(__name__)
CORS(app)

# Configurações
PORT = int(os.environ.get('AI_PORT', 5001))
DEBUG = os.environ.get('AI_DEBUG', 'false').lower() == 'true'
MODELS_DIR = os.path.join(os.path.dirname(__file__), 'models')
UPLOADS_DIR = os.path.join(os.path.dirname(__file__), 'uploads')

# Criar diretórios se não existirem
os.makedirs(MODELS_DIR, exist_ok=True)
os.makedirs(UPLOADS_DIR, exist_ok=True)

# ==================== CLASSES DE DADOS ====================

@dataclass
class AnaliseFatura:
    """Resultado da análise de uma fatura"""
    fatura_id: str
    probabilidade_atraso: float
    risco: str  # 'baixo', 'medio', 'alto', 'critico'
    dias_estimados_atraso: int
    fatores_risco: List[str]
    recomendacao: str

@dataclass
class AnomaliaDetectada:
    """Anomalia detectada no sistema"""
    tipo: str
    severidade: str  # 'baixa', 'media', 'alta', 'critica'
    descricao: str
    entidade_id: Optional[str]
    entidade_tipo: Optional[str]
    valor_esperado: Optional[float]
    valor_real: Optional[float]
    sugestao: str

@dataclass
class PrevisaoFluxoCaixa:
    """Previsão de fluxo de caixa"""
    mes: int
    ano: int
    entrada_prevista: float
    saida_prevista: float
    saldo_previsto: float
    confianca: float
    alertas: List[str]

@dataclass
class ClassificacaoFornecedor:
    """Classificação automática de fornecedor"""
    fornecedor_id: str
    categoria: str  # 'principal', 'ocasional', 'risco', 'novo'
    score: float
    historico_pagamentos: Dict[str, Any]
    tendencia: str  # 'crescente', 'estavel', 'decrescente'
    recomendacao: str

@dataclass
class SugestaoPagamento:
    """Sugestão inteligente de pagamento"""
    fatura_id: str
    prioridade: int
    score: float
    motivo: str
    economia_potencial: float
    risco_atraso: float

@dataclass
class ErroContabilistico:
    """Erro contabilístico detectado"""
    tipo: str
    descricao: str
    entidade_id: Optional[str]
    entidade_tipo: Optional[str]
    valor_involvido: Optional[float]
    sugestao_correcao: str
    severidade: str

# ==================== MODELOS DE IA ====================

class ModeloPrevisaoAtraso:
    """Modelo para prever atrasos em faturas"""
    
    def __init__(self):
        self.model = RandomForestClassifier(
            n_estimators=100,
            max_depth=10,
            random_state=42,
            class_weight='balanced'
        )
        self.scaler = StandardScaler()
        self.treinado = False
        
    def extrair_features(self, fatura: Dict, historico_fornecedor: List[Dict]) -> np.ndarray:
        """Extrair features de uma fatura para o modelo"""
        features = []
        
        # Valor da fatura (normalizado)
        valor = float(fatura.get('valor', 0))
        features.append(valor / 1000.0)  # Normalizar por 1000
        
        # Dias até vencimento
        data_vencimento = fatura.get('data_vencimento')
        if data_vencimento:
            if isinstance(data_vencimento, str):
                data_vencimento = datetime.fromisoformat(data_vencimento.replace('Z', '+00:00'))
            dias_ate_vencimento = (data_vencimento - datetime.now()).days
        else:
            dias_ate_vencimento = 30
        features.append(dias_ate_vencimento)
        
        # Histórico do fornecedor
        total_faturas = len(historico_fornecedor)
        faturas_atrasadas = sum(1 for f in historico_fornecedor if f.get('dias_atraso', 0) > 0)
        taxa_atraso = faturas_atrasadas / total_faturas if total_faturas > 0 else 0
        features.append(taxa_atraso)
        
        # Média de dias de atraso do fornecedor
        media_atraso = np.mean([f.get('dias_atraso', 0) for f in historico_fornecedor]) if historico_fornecedor else 0
        features.append(media_atraso)
        
        # Valor médio das faturas do fornecedor
        valor_medio = np.mean([float(f.get('valor', 0)) for f in historico_fornecedor]) if historico_fornecedor else valor
        features.append(valor / valor_medio if valor_medio > 0 else 1.0)
        
        # Mês da fatura (sazonalidade)
        data_emissao = fatura.get('data_emissao', datetime.now().isoformat())
        if isinstance(data_emissao, str):
            data_emissao = datetime.fromisoformat(data_emissao.replace('Z', '+00:00'))
        features.append(data_emissao.month)
        
        # Dia da semana
        features.append(data_emissao.weekday())
        
        return np.array(features).reshape(1, -1)
    
    def treinar(self, faturas: List[Dict], historico: Dict[str, List[Dict]]):
        """Treinar o modelo com dados históricos"""
        if len(faturas) < 10:
            print("Dados insuficientes para treinar o modelo")
            return False
            
        X = []
        y = []
        
        for fatura in faturas:
            fornecedor_id = fatura.get('fornecedor_id')
            hist = historico.get(fornecedor_id, [])
            
            features = self.extrair_features(fatura, hist)[0]
            X.append(features)
            
            # Label: 1 se atrasou, 0 se não
            dias_atraso = fatura.get('dias_atraso', 0)
            y.append(1 if dias_atraso > 0 else 0)
        
        X = np.array(X)
        y = np.array(y)
        
        # Treinar
        self.scaler.fit(X)
        X_scaled = self.scaler.transform(X)
        self.model.fit(X_scaled, y)
        self.treinado = True
        
        return True
    
    def prever(self, fatura: Dict, historico_fornecedor: List[Dict]) -> Dict:
        """Prever probabilidade de atraso para uma fatura"""
        if not self.treinado:
            # Usar heurísticas se modelo não estiver treinado
            return self._prever_heuristico(fatura, historico_fornecedor)
        
        features = self.extrair_features(fatura, historico_fornecedor)
        features_scaled = self.scaler.transform(features)
        
        probabilidade = self.model.predict_proba(features_scaled)[0][1]
        
        return {
            'probabilidade_atraso': float(probabilidade),
            'risco': self._classificar_risco(probabilidade),
            'dias_estimados_atraso': self._estimar_dias_atraso(probabilidade, historico_fornecedor)
        }
    
    def _prever_heuristico(self, fatura: Dict, historico: List[Dict]) -> Dict:
        """Previsão baseada em heurísticas quando não há modelo treinado"""
        taxa_atraso = sum(1 for f in historico if f.get('dias_atraso', 0) > 0) / len(historico) if historico else 0.3
        
        # Ajustar baseado no valor
        valor = float(fatura.get('valor', 0))
        if valor > 5000:
            taxa_atraso *= 1.2
        
        # Ajustar baseado nos dias até vencimento
        data_vencimento = fatura.get('data_vencimento')
        if data_vencimento:
            if isinstance(data_vencimento, str):
                data_vencimento = datetime.fromisoformat(data_vencimento.replace('Z', '+00:00'))
            dias_ate = (data_vencimento - datetime.now()).days
            if dias_ate < 3:
                taxa_atraso *= 1.3
        
        probabilidade = min(taxa_atraso, 0.95)
        
        return {
            'probabilidade_atraso': probabilidade,
            'risco': self._classificar_risco(probabilidade),
            'dias_estimados_atraso': self._estimar_dias_atraso(probabilidade, historico)
        }
    
    def _classificar_risco(self, probabilidade: float) -> str:
        """Classificar o nível de risco"""
        if probabilidade < 0.2:
            return 'baixo'
        elif probabilidade < 0.4:
            return 'medio'
        elif probabilidade < 0.7:
            return 'alto'
        else:
            return 'critico'
    
    def _estimar_dias_atraso(self, probabilidade: float, historico: List[Dict]) -> int:
        """Estimar dias de atraso baseado na probabilidade e histórico"""
        if probabilidade < 0.2:
            return 0
        
        media_atraso = np.mean([f.get('dias_atraso', 0) for f in historico if f.get('dias_atraso', 0) > 0]) if historico else 7
        
        if math.isnan(media_atraso):
            media_atraso = 7
        
        return int(media_atraso * probabilidade)


class ModeloDetecaoAnomalias:
    """Modelo para detectar anomalias nas faturas"""
    
    def __init__(self):
        self.model = IsolationForest(
            contamination=0.1,
            random_state=42,
            n_estimators=100
        )
        self.scaler = StandardScaler()
        self.treinado = False
        self.valores_medios = {}
        
    def treinar(self, faturas: List[Dict]):
        """Treinar o modelo com faturas históricas"""
        if len(faturas) < 10:
            return False
        
        # Agrupar por fornecedor
        por_fornecedor = {}
        for f in faturas:
            fid = f.get('fornecedor_id')
            if fid not in por_fornecedor:
                por_fornecedor[fid] = []
            por_fornecedor[fid].append(f)
        
        # Calcular médias por fornecedor
        for fid, fats in por_fornecedor.items():
            valores = [float(f.get('valor', 0)) for f in fats]
            self.valores_medios[fid] = {
                'media': np.mean(valores),
                'std': np.std(valores),
                'min': np.min(valores),
                'max': np.max(valores)
            }
        
        # Features para o modelo
        X = []
        for f in faturas:
            features = self._extrair_features(f)
            X.append(features)
        
        X = np.array(X)
        self.scaler.fit(X)
        X_scaled = self.scaler.transform(X)
        
        self.model.fit(X_scaled)
        self.treinado = True
        
        return True
    
    def _extrair_features(self, fatura: Dict) -> List[float]:
        """Extrair features para detecção de anomalias"""
        valor = float(fatura.get('valor', 0))
        fornecedor_id = fatura.get('fornecedor_id')
        
        features = [valor / 1000.0]
        
        # Comparar com média do fornecedor
        if fornecedor_id in self.valores_medios:
            stats = self.valores_medios[fornecedor_id]
            features.append(valor / stats['media'] if stats['media'] > 0 else 1.0)
            features.append((valor - stats['media']) / stats['std'] if stats['std'] > 0 else 0.0)
        else:
            features.extend([1.0, 0.0])
        
        # Mês
        data = fatura.get('data_emissao', datetime.now().isoformat())
        if isinstance(data, str):
            data = datetime.fromisoformat(data.replace('Z', '+00:00'))
        features.append(data.month)
        
        return features
    
    def detectar(self, fatura: Dict) -> Dict:
        """Detectar se uma fatura é anômala"""
        anomalias = []
        severidade = 'baixa'
        
        valor = float(fatura.get('valor', 0))
        fornecedor_id = fatura.get('fornecedor_id')
        
        # Verificar contra média do fornecedor
        if fornecedor_id in self.valores_medios:
            stats = self.valores_medios[fornecedor_id]
            
            # Valor muito acima da média
            if stats['std'] > 0:
                zscore = (valor - stats['media']) / stats['std']
                
                if zscore > 3:
                    anomalias.append(f"Valor {valor:.2f}€ é {zscore:.1f} desvios padrão acima da média ({stats['media']:.2f}€)")
                    severidade = 'alta'
                elif zscore > 2:
                    anomalias.append(f"Valor {valor:.2f}€ é significativamente acima da média")
                    severidade = 'media'
                elif zscore < -2:
                    anomalias.append(f"Valor {valor:.2f}€ é significativamente abaixo da média")
        
        # Verificar duplicatas
        # (seria feito com dados históricos completos)
        
        # Usar modelo se treinado
        if self.treinado:
            features = self._extrair_features(fatura)
            features_scaled = self.scaler.transform(features.reshape(1, -1))
            predicao = self.model.predict(features_scaled)[0]
            
            if predicao == -1:
                anomalias.append("Padrão atípico detectado pelo modelo de IA")
                if severidade == 'baixa':
                    severidade = 'media'
        
        return {
            'is_anomalia': len(anomalias) > 0,
            'anomalias': anomalias,
            'severidade': severidade
        }


class ModeloFluxoCaixa:
    """Modelo para prever fluxo de caixa"""
    
    def __init__(self):
        self.model_entradas = GradientBoostingRegressor(
            n_estimators=100,
            max_depth=5,
            random_state=42
        )
        self.model_saidas = GradientBoostingRegressor(
            n_estimators=100,
            max_depth=5,
            random_state=42
        )
        self.treinado = False
        
    def treinar(self, dados_mensais: List[Dict]):
        """Treinar com dados mensais históricos"""
        if len(dados_mensais) < 6:
            return False
        
        df = pd.DataFrame(dados_mensais)
        
        # Features: mês, ano, tendência
        X = []
        for i, row in enumerate(dados_mensais):
            X.append([
                row['mes'],
                row['ano'],
                i,  # tendência temporal
                row.get('faturas_pagas', 0),
                row.get('faturas_pendentes', 0)
            ])
        
        X = np.array(X)
        y_entradas = df['entradas'].values if 'entradas' in df else df['total_pago'].values
        y_saidas = df['saidas'].values if 'saidas' in df else df['total_pendente'].values
        
        self.model_entradas.fit(X, y_entradas)
        self.model_saidas.fit(X, y_saidas)
        self.treinado = True
        
        return True
    
    def prever(self, mes: int, ano: int, dados_atuais: Dict) -> Dict:
        """Prever fluxo de caixa para um mês específico"""
        if not self.treinado:
            return self._prever_heuristico(mes, ano, dados_atuais)
        
        # Encontrar índice temporal
        meses_desde_inicio = (ano - 2024) * 12 + mes
        
        X = np.array([[mes, ano, meses_desde_inicio, 
                      dados_atuais.get('faturas_pagas', 0),
                      dados_atuais.get('faturas_pendentes', 0)]])
        
        entrada_prevista = max(0, self.model_entradas.predict(X)[0])
        saida_prevista = max(0, self.model_saidas.predict(X)[0])
        
        return {
            'entrada_prevista': float(entrada_prevista),
            'saida_prevista': float(saida_prevista),
            'saldo_previsto': float(entrada_prevista - saida_prevista),
            'confianca': 0.8
        }
    
    def _prever_heuristico(self, mes: int, ano: int, dados: Dict) -> Dict:
        """Previsão heurística quando não há modelo"""
        total_pago = dados.get('total_pago', 0)
        total_pendente = dados.get('total_pendente', 0)
        
        # Ajustar sazonalidade (dezembro tem mais despesas)
        fator_sazonal = 1.1 if mes == 12 else (0.9 if mes == 1 else 1.0)
        
        entrada_prevista = total_pago * fator_sazonal
        saida_prevista = total_pendente * fator_sazonal
        
        return {
            'entrada_prevista': float(entrada_prevista),
            'saida_prevista': float(saida_prevista),
            'saldo_previsto': float(entrada_prevista - saida_prevista),
            'confianca': 0.6
        }


# Instâncias dos modelos
modelo_atraso = ModeloPrevisaoAtraso()
modelo_anomalias = ModeloDetecaoAnomalias()
modelo_fluxo = ModeloFluxoCaixa()

# ==================== ROTAS DA API ====================

@app.route('/health', methods=['GET'])
def health():
    """Health check do serviço de IA"""
    return jsonify({
        'status': 'ok',
        'models': {
            'atraso': modelo_atraso.treinado,
            'anomalias': modelo_anomalias.treinado,
            'fluxo': modelo_fluxo.treinado
        },
        'timestamp': datetime.now().isoformat()
    })


@app.route('/api/ia/analisar-faturas', methods=['POST'])
def analisar_faturas():
    """Analisar faturas para prever atrasos e detectar anomalias"""
    data = request.json
    faturas = data.get('faturas', [])
    historico = data.get('historico', {})
    
    if not faturas:
        return jsonify({'erro': 'Nenhuma fatura fornecida'}), 400
    
    resultados = []
    
    for fatura in faturas:
        fornecedor_id = fatura.get('fornecedor_id')
        hist = historico.get(fornecedor_id, [])
        
        # Prever atraso
        previsao = modelo_atraso.prever(fatura, hist)
        
        # Detectar anomalias
        anomalia = modelo_anomalias.detectar(fatura)
        
        # Gerar recomendação
        recomendacao = gerar_recomendacao(fatura, previsao, anomalia)
        
        # Fatores de risco
        fatores_risco = identificar_fatores_risco(fatura, hist, previsao)
        
        resultado = AnaliseFatura(
            fatura_id=fatura.get('id', ''),
            probabilidade_atraso=previsao['probabilidade_atraso'],
            risco=previsao['risco'],
            dias_estimados_atraso=previsao['dias_estimados_atraso'],
            fatores_risco=fatores_risco,
            recomendacao=recomendacao
        )
        
        resultados.append(asdict(resultado))
    
    return jsonify({
        'sucesso': True,
        'analises': resultados,
        'total_analisado': len(resultados)
    })


def gerar_recomendacao(fatura: Dict, previsao: Dict, anomalia: Dict) -> str:
    """Gerar recomendação baseada na análise"""
    risco = previsao['risco']
    prob = previsao['probabilidade_atraso']
    
    if anomalia['is_anomalia']:
        return f"⚠️ ANOMALIA DETETADA: {anomalia['anomalias'][0]}. Verificar manualmente antes de pagar."
    
    if risco == 'critico':
        return f"🔴 RISCO CRÍTICO ({prob*100:.0f}% de atraso). Recomenda-se pagamento IMEDIATO ou contactar fornecedor."
    elif risco == 'alto':
        return f"🟠 Risco alto ({prob*100:.0f}% de atraso). Agendar pagamento nos próximos 3 dias."
    elif risco == 'medio':
        return f"🟡 Risco médio. Monitorizar e pagar até à data de vencimento."
    else:
        return f"🟢 Baixo risco. Pagar conforme planeamento normal."


def identificar_fatores_risco(fatura: Dict, historico: List[Dict], previsao: Dict) -> List[str]:
    """Identificar fatores de risco específicos"""
    fatores = []
    
    # Histórico de atrasos do fornecedor
    if historico:
        taxa_atraso = sum(1 for f in historico if f.get('dias_atraso', 0) > 0) / len(historico)
        if taxa_atraso > 0.5:
            fatores.append(f"Fornecedor com {taxa_atraso*100:.0f}% de atrasos históricos")
    
    # Valor elevado
    valor = float(fatura.get('valor', 0))
    if valor > 5000:
        fatores.append(f"Valor elevado ({valor:.2f}€)")
    
    # Prazo curto
    data_vencimento = fatura.get('data_vencimento')
    if data_vencimento:
        if isinstance(data_vencimento, str):
            data_vencimento = datetime.fromisoformat(data_vencimento.replace('Z', '+00:00'))
        dias_ate = (data_vencimento - datetime.now()).days
        if dias_ate < 3:
            fatores.append(f"Prazo curto ({dias_ate} dias)")
    
    return fatores


@app.route('/api/ia/detectar-anomalias', methods=['POST'])
def detectar_anomalias():
    """Detectar anomalias em todo o sistema"""
    data = request.json
    faturas = data.get('faturas', [])
    fornecedores = data.get('fornecedores', [])
    notas_credito = data.get('notas_credito', [])
    
    anomalias = []
    
    # Anomalias em faturas
    for fatura in faturas:
        resultado = modelo_anomalias.detectar(fatura)
        if resultado['is_anomalia']:
            for desc in resultado['anomalias']:
                anomalias.append(AnomaliaDetectada(
                    tipo='valor_atipico',
                    severidade=resultado['severidade'],
                    descricao=desc,
                    entidade_id=fatura.get('id'),
                    entidade_tipo='fatura',
                    valor_esperado=None,
                    valor_real=float(fatura.get('valor', 0)),
                    sugestao='Verificar fatura manualmente'
                ))
    
    # Verificar duplicatas
    duplicatas = encontrar_duplicatas(faturas)
    for dup in duplicatas:
        anomalias.append(AnomaliaDetectada(
            tipo='duplicata',
            severidade='alta',
            descricao=f"Possível duplicata: faturas {dup['numeros']}",
            entidade_id=dup['ids'][0],
            entidade_tipo='fatura',
            valor_esperado=None,
            valor_real=dup['valor'],
            sugestao='Verificar se são faturas distintas'
        ))
    
    # Verificar notas de crédito suspeitas
    anomalias_nc = verificar_notas_credito(notas_credito, faturas)
    anomalias.extend(anomalias_nc)
    
    return jsonify({
        'sucesso': True,
        'anomalias': [asdict(a) for a in anomalias],
        'total_detectadas': len(anomalias)
    })


def encontrar_duplicatas(faturas: List[Dict]) -> List[Dict]:
    """Encontrar possíveis faturas duplicadas"""
    duplicatas = []
    
    # Agrupar por fornecedor e valor
    grupos = {}
    for f in faturas:
        key = (f.get('fornecedor_id'), float(f.get('valor', 0)))
        if key not in grupos:
            grupos[key] = []
        grupos[key].append(f)
    
    # Verificar grupos com múltiplas faturas
    for key, group in grupos.items():
        if len(group) > 1:
            # Verificar se números são similares
            numeros = [f.get('numero_fatura', '') for f in group]
            ids = [f.get('id', '') for f in group]
            
            duplicatas.append({
                'numeros': numeros,
                'ids': ids,
                'valor': key[1]
            })
    
    return duplicatas


def verificar_notas_credito(notas_credito: List[Dict], faturas: List[Dict]) -> List[AnomaliaDetectada]:
    """Verificar notas de crédito suspeitas"""
    anomalias = []
    
    for nc in notas_credito:
        valor = float(nc.get('valor', 0))
        fornecedor_id = nc.get('fornecedor_id')
        
        # Nota de crédito com valor muito alto
        faturas_forn = [f for f in faturas if f.get('fornecedor_id') == fornecedor_id]
        if faturas_forn:
            valores_faturas = [float(f.get('valor', 0)) for f in faturas_forn]
            media = np.mean(valores_faturas)
            
            if valor > media * 2:
                anomalias.append(AnomaliaDetectada(
                    tipo='nota_credito_alta',
                    severidade='media',
                    descricao=f"Nota de crédito ({valor:.2f}€) é {valor/media:.1f}x acima da média das faturas",
                    entidade_id=nc.get('id'),
                    entidade_tipo='nota_credito',
                    valor_esperado=media,
                    valor_real=valor,
                    sugestao='Verificar se o valor está correto'
                ))
    
    return anomalias


@app.route('/api/ia/prever-fluxo-caixa', methods=['POST'])
def prever_fluxo_caixa():
    """Prever fluxo de caixa para os próximos meses"""
    data = request.json
    historico = data.get('historico', [])
    dados_atuais = data.get('dados_atuais', {})
    meses_prever = data.get('meses', 3)
    
    # Treinar modelo se houver dados suficientes
    if len(historico) >= 6:
        modelo_fluxo.treinar(historico)
    
    previsoes = []
    alertas = []
    
    hoje = datetime.now()
    
    for i in range(meses_prever):
        mes = ((hoje.month - 1 + i) % 12) + 1
        ano = hoje.year + ((hoje.month - 1 + i) // 12)
        
        previsao = modelo_fluxo.prever(mes, ano, dados_atuais)
        
        # Gerar alertas
        if previsao['saldo_previsto'] < 0:
            alertas.append(f"⚠️ Saldo negativo previsto para {mes}/{ano}: {previsao['saldo_previsto']:.2f}€")
        
        previsoes.append(PrevisaoFluxoCaixa(
            mes=mes,
            ano=ano,
            entrada_prevista=previsao['entrada_prevista'],
            saida_prevista=previsao['saida_prevista'],
            saldo_previsto=previsao['saldo_previsto'],
            confianca=previsao['confianca'],
            alertas=alertas if i == 0 else []
        ))
    
    return jsonify({
        'sucesso': True,
        'previsoes': [asdict(p) for p in previsoes],
        'alertas_gerais': alertas
    })


@app.route('/api/ia/classificar-fornecedores', methods=['POST'])
def classificar_fornecedores():
    """Classificar fornecedores automaticamente"""
    data = request.json
    fornecedores = data.get('fornecedores', [])
    faturas = data.get('faturas', [])
    
    classificacoes = []
    
    for fornecedor in fornecedores:
        fid = fornecedor.get('id')
        faturas_forn = [f for f in faturas if f.get('fornecedor_id') == fid]
        
        if not faturas_forn:
            # Fornecedor novo sem faturas
            classificacoes.append(ClassificacaoFornecedor(
                fornecedor_id=fid,
                categoria='novo',
                score=0.5,
                historico_pagamentos={'total': 0, 'atrasos': 0},
                tendencia='estavel',
                recomendacao='Monitorizar primeiras faturas'
            ))
            continue
        
        # Calcular métricas
        total_faturas = len(faturas_forn)
        valores = [float(f.get('valor', 0)) for f in faturas_forn]
        total_gasto = sum(valores)
        
        # Taxa de atraso
        atrasos = sum(1 for f in faturas_forn if f.get('dias_atraso', 0) > 0)
        taxa_atraso = atrasos / total_faturas if total_faturas > 0 else 0
        
        # Frequência (faturas por mês)
        datas = [f.get('data_emissao') for f in faturas_forn if f.get('data_emissao')]
        if len(datas) >= 2:
            datas.sort()
            primeira = datetime.fromisoformat(datas[0].replace('Z', '+00:00'))
            ultima = datetime.fromisoformat(datas[-1].replace('Z', '+00:00'))
            meses = max(1, (ultima - primeira).days / 30)
            frequencia = total_faturas / meses
        else:
            frequencia = 1
        
        # Classificar
        if total_gasto > 10000 and frequencia > 2:
            categoria = 'principal'
        elif taxa_atraso > 0.3:
            categoria = 'risco'
        elif frequencia < 0.5:
            categoria = 'ocasional'
        else:
            categoria = 'regular'
        
        # Score (0-1)
        score = 1.0 - taxa_atraso
        if frequencia > 2:
            score += 0.2
        
        # Tendência
        if len(valores) >= 3:
            media_recente = np.mean(valores[-3:])
            media_antiga = np.mean(valores[:-3]) if len(valores) > 3 else media_recente
            if media_recente > media_antiga * 1.2:
                tendencia = 'crescente'
            elif media_recente < media_antiga * 0.8:
                tendencia = 'decrescente'
            else:
                tendencia = 'estavel'
        else:
            tendencia = 'estavel'
        
        # Recomendação
        if categoria == 'risco':
            recomendacao = 'Negociar novos prazos ou considerar alternativas'
        elif categoria == 'principal':
            recomendacao = 'Manter boa relação e negociar descontos por volume'
        elif categoria == 'ocasional':
            recomendacao = 'Avaliar necessidade de consolidar fornecedores'
        else:
            recomendacao = 'Relação saudável, manter'
        
        classificacoes.append(ClassificacaoFornecedor(
            fornecedor_id=fid,
            categoria=categoria,
            score=min(1.0, score),
            historico_pagamentos={
                'total': total_faturas,
                'atrasos': atrasos,
                'taxa_atraso': taxa_atraso,
                'total_gasto': total_gasto
            },
            tendencia=tendencia,
            recomendacao=recomendacao
        ))
    
    return jsonify({
        'sucesso': True,
        'classificacoes': [asdict(c) for c in classificacoes]
    })


@app.route('/api/ia/sugerir-pagamentos', methods=['POST'])
def sugerir_pagamentos():
    """Sugerir ordem de pagamento prioritária"""
    data = request.json
    faturas = data.get('faturas', [])
    historico = data.get('historico', {})
    saldo_disponivel = data.get('saldo_disponivel', float('inf'))
    
    if not faturas:
        return jsonify({'erro': 'Nenhuma fatura fornecida'}), 400
    
    sugestoes = []
    
    for fatura in faturas:
        fid = fatura.get('fornecedor_id')
        hist = historico.get(fid, [])
        
        # Calcular score de prioridade
        score = 0
        motivos = []
        
        # Probabilidade de atraso
        previsao = modelo_atraso.prever(fatura, hist)
        score += previsao['probabilidade_atraso'] * 40  # Peso 40
        
        if previsao['probabilidade_atraso'] > 0.5:
            motivos.append(f"Alto risco de atraso ({previsao['probabilidade_atraso']*100:.0f}%)")
        
        # Dias até vencimento
        data_vencimento = fatura.get('data_vencimento')
        if data_vencimento:
            if isinstance(data_vencimento, str):
                data_vencimento = datetime.fromisoformat(data_vencimento.replace('Z', '+00:00'))
            dias_ate = (data_vencimento - datetime.now()).days
            
            if dias_ate < 0:
                score += 30  # Já vencida
                motivos.append(f"Fatura vencida há {abs(dias_ate)} dias")
            elif dias_ate <= 3:
                score += 20
                motivos.append(f"Vence em {dias_ate} dias")
            elif dias_ate <= 7:
                score += 10
        
        # Valor (faturas menores primeiro para maximizar número de pagamentos)
        valor = float(fatura.get('valor', 0))
        if valor < 1000:
            score += 5
        
        # Histórico de atrasos do fornecedor
        if hist:
            taxa_atraso = sum(1 for f in hist if f.get('dias_atraso', 0) > 0) / len(hist)
            if taxa_atraso > 0.5:
                score += 10
                motivos.append(f"Fornecedor com histórico de atrasos")
        
        # Economia potencial (evitar juros)
        economia = valor * 0.02 if previsao['probabilidade_atraso'] > 0.3 else 0
        
        sugestoes.append(SugestaoPagamento(
            fatura_id=fatura.get('id'),
            prioridade=0,  # Será atribuído após ordenação
            score=score,
            motivo='; '.join(motivos) if motivos else 'Pagamento normal',
            economia_potencial=economia,
            risco_atraso=previsao['probabilidade_atraso']
        ))
    
    # Ordenar por score (decrescente)
    sugestoes.sort(key=lambda x: x.score, reverse=True)
    
    # Atribuir prioridades
    for i, s in enumerate(sugestoes):
        s.prioridade = i + 1
    
    return jsonify({
        'sucesso': True,
        'sugestoes': [asdict(s) for s in sugestoes],
        'total_sugerido': len(sugestoes)
    })


@app.route('/api/ia/detectar-erros', methods=['POST'])
def detectar_erros():
    """Detectar erros contabilísticos no sistema"""
    data = request.json
    faturas = data.get('faturas', [])
    notas_credito = data.get('notas_credito', [])
    fornecedores = data.get('fornecedores', [])
    
    erros = []
    
    # 1. Faturas com valores negativos ou zero
    for f in faturas:
        valor = float(f.get('valor', 0))
        if valor <= 0:
            erros.append(ErroContabilistico(
                tipo='valor_invalido',
                descricao=f"Fatura com valor inválido: {valor:.2f}€",
                entidade_id=f.get('id'),
                entidade_tipo='fatura',
                valor_involvido=valor,
                sugestao_correcao='Verificar e corrigir o valor da fatura',
                severidade='alta'
            ))
    
    # 2. Notas de crédito maiores que faturas
    for nc in notas_credito:
        valor_nc = float(nc.get('valor', 0))
        fatura_id = nc.get('fatura_id')
        
        if fatura_id:
            fatura = next((f for f in faturas if f.get('id') == fatura_id), None)
            if fatura:
                valor_fatura = float(fatura.get('valor', 0))
                if valor_nc > valor_fatura:
                    erros.append(ErroContabilistico(
                        tipo='nota_credito_excessiva',
                        descricao=f"Nota de crédito ({valor_nc:.2f}€) maior que fatura ({valor_fatura:.2f}€)",
                        entidade_id=nc.get('id'),
                        entidade_tipo='nota_credito',
                        valor_involvido=valor_nc,
                        sugestao_correcao='Verificar valores ou dividir nota de crédito',
                        severidade='media'
                    ))
    
    # 3. Faturas pagas sem data de pagamento
    for f in faturas:
        if f.get('pago') and not f.get('data_pagamento'):
            erros.append(ErroContabilistico(
                tipo='data_pagamento_em_falta',
                descricao=f"Fatura marcada como paga sem data de pagamento",
                entidade_id=f.get('id'),
                entidade_tipo='fatura',
                valor_involvido=float(f.get('valor', 0)),
                sugestao_correcao='Adicionar data de pagamento',
                severidade='baixa'
            ))
    
    # 4. Faturas com data de emissão no futuro
    for f in faturas:
        data_emissao = f.get('data_emissao')
        if data_emissao:
            if isinstance(data_emissao, str):
                data_emissao = datetime.fromisoformat(data_emissao.replace('Z', '+00:00'))
            if data_emissao > datetime.now() + timedelta(days=1):
                erros.append(ErroContabilistico(
                    tipo='data_futura',
                    descricao=f"Fatura com data de emissão no futuro: {data_emissao.strftime('%d/%m/%Y')}",
                    entidade_id=f.get('id'),
                    entidade_tipo='fatura',
                    valor_involvido=float(f.get('valor', 0)),
                    sugestao_correcao='Corrigir data de emissão',
                    severidade='media'
                ))
    
    # 5. Fornecedores sem NIF
    for f in fornecedores:
        if not f.get('nif'):
            erros.append(ErroContabilistico(
                tipo='nif_em_falta',
                descricao=f"Fornecedor '{f.get('nome')}' sem NIF registado",
                entidade_id=f.get('id'),
                entidade_tipo='fornecedor',
                valor_involvido=None,
                sugestao_correcao='Solicitar NIF ao fornecedor',
                severidade='baixa'
            ))
    
    return jsonify({
        'sucesso': True,
        'erros': [asdict(e) for e in erros],
        'total_erros': len(erros),
        'por_severidade': {
            'critica': len([e for e in erros if e.severidade == 'critica']),
            'alta': len([e for e in erros if e.severidade == 'alta']),
            'media': len([e for e in erros if e.severidade == 'media']),
            'baixa': len([e for e in erros if e.severidade == 'baixa'])
        }
    })


@app.route('/api/ia/treinar', methods=['POST'])
def treinar_modelos():
    """Treinar modelos com dados históricos"""
    data = request.json
    faturas = data.get('faturas', [])
    historico = data.get('historico', {})
    fluxo_historico = data.get('fluxo_historico', [])
    
    resultados = {}
    
    # Treinar modelo de atraso
    if len(faturas) >= 10:
        sucesso = modelo_atraso.treinar(faturas, historico)
        resultados['atraso'] = sucesso
    else:
        resultados['atraso'] = False
        resultados['atraso_motivo'] = 'Dados insuficientes (mínimo 10 faturas)'
    
    # Treinar modelo de anomalias
    if len(faturas) >= 10:
        sucesso = modelo_anomalias.treinar(faturas)
        resultados['anomalias'] = sucesso
    else:
        resultados['anomalias'] = False
        resultados['anomalias_motivo'] = 'Dados insuficientes'
    
    # Treinar modelo de fluxo
    if len(fluxo_historico) >= 6:
        sucesso = modelo_fluxo.treinar(fluxo_historico)
        resultados['fluxo'] = sucesso
    else:
        resultados['fluxo'] = False
        resultados['fluxo_motivo'] = 'Dados insuficientes (mínimo 6 meses)'
    
    return jsonify({
        'sucesso': True,
        'resultados': resultados,
        'modelos_treinados': sum(1 for v in resultados.values() if v == True)
    })


@app.route('/api/ia/assistente/interpretar', methods=['POST'])
def assistente_interpretar():
    """Interpretar pergunta do utilizador e converter em query SQL"""
    data = request.json
    pergunta = data.get('pergunta', '').lower()
    
    # Mapeamento de padrões para queries SQL
    padroes = {
        r'faturas vencidas.*fornecedor (.+)': {
            'descricao': 'Faturas vencidas de um fornecedor específico',
            'sql': "SELECT f.*, fn.nome as fornecedor_nome FROM faturas f JOIN fornecedores fn ON f.fornecedor_id = fn.id WHERE f.pago = FALSE AND f.data_vencimento < CURRENT_DATE AND fn.nome ILIKE '%{param}%'",
            'endpoint': '/api/faturas?estado=pendentes'
        },
        r'quanto devo pagar este m[eê]s': {
            'descricao': 'Total de faturas pendentes do mês atual',
            'sql': "SELECT COALESCE(SUM(valor), 0) as total FROM faturas WHERE pago = FALSE AND EXTRACT(MONTH FROM data_vencimento) = EXTRACT(MONTH FROM CURRENT_DATE) AND EXTRACT(YEAR FROM data_vencimento) = EXTRACT(YEAR FROM CURRENT_DATE)",
            'endpoint': '/api/relatorios/resumo'
        },
        r'banco de horas.*funcion[aá]rio (.+)': {
            'descricao': 'Relatório de banco de horas de um funcionário',
            'sql': "SELECT * FROM banco_horas WHERE funcionario_nome ILIKE '%{param}%' ORDER BY data DESC",
            'endpoint': '/api/banco-horas'
        },
        r'quem tem mais horas acumuladas': {
            'descricao': 'Funcionários com mais horas acumuladas',
            'sql': "SELECT funcionario_nome, COALESCE(SUM(total_minutos * CASE WHEN tipo = 'entrada' THEN 1 ELSE -1 END), 0) as saldo FROM banco_horas GROUP BY funcionario_nome ORDER BY saldo DESC",
            'endpoint': '/api/banco-horas/relatorio/geral'
        },
        r'fornecedores com mais faturas': {
            'descricao': 'Fornecedores com maior número de faturas',
            'sql': "SELECT fn.nome, COUNT(*) as total_faturas, SUM(f.valor) as total_valor FROM faturas f JOIN fornecedores fn ON f.fornecedor_id = fn.id GROUP BY fn.nome ORDER BY total_faturas DESC LIMIT 10",
            'endpoint': '/api/relatorios/faturas-por-fornecedor'
        },
        r'total pago.*m[eê]s': {
            'descricao': 'Total pago em um mês específico',
            'sql': "SELECT COALESCE(SUM(valor), 0) as total FROM faturas WHERE pago = TRUE AND EXTRACT(MONTH FROM data_pagamento) = EXTRACT(MONTH FROM CURRENT_DATE)",
            'endpoint': '/api/relatorios/resumo'
        }
    }
    
    # Tentar encontrar padrão correspondente
    import re
    resultado = None
    
    for padrao, info in padroes.items():
        match = re.search(padrao, pergunta)
        if match:
            param = match.group(1) if match.groups() else ''
            sql = info['sql'].format(param=param)
            
            resultado = {
                'pergunta_original': pergunta,
                'intencao_detectada': info['descricao'],
                'sql_gerado': sql,
                'endpoint_sugerido': info['endpoint'],
                'parametros': {'fornecedor': param} if param else {}
            }
            break
    
    if not resultado:
        resultado = {
            'pergunta_original': pergunta,
            'intencao_detectada': 'Não reconhecida',
            'sql_gerado': None,
            'endpoint_sugerido': None,
            'sugestao': 'Tente perguntar sobre: faturas vencidas, total a pagar, banco de horas, fornecedores'
        }
    
    return jsonify({
        'sucesso': True,
        'interpretacao': resultado
    })


@app.route('/api/ia/relatorio-inteligente', methods=['POST'])
def gerar_relatorio_inteligente():
    """Gerar relatório escrito por IA"""
    data = request.json
    tipo = data.get('tipo', 'geral')
    mes = data.get('mes')
    ano = data.get('ano')
    dados = data.get('dados', {})
    
    relatorio = {
        'titulo': f'Relatório Inteligente - {tipo.title()}',
        'periodo': f'{mes}/{ano}' if mes and ano else 'Período atual',
        'resumo_executivo': '',
        'analises': [],
        'recomendacoes': [],
        'alertas': []
    }
    
    if tipo == 'fluxo_caixa':
        total_entradas = dados.get('total_entradas', 0)
        total_saidas = dados.get('total_saidas', 0)
        saldo = total_entradas - total_saidas
        
        relatorio['resumo_executivo'] = f"""
        No período analisado, o fluxo de caixa apresentou um saldo de {saldo:.2f}€.
        Entradas: {total_entradas:.2f}€ | Saídas: {total_saidas:.2f}€
        """
        
        if saldo < 0:
            relatorio['alertas'].append('⚠️ Saldo negativo detectado. Revisão urgente de despesas necessária.')
            relatorio['recomendacoes'].append('Negociar prazos de pagamento com fornecedores principais')
            relatorio['recomendacoes'].append('Acelerar cobranças pendentes')
        else:
            relatorio['recomendacoes'].append('Manter reserva de caixa para imprevistos (mínimo 3 meses de despesas)')
    
    elif tipo == 'fornecedores':
        fornecedores = dados.get('fornecedores', [])
        relatorio['resumo_executivo'] = f"""
        Análise de {len(fornecedores)} fornecedores ativos.
        """
        
        # Identificar fornecedores de risco
        fornecedores_risco = [f for f in fornecedores if f.get('categoria') == 'risco']
        if fornecedores_risco:
            relatorio['alertas'].append(f"⚠️ {len(fornecedores_risco)} fornecedores classificados como risco")
    
    return jsonify({
        'sucesso': True,
        'relatorio': relatorio
    })


# ==================== INICIAR SERVIDOR ====================

if __name__ == '__main__':
    print(f"🤖 Meu Super Pro - AI Service")
    print(f"📡 Porta: {PORT}")
    print(f"🧪 Debug: {DEBUG}")
    print(f"📁 Models dir: {MODELS_DIR}")
    print("-" * 50)
    
    app.run(host='0.0.0.0', port=PORT, debug=DEBUG)
