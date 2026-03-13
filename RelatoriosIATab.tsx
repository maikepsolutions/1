import React, { useState, useEffect } from 'react';
import { Fatura, Fornecedor, NotaCredito, Funcionario } from '../../types';

const API_BASE = 'http://localhost:3001/api';
const AI_API_BASE = 'http://localhost:5001/api/ia';

interface AnaliseFatura {
  fatura_id: string;
  probabilidade_atraso: number;
  risco: string;
  dias_estimados_atraso: number;
  fatores_risco: string[];
  recomendacao: string;
}

interface AlertaIA {
  tipo: string;
  severidade: string;
  titulo: string;
  mensagem: string;
  acao_sugerida?: string;
}

interface PrevisaoFluxo {
  mes: number;
  ano: number;
  entrada_prevista: number;
  saida_prevista: number;
  saldo_previsto: number;
  confianca: number;
  alertas: string[];
}

export default function RelatoriosIATab() {
  const [activeSection, setActiveSection] = useState<'analise' | 'fluxo' | 'fornecedores' | 'alertas' | 'erros'>('analise');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  // Dados
  const [faturas, setFaturas] = useState<Fatura[]>([]);
  const [fornecedores, setFornecedores] = useState<Fornecedor[]>([]);
  const [notasCredito, setNotasCredito] = useState<NotaCredito[]>([]);
  
  // Resultados IA
  const [analisesFaturas, setAnalisesFaturas] = useState<AnaliseFatura[]>([]);
  const [previsoesFluxo, setPrevisoesFluxo] = useState<PrevisaoFluxo[]>([]);
  const [alertasIA, setAlertasIA] = useState<AlertaIA[]>([]);
  const [errosDetectados, setErrosDetectados] = useState<any[]>([]);
  const [classificacoesFornecedores, setClassificacoesFornecedores] = useState<any[]>([]);
  
  // Filtros
  const [mesSelecionado, setMesSelecionado] = useState(new Date().getMonth());
  const [anoSelecionado, setAnoSelecionado] = useState(new Date().getFullYear());
  
  // Verificar status do serviço IA
  const [iaDisponivel, setIaDisponivel] = useState(false);
  
  useEffect(() => {
    checkIAStatus();
    carregarDados();
  }, []);
  
  const checkIAStatus = async () => {
    try {
      const response = await fetch(`${API_BASE}/ia/status`);
      const data = await response.json();
      setIaDisponivel(data.disponivel);
    } catch {
      setIaDisponivel(false);
    }
  };
  
  const carregarDados = async () => {
    try {
      const [faturasRes, fornecedoresRes, notasRes] = await Promise.all([
        fetch(`${API_BASE}/faturas`),
        fetch(`${API_BASE}/fornecedores`),
        fetch(`${API_BASE}/notas-credito`)
      ]);
      
      setFaturas(await faturasRes.json());
      setFornecedores(await fornecedoresRes.json());
      setNotasCredito(await notasRes.json());
    } catch (err) {
      console.error('Erro ao carregar dados:', err);
    }
  };
  
  const analisarFaturas = async () => {
    if (!iaDisponivel) {
      setError('Serviço de IA não disponível');
      return;
    }
    
    setLoading(true);
    setError(null);
    
    try {
      // Buscar histórico
      const histResponse = await fetch(`${API_BASE}/ia/dados/faturas-historico`);
      const histData = await histResponse.json();
      
      // Filtrar faturas pendentes do mês
      const faturasAnalisar = faturas.filter(f => {
        if (f.pago) return false;
        const data = new Date(f.data_emissao);
        return data.getMonth() === mesSelecionado && data.getFullYear() === anoSelecionado;
      });
      
      const response = await fetch(`${API_BASE}/ia/analisar-faturas`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          faturas: faturasAnalisar,
          historico: histData.historico
        })
      });
      
      const data = await response.json();
      setAnalisesFaturas(data.analises || []);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };
  
  const preverFluxoCaixa = async () => {
    setLoading(true);
    setError(null);
    
    try {
      // Calcular dados atuais
      const totalPago = faturas.filter(f => f.pago).reduce((acc, f) => acc + parseFloat(f.valor), 0);
      const totalPendente = faturas.filter(f => !f.pago).reduce((acc, f) => acc + parseFloat(f.valor), 0);
      
      const response = await fetch(`${API_BASE}/ia/prever-fluxo-caixa`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          historico: [],
          dados_atuais: {
            total_pago: totalPago,
            total_pendente: totalPendente,
            faturas_pagas: faturas.filter(f => f.pago).length,
            faturas_pendentes: faturas.filter(f => !f.pago).length
          },
          meses: 3
        })
      });
      
      const data = await response.json();
      setPrevisoesFluxo(data.previsoes || []);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };
  
  const gerarAlertas = async () => {
    setLoading(true);
    setError(null);
    
    try {
      const histResponse = await fetch(`${API_BASE}/ia/dados/faturas-historico`);
      const histData = await histResponse.json();
      
      const response = await fetch(`${API_BASE}/ia/alertas/gerar`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          faturas,
          fornecedores,
          historico: histData.historico
        })
      });
      
      const data = await response.json();
      setAlertasIA(data.alertas || []);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };
  
  const detectarErros = async () => {
    setLoading(true);
    setError(null);
    
    try {
      const response = await fetch(`${API_BASE}/ia/detectar-erros`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          faturas,
          notas_credito: notasCredito,
          fornecedores
        })
      });
      
      const data = await response.json();
      setErrosDetectados(data.erros || []);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };
  
  const classificarFornecedores = async () => {
    setLoading(true);
    setError(null);
    
    try {
      const response = await fetch(`${API_BASE}/ia/classificar-fornecedores`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fornecedores,
          faturas
        })
      });
      
      const data = await response.json();
      setClassificacoesFornecedores(data.classificacoes || []);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };
  
  const getRiscoColor = (risco: string) => {
    switch (risco) {
      case 'baixo': return '#27ae60';
      case 'medio': return '#f39c12';
      case 'alto': return '#e67e22';
      case 'critico': return '#e74c3c';
      default: return '#95a5a6';
    }
  };
  
  const getSeveridadeColor = (severidade: string) => {
    switch (severidade) {
      case 'baixa': return '#27ae60';
      case 'media': return '#f39c12';
      case 'alta': return '#e67e22';
      case 'critica': return '#e74c3c';
      default: return '#95a5a6';
    }
  };
  
  if (!iaDisponivel) {
    return (
      <div style={styles.container}>
        <div style={styles.warningBox}>
          <h3>⚠️ Serviço de IA Não Disponível</h3>
          <p>O serviço de Inteligência Artificial não está em execução.</p>
          <p>Para usar as funcionalidades de IA:</p>
          <ol style={styles.list}>
            <li>Instale Python 3.8+</li>
            <li>Instale Tesseract OCR</li>
            <li>Execute: <code>cd ai-service && python app.py</code></li>
          </ol>
          <button onClick={checkIAStatus} style={styles.button}>
            🔄 Verificar Novamente
          </button>
        </div>
      </div>
    );
  }
  
  return (
    <div style={styles.container}>
      <h2 style={styles.title}>🤖 Relatórios Inteligentes (IA)</h2>
      
      {error && (
        <div style={styles.errorBox}>
          ❌ {error}
        </div>
      )}
      
      {/* Navegação */}
      <div style={styles.nav}>
        <button
          onClick={() => setActiveSection('analise')}
          style={activeSection === 'analise' ? styles.navButtonActive : styles.navButton}
        >
          📊 Análise de Faturas
        </button>
        <button
          onClick={() => setActiveSection('fluxo')}
          style={activeSection === 'fluxo' ? styles.navButtonActive : styles.navButton}
        >
          💰 Fluxo de Caixa
        </button>
        <button
          onClick={() => setActiveSection('fornecedores')}
          style={activeSection === 'fornecedores' ? styles.navButtonActive : styles.navButton}
        >
          🏢 Fornecedores
        </button>
        <button
          onClick={() => setActiveSection('alertas')}
          style={activeSection === 'alertas' ? styles.navButtonActive : styles.navButton}
        >
          🔔 Alertas
        </button>
        <button
          onClick={() => setActiveSection('erros')}
          style={activeSection === 'erros' ? styles.navButtonActive : styles.navButton}
        >
          🔍 Erros
        </button>
      </div>
      
      {/* Filtros */}
      <div style={styles.filters}>
        <select
          value={mesSelecionado}
          onChange={(e) => setMesSelecionado(parseInt(e.target.value))}
          style={styles.select}
        >
          {Array.from({ length: 12 }, (_, i) => (
            <option key={i} value={i}>
              {new Date(2024, i).toLocaleString('pt-PT', { month: 'long' })}
            </option>
          ))}
        </select>
        <select
          value={anoSelecionado}
          onChange={(e) => setAnoSelecionado(parseInt(e.target.value))}
          style={styles.select}
        >
          {[2023, 2024, 2025, 2026].map(ano => (
            <option key={ano} value={ano}>{ano}</option>
          ))}
        </select>
      </div>
      
      {/* Conteúdo */}
      <div style={styles.content}>
        {loading && (
          <div style={styles.loading}>
            <div style={styles.spinner}></div>
            <p>A processar com IA...</p>
          </div>
        )}
        
        {/* Análise de Faturas */}
        {activeSection === 'analise' && (
          <div>
            <button onClick={analisarFaturas} style={styles.actionButton} disabled={loading}>
              🔍 Analisar Faturas do Período
            </button>
            
            {analisesFaturas.length > 0 && (
              <div style={styles.results}>
                <h3>Resultados da Análise</h3>
                <div style={styles.grid}>
                  {analisesFaturas.map((analise, idx) => (
                    <div key={idx} style={styles.card}>
                      <div style={styles.cardHeader}>
                        <span style={{ ...styles.riscoBadge, backgroundColor: getRiscoColor(analise.risco) }}>
                          {analise.risco.toUpperCase()}
                        </span>
                        <span style={styles.probabilidade}>
                          {(analise.probabilidade_atraso * 100).toFixed(0)}% risco
                        </span>
                      </div>
                      <p style={styles.recomendacao}>{analise.recomendacao}</p>
                      {analise.fatores_risco.length > 0 && (
                        <div style={styles.fatores}>
                          <strong>Fatores de risco:</strong>
                          <ul>
                            {analise.fatores_risco.map((f, i) => (
                              <li key={i}>{f}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
        
        {/* Fluxo de Caixa */}
        {activeSection === 'fluxo' && (
          <div>
            <button onClick={preverFluxoCaixa} style={styles.actionButton} disabled={loading}>
              📈 Prever Fluxo de Caixa
            </button>
            
            {previsoesFluxo.length > 0 && (
              <div style={styles.results}>
                <h3>Previsão para Próximos Meses</h3>
                <div style={styles.tableContainer}>
                  <table style={styles.table}>
                    <thead>
                      <tr>
                        <th>Mês</th>
                        <th>Entrada Prevista</th>
                        <th>Saída Prevista</th>
                        <th>Saldo</th>
                        <th>Confiança</th>
                      </tr>
                    </thead>
                    <tbody>
                      {previsoesFluxo.map((prev, idx) => (
                        <tr key={idx} style={prev.saldo_previsto < 0 ? styles.rowAlert : {}}>
                          <td>{prev.mes}/{prev.ano}</td>
                          <td>{prev.entrada_prevista.toFixed(2)}€</td>
                          <td>{prev.saida_prevista.toFixed(2)}€</td>
                          <td style={{ color: prev.saldo_previsto < 0 ? '#e74c3c' : '#27ae60' }}>
                            {prev.saldo_previsto.toFixed(2)}€
                          </td>
                          <td>{(prev.confianca * 100).toFixed(0)}%</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                
                {previsoesFluxo.some(p => p.saldo_previsto < 0) && (
                  <div style={styles.alertBox}>
                    <strong>⚠️ Atenção:</strong> Saldo negativo previsto em alguns meses!
                  </div>
                )}
              </div>
            )}
          </div>
        )}
        
        {/* Fornecedores */}
        {activeSection === 'fornecedores' && (
          <div>
            <button onClick={classificarFornecedores} style={styles.actionButton} disabled={loading}>
              🏢 Classificar Fornecedores
            </button>
            
            {classificacoesFornecedores.length > 0 && (
              <div style={styles.results}>
                <h3>Classificação de Fornecedores</h3>
                <div style={styles.grid}>
                  {classificacoesFornecedores.map((cf, idx) => (
                    <div key={idx} style={styles.card}>
                      <div style={styles.cardHeader}>
                        <span style={{ ...styles.categoriaBadge, 
                          backgroundColor: cf.categoria === 'principal' ? '#9b59b6' : 
                                          cf.categoria === 'risco' ? '#e74c3c' : 
                                          cf.categoria === 'ocasional' ? '#f39c12' : '#3498db'
                        }}>
                          {cf.categoria.toUpperCase()}
                        </span>
                        <span style={styles.score}>Score: {(cf.score * 100).toFixed(0)}%</span>
                      </div>
                      <p><strong>Fornecedor:</strong> {fornecedores.find(f => f.id === cf.fornecedor_id)?.nome}</p>
                      <p><strong>Tendência:</strong> {cf.tendencia}</p>
                      <p style={styles.recomendacao}>{cf.recomendacao}</p>
                      <div style={styles.historico}>
                        <small>
                          Total faturas: {cf.historico_pagamentos.total} | 
                          Atrasos: {cf.historico_pagamentos.atrasos} |
                          Total gasto: {cf.historico_pagamentos.total_gasto?.toFixed(2)}€
                        </small>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
        
        {/* Alertas */}
        {activeSection === 'alertas' && (
          <div>
            <button onClick={gerarAlertas} style={styles.actionButton} disabled={loading}>
              🔔 Gerar Alertas Inteligentes
            </button>
            
            {alertasIA.length > 0 && (
              <div style={styles.results}>
                <h3>Alertas Gerados pela IA</h3>
                <div style={styles.alertsList}>
                  {alertasIA.map((alerta, idx) => (
                    <div key={idx} style={{ ...styles.alertCard, 
                      borderLeftColor: getSeveridadeColor(alerta.severidade)
                    }}>
                      <h4>{alerta.titulo}</h4>
                      <p>{alerta.mensagem}</p>
                      {alerta.acao_sugerida && (
                        <p style={styles.acaoSugerida}>
                          <strong>Ação sugerida:</strong> {alerta.acao_sugerida}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
            
            {alertasIA.length === 0 && !loading && (
              <div style={styles.emptyState}>
                <p>✅ Nenhum alerta gerado. O sistema está saudável!</p>
              </div>
            )}
          </div>
        )}
        
        {/* Erros */}
        {activeSection === 'erros' && (
          <div>
            <button onClick={detectarErros} style={styles.actionButton} disabled={loading}>
              🔍 Detetar Erros Contabilísticos
            </button>
            
            {errosDetectados.length > 0 && (
              <div style={styles.results}>
                <h3>Erros Detetados</h3>
                <div style={styles.errorsList}>
                  {errosDetectados.map((erro, idx) => (
                    <div key={idx} style={{ ...styles.errorCard, 
                      borderLeftColor: getSeveridadeColor(erro.severidade)
                    }}>
                      <h4>{erro.tipo.replace(/_/g, ' ').toUpperCase()}</h4>
                      <p>{erro.descricao}</p>
                      <p style={styles.sugestao}>
                        <strong>Sugestão:</strong> {erro.sugestao_correcao}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
            
            {errosDetectados.length === 0 && !loading && (
              <div style={styles.emptyState}>
                <p>✅ Nenhum erro detetado. Os dados estão consistentes!</p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  container: {
    padding: '20px',
    color: '#fff',
  },
  title: {
    marginBottom: '20px',
    color: '#fff',
  },
  warningBox: {
    background: '#fff3cd',
    color: '#856404',
    padding: '20px',
    borderRadius: '8px',
    marginBottom: '20px',
  },
  errorBox: {
    background: '#f8d7da',
    color: '#721c24',
    padding: '15px',
    borderRadius: '8px',
    marginBottom: '20px',
  },
  list: {
    marginTop: '10px',
    paddingLeft: '20px',
  },
  nav: {
    display: 'flex',
    gap: '10px',
    marginBottom: '20px',
    flexWrap: 'wrap',
  },
  navButton: {
    background: 'rgba(255,255,255,0.1)',
    color: '#fff',
    border: 'none',
    padding: '10px 20px',
    borderRadius: '6px',
    cursor: 'pointer',
  },
  navButtonActive: {
    background: '#667eea',
    color: '#fff',
    border: 'none',
    padding: '10px 20px',
    borderRadius: '6px',
    cursor: 'pointer',
  },
  filters: {
    display: 'flex',
    gap: '10px',
    marginBottom: '20px',
  },
  select: {
    padding: '8px',
    borderRadius: '4px',
    border: '1px solid #ddd',
    background: '#fff',
  },
  content: {
    minHeight: '400px',
  },
  loading: {
    textAlign: 'center',
    padding: '40px',
  },
  spinner: {
    width: '40px',
    height: '40px',
    border: '4px solid rgba(255,255,255,0.3)',
    borderTop: '4px solid #667eea',
    borderRadius: '50%',
    animation: 'spin 1s linear infinite',
    margin: '0 auto 20px',
  },
  button: {
    background: '#667eea',
    color: '#fff',
    border: 'none',
    padding: '10px 20px',
    borderRadius: '6px',
    cursor: 'pointer',
    marginTop: '10px',
  },
  actionButton: {
    background: '#27ae60',
    color: '#fff',
    border: 'none',
    padding: '12px 24px',
    borderRadius: '6px',
    cursor: 'pointer',
    fontSize: '16px',
    marginBottom: '20px',
  },
  results: {
    marginTop: '20px',
  },
  grid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
    gap: '15px',
  },
  card: {
    background: 'rgba(255,255,255,0.1)',
    padding: '15px',
    borderRadius: '8px',
  },
  cardHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '10px',
  },
  riscoBadge: {
    padding: '4px 8px',
    borderRadius: '4px',
    color: '#fff',
    fontSize: '12px',
    fontWeight: 'bold',
  },
  categoriaBadge: {
    padding: '4px 8px',
    borderRadius: '4px',
    color: '#fff',
    fontSize: '12px',
    fontWeight: 'bold',
  },
  probabilidade: {
    fontSize: '14px',
    color: '#ddd',
  },
  score: {
    fontSize: '14px',
    color: '#ddd',
  },
  recomendacao: {
    fontSize: '14px',
    color: '#ccc',
    marginTop: '10px',
  },
  fatores: {
    marginTop: '10px',
    fontSize: '13px',
    color: '#aaa',
  },
  historico: {
    marginTop: '10px',
    color: '#888',
  },
  tableContainer: {
    overflowX: 'auto',
  },
  table: {
    width: '100%',
    borderCollapse: 'collapse',
    background: 'rgba(255,255,255,0.05)',
  },
  rowAlert: {
    background: 'rgba(231, 76, 60, 0.2)',
  },
  alertBox: {
    background: '#fff3cd',
    color: '#856404',
    padding: '15px',
    borderRadius: '8px',
    marginTop: '20px',
  },
  alertsList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '10px',
  },
  alertCard: {
    background: 'rgba(255,255,255,0.1)',
    padding: '15px',
    borderRadius: '8px',
    borderLeft: '4px solid',
  },
  acaoSugerida: {
    marginTop: '10px',
    fontSize: '14px',
    color: '#aaa',
  },
  errorsList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '10px',
  },
  errorCard: {
    background: 'rgba(255,255,255,0.1)',
    padding: '15px',
    borderRadius: '8px',
    borderLeft: '4px solid',
  },
  sugestao: {
    marginTop: '10px',
    fontSize: '14px',
    color: '#aaa',
  },
  emptyState: {
    textAlign: 'center',
    padding: '40px',
    color: '#27ae60',
  },
};
