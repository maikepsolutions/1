import React, { useState, useRef, useCallback } from 'react';

const API_BASE = 'http://localhost:3001/api';

interface DadosExtraidos {
  fornecedor: string | null;
  nif: string | null;
  numero_fatura: string | null;
  data: string | null;
  valor_total: number | null;
  valor_sem_iva: number | null;
  iva: number | null;
  taxa_iva: number | null;
  confianca: number;
  campos_encontrados: string[];
}

interface OCRUploadProps {
  onDadosExtraidos: (dados: DadosExtraidos) => void;
  onCancelar: () => void;
}

export default function OCRUpload({ onDadosExtraidos, onCancelar }: OCRUploadProps) {
  const [arquivo, setArquivo] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [resultado, setResultado] = useState<{ dados: DadosExtraidos; validacao: any } | null>(null);
  const [iaDisponivel, setIaDisponivel] = useState(true);
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const dropZoneRef = useRef<HTMLDivElement>(null);
  
  const checkIAStatus = async () => {
    try {
      const response = await fetch(`${API_BASE}/ia/status`);
      const data = await response.json();
      setIaDisponivel(data.disponivel);
    } catch {
      setIaDisponivel(false);
    }
  };
  
  React.useEffect(() => {
    checkIAStatus();
  }, []);
  
  const handleFileSelect = (file: File) => {
    // Validar tipo de arquivo
    const tiposPermitidos = ['image/jpeg', 'image/png', 'image/jpg', 'application/pdf'];
    if (!tiposPermitidos.includes(file.type)) {
      setErro('Tipo de arquivo não suportado. Use JPG, PNG ou PDF.');
      return;
    }
    
    // Validar tamanho (max 10MB)
    if (file.size > 10 * 1024 * 1024) {
      setErro('Arquivo muito grande. Máximo 10MB.');
      return;
    }
    
    setArquivo(file);
    setErro(null);
    setResultado(null);
    
    // Criar preview para imagens
    if (file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = (e) => setPreview(e.target?.result as string);
      reader.readAsDataURL(file);
    } else {
      setPreview(null);
    }
  };
  
  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    
    dropZoneRef.current?.classList.remove('dragover');
    
    const files = e.dataTransfer.files;
    if (files.length > 0) {
      handleFileSelect(files[0]);
    }
  }, []);
  
  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    dropZoneRef.current?.classList.add('dragover');
  }, []);
  
  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    dropZoneRef.current?.classList.remove('dragover');
  }, []);
  
  const processarOCR = async () => {
    if (!arquivo) return;
    
    setLoading(true);
    setErro(null);
    
    try {
      // Converter arquivo para base64
      const reader = new FileReader();
      
      const base64Promise = new Promise<string>((resolve) => {
        reader.onload = (e) => {
          const result = e.target?.result as string;
          // Remover prefixo data:image/...;base64,
          const base64 = result.split(',')[1];
          resolve(base64);
        };
      });
      
      reader.readAsDataURL(arquivo);
      const base64 = await base64Promise;
      
      // Enviar para API
      const response = await fetch(`${API_BASE}/ia/ocr/processar`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Licenca-Tipo': 'pro-ia'
        },
        body: JSON.stringify({
          imagem_base64: base64
        })
      });
      
      const data = await response.json();
      
      if (data.sucesso) {
        setResultado({
          dados: data.dados,
          validacao: data.validacao
        });
      } else {
        setErro(data.erro || 'Erro ao processar OCR');
      }
    } catch (err: any) {
      setErro('Erro ao processar arquivo: ' + err.message);
    } finally {
      setLoading(false);
    }
  };
  
  const confirmarDados = () => {
    if (resultado) {
      onDadosExtraidos(resultado.dados);
    }
  };
  
  const getConfiancaColor = (confianca: number) => {
    if (confianca >= 0.7) return '#27ae60';
    if (confianca >= 0.4) return '#f39c12';
    return '#e74c3c';
  };
  
  if (!iaDisponivel) {
    return (
      <div style={styles.overlay}>
        <div style={styles.modal}>
          <h3>⚠️ Serviço de IA Indisponível</h3>
          <p>O serviço de OCR não está disponível no momento.</p>
          <p>Verifica se o serviço Python está em execução:</p>
          <code style={styles.code}>cd ai-service && python app.py</code>
          <button onClick={onCancelar} style={styles.button}>Fechar</button>
        </div>
      </div>
    );
  }
  
  return (
    <div style={styles.overlay}>
      <div style={styles.modal}>
        <div style={styles.header}>
          <h3>📄 Ler Fatura (OCR)</h3>
          <button onClick={onCancelar} style={styles.closeButton}>✕</button>
        </div>
        
        <div style={styles.content}>
          {!resultado && (
            <>
              {/* Drop Zone */}
              <div
                ref={dropZoneRef}
                style={styles.dropZone}
                onDrop={handleDrop}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onClick={() => fileInputRef.current?.click()}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".jpg,.jpeg,.png,.pdf"
                  style={{ display: 'none' }}
                  onChange={(e) => e.target.files?.[0] && handleFileSelect(e.target.files[0])}
                />
                
                {preview ? (
                  <img src={preview} alt="Preview" style={styles.preview} />
                ) : arquivo ? (
                  <div style={styles.fileInfo}>
                    <span style={styles.fileIcon}>📄</span>
                    <p style={styles.fileName}>{arquivo.name}</p>
                    <p style={styles.fileSize}>
                      {(arquivo.size / 1024 / 1024).toFixed(2)} MB
                    </p>
                  </div>
                ) : (
                  <div style={styles.dropZoneContent}>
                    <span style={styles.dropZoneIcon}>📤</span>
                    <p style={styles.dropZoneText}>
                      Arrasta uma imagem ou PDF aqui<br />
                      ou clica para selecionar
                    </p>
                    <p style={styles.dropZoneHint}>
                      JPG, PNG ou PDF (max 10MB)
                    </p>
                  </div>
                )}
              </div>
              
              {erro && (
                <div style={styles.errorBox}>
                  ❌ {erro}
                </div>
              )}
              
              {arquivo && (
                <button
                  onClick={processarOCR}
                  disabled={loading}
                  style={styles.processButton}
                >
                  {loading ? (
                    <>
                      <span style={styles.spinner}></span>
                      A processar...
                    </>
                  ) : (
                    '🔍 Processar Fatura'
                  )}
                </button>
              )}
            </>
          )}
          
          {/* Resultados */}
          {resultado && (
            <div style={styles.resultados}>
              <div style={styles.resultadosHeader}>
                <h4>📋 Dados Extraídos</h4>
                <span style={{
                  ...styles.confiancaBadge,
                  backgroundColor: getConfiancaColor(resultado.dados.confianca)
                }}>
                  {(resultado.dados.confianca * 100).toFixed(0)}% confiança
                </span>
              </div>
              
              <div style={styles.dadosGrid}>
                <div style={styles.dadoItem}>
                  <label>Fornecedor:</label>
                  <span>{resultado.dados.fornecedor || 'Não detetado'}</span>
                </div>
                
                <div style={styles.dadoItem}>
                  <label>NIF:</label>
                  <span>{resultado.dados.nif || 'Não detetado'}</span>
                </div>
                
                <div style={styles.dadoItem}>
                  <label>Nº Fatura:</label>
                  <span>{resultado.dados.numero_fatura || 'Não detetado'}</span>
                </div>
                
                <div style={styles.dadoItem}>
                  <label>Data:</label>
                  <span>{resultado.dados.data || 'Não detetado'}</span>
                </div>
                
                <div style={styles.dadoItem}>
                  <label>Valor Total:</label>
                  <span style={styles.valor}>
                    {resultado.dados.valor_total ? `${resultado.dados.valor_total.toFixed(2)}€` : 'Não detetado'}
                  </span>
                </div>
                
                <div style={styles.dadoItem}>
                  <label>IVA:</label>
                  <span>
                    {resultado.dados.iva ? `${resultado.dados.iva.toFixed(2)}€` : 'Não detetado'}
                    {resultado.dados.taxa_iva && ` (${resultado.dados.taxa_iva}%)`}
                  </span>
                </div>
              </div>
              
              {/* Validação */}
              {resultado.validacao && (
                <div style={styles.validacao}>
                  {!resultado.validacao.valido && resultado.validacao.erros.length > 0 && (
                    <div style={styles.validacaoErros}>
                      <strong>⚠️ Erros:</strong>
                      <ul>
                        {resultado.validacao.erros.map((erro: string, i: number) => (
                          <li key={i}>{erro}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                  
                  {resultado.validacao.avisos.length > 0 && (
                    <div style={styles.validacaoAvisos}>
                      <strong>⚡ Avisos:</strong>
                      <ul>
                        {resultado.validacao.avisos.map((aviso: string, i: number) => (
                          <li key={i}>{aviso}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}
              
              <div style={styles.resultadosActions}>
                <button onClick={confirmarDados} style={styles.confirmButton}>
                  ✅ Usar Estes Dados
                </button>
                <button 
                  onClick={() => {
                    setResultado(null);
                    setArquivo(null);
                    setPreview(null);
                  }} 
                  style={styles.retryButton}
                >
                  🔄 Tentar Outra Fatura
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  overlay: {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    background: 'rgba(0,0,0,0.7)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1000,
  },
  modal: {
    background: '#1f2937',
    borderRadius: '12px',
    width: '90%',
    maxWidth: '500px',
    maxHeight: '90vh',
    overflow: 'auto',
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '15px 20px',
    borderBottom: '1px solid rgba(255,255,255,0.1)',
  },
  closeButton: {
    background: 'none',
    border: 'none',
    color: '#fff',
    fontSize: '20px',
    cursor: 'pointer',
  },
  content: {
    padding: '20px',
  },
  dropZone: {
    border: '2px dashed rgba(102, 126, 234, 0.5)',
    borderRadius: '12px',
    padding: '30px',
    textAlign: 'center',
    cursor: 'pointer',
    transition: 'all 0.3s',
    minHeight: '200px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dropZoneContent: {
    color: '#fff',
  },
  dropZoneIcon: {
    fontSize: '48px',
    marginBottom: '15px',
  },
  dropZoneText: {
    fontSize: '16px',
    marginBottom: '10px',
  },
  dropZoneHint: {
    fontSize: '13px',
    color: '#888',
  },
  preview: {
    maxWidth: '100%',
    maxHeight: '300px',
    borderRadius: '8px',
  },
  fileInfo: {
    color: '#fff',
  },
  fileIcon: {
    fontSize: '48px',
  },
  fileName: {
    fontSize: '16px',
    marginTop: '10px',
    wordBreak: 'break-all',
  },
  fileSize: {
    fontSize: '13px',
    color: '#888',
    marginTop: '5px',
  },
  errorBox: {
    background: '#f8d7da',
    color: '#721c24',
    padding: '12px',
    borderRadius: '8px',
    marginTop: '15px',
  },
  processButton: {
    width: '100%',
    background: '#667eea',
    color: '#fff',
    border: 'none',
    padding: '15px',
    borderRadius: '8px',
    fontSize: '16px',
    cursor: 'pointer',
    marginTop: '15px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '10px',
  },
  spinner: {
    width: '20px',
    height: '20px',
    border: '2px solid rgba(255,255,255,0.3)',
    borderTop: '2px solid #fff',
    borderRadius: '50%',
    animation: 'spin 1s linear infinite',
  },
  resultados: {
    marginTop: '10px',
  },
  resultadosHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '15px',
  },
  confiancaBadge: {
    padding: '4px 10px',
    borderRadius: '20px',
    color: '#fff',
    fontSize: '12px',
    fontWeight: 'bold',
  },
  dadosGrid: {
    display: 'grid',
    gap: '10px',
  },
  dadoItem: {
    display: 'flex',
    justifyContent: 'space-between',
    padding: '10px',
    background: 'rgba(255,255,255,0.05)',
    borderRadius: '6px',
    color: '#fff',
  },
  valor: {
    color: '#27ae60',
    fontWeight: 'bold',
  },
  validacao: {
    marginTop: '15px',
  },
  validacaoErros: {
    background: '#f8d7da',
    color: '#721c24',
    padding: '12px',
    borderRadius: '8px',
    marginBottom: '10px',
  },
  validacaoAvisos: {
    background: '#fff3cd',
    color: '#856404',
    padding: '12px',
    borderRadius: '8px',
  },
  resultadosActions: {
    display: 'flex',
    gap: '10px',
    marginTop: '20px',
  },
  confirmButton: {
    flex: 1,
    background: '#27ae60',
    color: '#fff',
    border: 'none',
    padding: '12px',
    borderRadius: '8px',
    cursor: 'pointer',
    fontSize: '14px',
  },
  retryButton: {
    flex: 1,
    background: 'rgba(255,255,255,0.1)',
    color: '#fff',
    border: 'none',
    padding: '12px',
    borderRadius: '8px',
    cursor: 'pointer',
    fontSize: '14px',
  },
  button: {
    background: '#667eea',
    color: '#fff',
    border: 'none',
    padding: '10px 20px',
    borderRadius: '6px',
    cursor: 'pointer',
    marginTop: '15px',
  },
  code: {
    display: 'block',
    background: 'rgba(0,0,0,0.3)',
    padding: '10px',
    borderRadius: '4px',
    marginTop: '10px',
    fontFamily: 'monospace',
  },
};
