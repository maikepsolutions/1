import React, { useState, useRef, useEffect } from 'react';

const API_BASE = 'http://localhost:3001/api';

interface Mensagem {
  id: string;
  tipo: 'usuario' | 'assistente';
  texto: string;
  acao?: string;
  dados?: any;
  timestamp: Date;
}

interface AssistenteIAProps {
  utilizador: any;
  onNavegar?: (destino: string) => void;
}

export default function AssistenteIA({ utilizador, onNavegar }: AssistenteIAProps) {
  const [aberto, setAberto] = useState(false);
  const [mensagens, setMensagens] = useState<Mensagem[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [iaDisponivel, setIaDisponivel] = useState(false);
  const mensagensEndRef = useRef<HTMLDivElement>(null);
  
  // Sugestões rápidas
  const sugestoes = [
    'Mostra faturas vencidas',
    'Quanto devo pagar este mês?',
    'Quem tem mais horas acumuladas?',
    'Previsão de fluxo de caixa',
    'Fornecedores de risco',
    'Ajuda'
  ];
  
  useEffect(() => {
    checkIAStatus();
  }, []);
  
  useEffect(() => {
    scrollToBottom();
  }, [mensagens]);
  
  const scrollToBottom = () => {
    mensagensEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };
  
  const checkIAStatus = async () => {
    try {
      const response = await fetch(`${API_BASE}/ia/status`);
      const data = await response.json();
      setIaDisponivel(data.disponivel);
    } catch {
      setIaDisponivel(false);
    }
  };
  
  const adicionarMensagem = (tipo: 'usuario' | 'assistente', texto: string, acao?: string, dados?: any) => {
    const novaMensagem: Mensagem = {
      id: Date.now().toString(),
      tipo,
      texto,
      acao,
      dados,
      timestamp: new Date()
    };
    setMensagens(prev => [...prev, novaMensagem]);
  };
  
  const processarPergunta = async (pergunta: string) => {
    if (!pergunta.trim()) return;
    
    // Adicionar mensagem do usuário
    adicionarMensagem('usuario', pergunta);
    setInput('');
    setLoading(true);
    
    try {
      // Verificar comandos locais primeiro
      const respostaLocal = processarComandoLocal(pergunta);
      if (respostaLocal) {
        adicionarMensagem('assistente', respostaLocal.texto, respostaLocal.acao, respostaLocal.dados);
        setLoading(false);
        return;
      }
      
      // Chamar API de IA
      const response = await fetch(`${API_BASE}/ia/assistente/perguntar`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'X-Licenca-Tipo': 'pro-ia'
        },
        body: JSON.stringify({
          pergunta,
          contexto: {
            utilizador: utilizador?.nome,
            isAdmin: utilizador?.isAdmin
          }
        })
      });
      
      const data = await response.json();
      
      if (data.sucesso) {
        adicionarMensagem('assistente', data.resposta, data.acao);
        
        // Executar ação se necessário
        if (data.acao && onNavegar) {
          setTimeout(() => {
            onNavegar(data.acao);
          }, 1000);
        }
      } else {
        adicionarMensagem('assistente', 'Desculpe, não consegui processar a tua pergunta. Tenta reformular.');
      }
    } catch (err) {
      adicionarMensagem('assistente', 'Ocorreu um erro ao comunicar com o serviço de IA. Verifica se o serviço está em execução.');
    } finally {
      setLoading(false);
    }
  };
  
  const processarComandoLocal = (pergunta: string): { texto: string; acao?: string; dados?: any } | null => {
    const p = pergunta.toLowerCase();
    
    // Saudações
    if (p.match(/^(olá|ola|oi|hey|hi|bom dia|boa tarde|boa noite)/)) {
      return {
        texto: `Olá ${utilizador?.nome || ''}! 👋 Sou o assistente inteligente do Meu Super Pro. Em que posso ajudar?`,
      };
    }
    
    // Ajuda
    if (p.includes('ajuda') || p.includes('help') || p.includes('o que podes fazer')) {
      return {
        texto: `Posso ajudar-te com:

📊 **Análise de Dados**
• "Mostra faturas vencidas"
• "Quanto devo pagar este mês?"
• "Análise de fornecedores"

💰 **Fluxo de Caixa**
• "Previsão de fluxo de caixa"
• "Alertas financeiros"

⏱️ **Banco de Horas**
• "Quem tem mais horas acumuladas?"
• "Relatório de banco de horas"

🔍 **Deteções**
• "Detetar erros"
• "Fornecedores de risco"

Escreve uma pergunta ou clica numa sugestão rápida!`,
      };
    }
    
    // Faturas vencidas
    if (p.includes('faturas vencidas') || p.includes('faturas em atraso')) {
      return {
        texto: 'Vou mostrar-te as faturas vencidas. A navegar...',
        acao: 'faturas-vencidas'
      };
    }
    
    // Total a pagar
    if (p.includes('quanto devo pagar') || p.includes('total a pagar')) {
      return {
        texto: 'Vou calcular o total em falta. Um momento...',
        acao: 'calcular-total'
      };
    }
    
    // Banco de horas
    if (p.includes('horas acumuladas') || p.includes('banco de horas')) {
      return {
        texto: 'Vou analisar o banco de horas para ti. A navegar...',
        acao: 'banco-horas'
      };
    }
    
    // Fluxo de caixa
    if (p.includes('fluxo de caixa') || p.includes('previsão financeira')) {
      return {
        texto: 'Vou gerar a previsão de fluxo de caixa. A navegar...',
        acao: 'fluxo-caixa'
      };
    }
    
    // Relatórios IA
    if (p.includes('relatório ia') || p.includes('relatorios ia')) {
      return {
        texto: 'Vou abrir os relatórios inteligentes. A navegar...',
        acao: 'relatorios-ia'
      };
    }
    
    return null;
  };
  
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    processarPergunta(input);
  };
  
  const handleSugestaoClick = (sugestao: string) => {
    processarPergunta(sugestao);
  };
  
  const limparConversa = () => {
    setMensagens([]);
  };
  
  if (!aberto) {
    return (
      <button 
        onClick={() => setAberto(true)}
        style={styles.floatingButton}
        title="Assistente IA"
      >
        🤖
      </button>
    );
  }
  
  return (
    <div style={styles.container}>
      {/* Header */}
      <div style={styles.header}>
        <div style={styles.headerInfo}>
          <span style={styles.robotIcon}>🤖</span>
          <div>
            <h4 style={styles.headerTitle}>Assistente IA</h4>
            <span style={styles.headerStatus}>
              {iaDisponivel ? '🟢 Online' : '🔴 Offline'}
            </span>
          </div>
        </div>
        <div style={styles.headerActions}>
          <button onClick={limparConversa} style={styles.headerButton} title="Limpar conversa">
            🗑️
          </button>
          <button onClick={() => setAberto(false)} style={styles.headerButton} title="Fechar">
            ✕
          </button>
        </div>
      </div>
      
      {/* Mensagens */}
      <div style={styles.mensagens}>
        {mensagens.length === 0 && (
          <div style={styles.welcome}>
            <p>👋 Olá! Sou o assistente inteligente do Meu Super Pro.</p>
            <p style={styles.welcomeSub}>Pergunta-me qualquer coisa sobre faturas, fornecedores, banco de horas...</p>
            
            <div style={styles.sugestoes}>
              <p style={styles.sugestoesTitle}>Sugestões rápidas:</p>
              <div style={styles.sugestoesList}>
                {sugestoes.map((s, i) => (
                  <button
                    key={i}
                    onClick={() => handleSugestaoClick(s)}
                    style={styles.sugestaoButton}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
        
        {mensagens.map((msg) => (
          <div
            key={msg.id}
            style={{
              ...styles.mensagem,
              ...(msg.tipo === 'usuario' ? styles.mensagemUsuario : styles.mensagemAssistente)
            }}
          >
            <div style={styles.mensagemIcon}>
              {msg.tipo === 'usuario' ? '👤' : '🤖'}
            </div>
            <div style={styles.mensagemContent}>
              <div style={styles.mensagemTexto}>{msg.texto}</div>
              <div style={styles.mensagemHora}>
                {msg.timestamp.toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' })}
              </div>
            </div>
          </div>
        ))}
        
        {loading && (
          <div style={styles.loading}>
            <div style={styles.loadingDots}>
              <span></span>
              <span></span>
              <span></span>
            </div>
          </div>
        )}
        
        <div ref={mensagensEndRef} />
      </div>
      
      {/* Input */}
      <form onSubmit={handleSubmit} style={styles.inputArea}>
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Escreve a tua pergunta..."
          style={styles.input}
          disabled={loading || !iaDisponivel}
        />
        <button
          type="submit"
          style={styles.sendButton}
          disabled={loading || !input.trim() || !iaDisponivel}
        >
          ➤
        </button>
      </form>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  floatingButton: {
    position: 'fixed',
    bottom: '20px',
    right: '20px',
    width: '60px',
    height: '60px',
    borderRadius: '50%',
    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    border: 'none',
    color: '#fff',
    fontSize: '28px',
    cursor: 'pointer',
    boxShadow: '0 4px 15px rgba(0,0,0,0.3)',
    zIndex: 1000,
    transition: 'transform 0.2s',
  },
  container: {
    position: 'fixed',
    bottom: '20px',
    right: '20px',
    width: '380px',
    height: '500px',
    background: '#1f2937',
    borderRadius: '12px',
    boxShadow: '0 10px 40px rgba(0,0,0,0.4)',
    display: 'flex',
    flexDirection: 'column',
    zIndex: 1000,
    overflow: 'hidden',
  },
  header: {
    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    padding: '12px 15px',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerInfo: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
  },
  robotIcon: {
    fontSize: '24px',
  },
  headerTitle: {
    margin: 0,
    color: '#fff',
    fontSize: '16px',
  },
  headerStatus: {
    fontSize: '12px',
    color: 'rgba(255,255,255,0.8)',
  },
  headerActions: {
    display: 'flex',
    gap: '5px',
  },
  headerButton: {
    background: 'rgba(255,255,255,0.2)',
    border: 'none',
    color: '#fff',
    padding: '5px 8px',
    borderRadius: '4px',
    cursor: 'pointer',
    fontSize: '14px',
  },
  mensagens: {
    flex: 1,
    overflowY: 'auto',
    padding: '15px',
    display: 'flex',
    flexDirection: 'column',
    gap: '10px',
  },
  welcome: {
    textAlign: 'center',
    color: '#fff',
    padding: '20px',
  },
  welcomeSub: {
    color: '#aaa',
    fontSize: '14px',
    marginTop: '10px',
  },
  sugestoes: {
    marginTop: '20px',
  },
  sugestoesTitle: {
    color: '#aaa',
    fontSize: '12px',
    marginBottom: '10px',
  },
  sugestoesList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '5px',
  },
  sugestaoButton: {
    background: 'rgba(102, 126, 234, 0.2)',
    border: '1px solid rgba(102, 126, 234, 0.4)',
    color: '#fff',
    padding: '8px 12px',
    borderRadius: '6px',
    cursor: 'pointer',
    fontSize: '13px',
    textAlign: 'left',
    transition: 'all 0.2s',
  },
  mensagem: {
    display: 'flex',
    gap: '10px',
    maxWidth: '85%',
  },
  mensagemUsuario: {
    alignSelf: 'flex-end',
    flexDirection: 'row-reverse',
  },
  mensagemAssistente: {
    alignSelf: 'flex-start',
  },
  mensagemIcon: {
    fontSize: '18px',
    flexShrink: 0,
  },
  mensagemContent: {
    background: 'rgba(255,255,255,0.1)',
    padding: '10px 12px',
    borderRadius: '12px',
    maxWidth: 'calc(100% - 40px)',
  },
  mensagemTexto: {
    color: '#fff',
    fontSize: '14px',
    lineHeight: 1.4,
    whiteSpace: 'pre-wrap',
  },
  mensagemHora: {
    fontSize: '11px',
    color: '#888',
    marginTop: '5px',
  },
  loading: {
    display: 'flex',
    justifyContent: 'center',
    padding: '10px',
  },
  loadingDots: {
    display: 'flex',
    gap: '5px',
  },
  inputArea: {
    display: 'flex',
    padding: '10px',
    background: 'rgba(0,0,0,0.2)',
    gap: '10px',
  },
  input: {
    flex: 1,
    background: 'rgba(255,255,255,0.1)',
    border: 'none',
    borderRadius: '20px',
    padding: '10px 15px',
    color: '#fff',
    fontSize: '14px',
    outline: 'none',
  },
  sendButton: {
    width: '40px',
    height: '40px',
    borderRadius: '50%',
    background: '#667eea',
    border: 'none',
    color: '#fff',
    fontSize: '18px',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
};

// Animação CSS para os pontos de loading
const styleSheet = document.createElement('style');
styleSheet.textContent = `
  @keyframes spin {
    0% { transform: rotate(0deg); }
    100% { transform: rotate(360deg); }
  }
  
  @keyframes bounce {
    0%, 80%, 100% { transform: scale(0); }
    40% { transform: scale(1); }
  }
  
  .loading-dots span {
    width: 8px;
    height: 8px;
    background: #667eea;
    border-radius: 50%;
    display: inline-block;
    animation: bounce 1.4s infinite ease-in-out both;
  }
  
  .loading-dots span:nth-child(1) { animation-delay: -0.32s; }
  .loading-dots span:nth-child(2) { animation-delay: -0.16s; }
`;
document.head.appendChild(styleSheet);
