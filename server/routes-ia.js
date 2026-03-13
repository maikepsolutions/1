/**
 * Meu Super Pro - Rotas de IA
 * Endpoints para integração com o microserviço de IA Python
 * 
 * INSTRUÇÕES DE INSTALAÇÃO:
 * 1. Adicionar no final do index.js principal: require('./routes-ia')(app, pool, dbConnected);
 * 2. Instalar dependências Python: cd ai-service && pip install -r requirements.txt
 * 3. Iniciar serviço de IA: python ai-service/app.py
 */

const axios = require('axios');

// Configuração do serviço de IA
const AI_SERVICE_URL = process.env.AI_SERVICE_URL || 'http://localhost:5001';

// Verificar se serviço de IA está disponível
async function iaServiceDisponivel() {
  try {
    const response = await axios.get(`${AI_SERVICE_URL}/health`, { timeout: 2000 });
    return response.data.status === 'ok';
  } catch (e) {
    return false;
  }
}

module.exports = function(app, pool, dbConnected) {
  
  // ==================== CONFIGURAÇÃO DAS NOVAS LICENÇAS IA ====================
  // Adicionar novos tipos de licença com IA
  const LICENCAS_CONFIG_IA = {
    'intermedio-ia': {
      nome: 'Intermédio IA',
      dias: 180,
      modulos: ['faturas', 'pagamentos', 'notas-credito', 'fornecedores', 'ia-basica'],
      descricao: 'Acesso a IA básica (análise de faturas, alertas inteligentes)'
    },
    'pro-ia': {
      nome: 'PRO IA',
      dias: 365,
      modulos: ['faturas', 'pagamentos', 'notas-credito', 'fornecedores', 'relatorios', 'banco-horas', 'ia-completa', 'ocr', 'assistente'],
      descricao: 'Acesso completo a todas as funcionalidades de IA'
    }
  };

  // ==================== MIDDLEWARE DE VERIFICAÇÃO DE IA ====================
  
  // Verificar se utilizador tem acesso a funcionalidades de IA
  function verificarAcessoIA(req, res, next) {
    // Verificar tipo de licença no header ou query
    const licencaTipo = req.headers['x-licenca-tipo'] || req.query.licencaTipo || 'pro-ia';
    
    const licencasComIA = ['intermedio-ia', 'pro-ia', 'pro'];
    
    if (!licencasComIA.includes(licencaTipo)) {
      return res.status(403).json({
        erro: 'LICENCA_IA_REQUERIDA',
        mensagem: 'Esta funcionalidade requer uma licença com IA. Atualize para Intermédio IA ou PRO IA.',
        suporte: {
          email: 'maike.lopes.7@gmail.com',
          telefone: '964689412'
        }
      });
    }
    
    next();
  }

  // ==================== ENDPOINTS DE IA ====================

  /**
   * POST /api/ia/analisar-faturas
   * Analisar faturas com IA (prever atrasos, detectar anomalias)
   */
  app.post('/api/ia/analisar-faturas', verificarAcessoIA, async (req, res) => {
    if (!dbConnected) return res.status(503).json({ erro: 'Base de dados não conectada' });
    
    const disponivel = await iaServiceDisponivel();
    if (!disponivel) {
      return res.status(503).json({ 
        erro: 'SERVICO_IA_INDISPONIVEL',
        mensagem: 'Serviço de IA não está disponível. Verifique se o serviço Python está em execução.'
      });
    }
    
    try {
      const { faturas, historico } = req.body;
      
      const response = await axios.post(`${AI_SERVICE_URL}/api/ia/analisar-faturas`, {
        faturas,
        historico
      });
      
      res.json(response.data);
    } catch (err) {
      console.error('Erro ao analisar faturas:', err.message);
      res.status(500).json({ erro: err.message });
    }
  });

  /**
   * POST /api/ia/detectar-anomalias
   * Detectar anomalias em todo o sistema
   */
  app.post('/api/ia/detectar-anomalias', verificarAcessoIA, async (req, res) => {
    if (!dbConnected) return res.status(503).json({ erro: 'Base de dados não conectada' });
    
    const disponivel = await iaServiceDisponivel();
    if (!disponivel) {
      return res.status(503).json({ 
        erro: 'SERVICO_IA_INDISPONIVEL',
        mensagem: 'Serviço de IA não está disponível.'
      });
    }
    
    try {
      const { faturas, fornecedores, notas_credito } = req.body;
      
      const response = await axios.post(`${AI_SERVICE_URL}/api/ia/detectar-anomalias`, {
        faturas,
        fornecedores,
        notas_credito
      });
      
      res.json(response.data);
    } catch (err) {
      console.error('Erro ao detectar anomalias:', err.message);
      res.status(500).json({ erro: err.message });
    }
  });

  /**
   * POST /api/ia/prever-fluxo-caixa
   * Prever fluxo de caixa para os próximos meses
   */
  app.post('/api/ia/prever-fluxo-caixa', verificarAcessoIA, async (req, res) => {
    if (!dbConnected) return res.status(503).json({ erro: 'Base de dados não conectada' });
    
    const disponivel = await iaServiceDisponivel();
    if (!disponivel) {
      return res.status(503).json({ 
        erro: 'SERVICO_IA_INDISPONIVEL',
        mensagem: 'Serviço de IA não está disponível.'
      });
    }
    
    try {
      const { historico, dados_atuais, meses } = req.body;
      
      const response = await axios.post(`${AI_SERVICE_URL}/api/ia/prever-fluxo-caixa`, {
        historico,
        dados_atuais,
        meses: meses || 3
      });
      
      res.json(response.data);
    } catch (err) {
      console.error('Erro ao prever fluxo de caixa:', err.message);
      res.status(500).json({ erro: err.message });
    }
  });

  /**
   * POST /api/ia/classificar-fornecedores
   * Classificar fornecedores automaticamente
   */
  app.post('/api/ia/classificar-fornecedores', verificarAcessoIA, async (req, res) => {
    if (!dbConnected) return res.status(503).json({ erro: 'Base de dados não conectada' });
    
    const disponivel = await iaServiceDisponivel();
    if (!disponivel) {
      return res.status(503).json({ 
        erro: 'SERVICO_IA_INDISPONIVEL',
        mensagem: 'Serviço de IA não está disponível.'
      });
    }
    
    try {
      const { fornecedores, faturas } = req.body;
      
      const response = await axios.post(`${AI_SERVICE_URL}/api/ia/classificar-fornecedores`, {
        fornecedores,
        faturas
      });
      
      res.json(response.data);
    } catch (err) {
      console.error('Erro ao classificar fornecedores:', err.message);
      res.status(500).json({ erro: err.message });
    }
  });

  /**
   * POST /api/ia/sugerir-pagamentos
   * Sugerir ordem de pagamento prioritária
   */
  app.post('/api/ia/sugerir-pagamentos', verificarAcessoIA, async (req, res) => {
    if (!dbConnected) return res.status(503).json({ erro: 'Base de dados não conectada' });
    
    const disponivel = await iaServiceDisponivel();
    if (!disponivel) {
      return res.status(503).json({ 
        erro: 'SERVICO_IA_INDISPONIVEL',
        mensagem: 'Serviço de IA não está disponível.'
      });
    }
    
    try {
      const { faturas, historico, saldo_disponivel } = req.body;
      
      const response = await axios.post(`${AI_SERVICE_URL}/api/ia/sugerir-pagamentos`, {
        faturas,
        historico,
        saldo_disponivel
      });
      
      res.json(response.data);
    } catch (err) {
      console.error('Erro ao sugerir pagamentos:', err.message);
      res.status(500).json({ erro: err.message });
    }
  });

  /**
   * POST /api/ia/detectar-erros
   * Detectar erros contabilísticos
   */
  app.post('/api/ia/detectar-erros', verificarAcessoIA, async (req, res) => {
    if (!dbConnected) return res.status(503).json({ erro: 'Base de dados não conectada' });
    
    const disponivel = await iaServiceDisponivel();
    if (!disponivel) {
      return res.status(503).json({ 
        erro: 'SERVICO_IA_INDISPONIVEL',
        mensagem: 'Serviço de IA não está disponível.'
      });
    }
    
    try {
      const { faturas, notas_credito, fornecedores } = req.body;
      
      const response = await axios.post(`${AI_SERVICE_URL}/api/ia/detectar-erros`, {
        faturas,
        notas_credito,
        fornecedores
      });
      
      res.json(response.data);
    } catch (err) {
      console.error('Erro ao detectar erros:', err.message);
      res.status(500).json({ erro: err.message });
    }
  });

  /**
   * POST /api/ia/treinar
   * Treinar modelos de IA com dados históricos
   */
  app.post('/api/ia/treinar', verificarAcessoIA, async (req, res) => {
    const disponivel = await iaServiceDisponivel();
    if (!disponivel) {
      return res.status(503).json({ 
        erro: 'SERVICO_IA_INDISPONIVEL',
        mensagem: 'Serviço de IA não está disponível.'
      });
    }
    
    try {
      const { faturas, historico, fluxo_historico } = req.body;
      
      const response = await axios.post(`${AI_SERVICE_URL}/api/ia/treinar`, {
        faturas,
        historico,
        fluxo_historico
      });
      
      res.json(response.data);
    } catch (err) {
      console.error('Erro ao treinar modelos:', err.message);
      res.status(500).json({ erro: err.message });
    }
  });

  // ==================== ENDPOINTS DE OCR ====================

  /**
   * POST /api/ia/ocr/processar
   * Processar fatura via OCR (texto ou imagem base64)
   * Requer licença PRO IA
   */
  app.post('/api/ia/ocr/processar', async (req, res) => {
    // Verificar licença PRO IA para OCR
    const licencaTipo = req.headers['x-licenca-tipo'] || req.query.licencaTipo || '';
    
    if (!['pro-ia', 'pro'].includes(licencaTipo)) {
      return res.status(403).json({
        erro: 'LICENCA_PRO_IA_REQUERIDA',
        mensagem: 'OCR requer licença PRO IA. Atualize sua licença para usar esta funcionalidade.',
        suporte: {
          email: 'maike.lopes.7@gmail.com',
          telefone: '964689412'
        }
      });
    }
    
    const disponivel = await iaServiceDisponivel();
    if (!disponivel) {
      return res.status(503).json({ 
        erro: 'SERVICO_IA_INDISPONIVEL',
        mensagem: 'Serviço de IA não está disponível.'
      });
    }
    
    try {
      const { texto, imagem_base64 } = req.body;
      
      const response = await axios.post(`${AI_SERVICE_URL}/api/ia/ocr/processar`, {
        texto,
        imagem_base64
      });
      
      res.json(response.data);
    } catch (err) {
      console.error('Erro no OCR:', err.message);
      res.status(500).json({ erro: err.message });
    }
  });

  /**
   * GET /api/ia/ocr/validar-nif/:nif
   * Validar NIF português
   */
  app.get('/api/ia/ocr/validar-nif/:nif', async (req, res) => {
    const disponivel = await iaServiceDisponivel();
    if (!disponivel) {
      return res.status(503).json({ 
        erro: 'SERVICO_IA_INDISPONIVEL',
        mensagem: 'Serviço de IA não está disponível.'
      });
    }
    
    try {
      const { nif } = req.params;
      
      const response = await axios.get(`${AI_SERVICE_URL}/api/ia/ocr/validar-nif/${nif}`);
      
      res.json(response.data);
    } catch (err) {
      console.error('Erro ao validar NIF:', err.message);
      res.status(500).json({ erro: err.message });
    }
  });

  // ==================== ENDPOINTS DE BANCO DE HORAS IA ====================

  /**
   * POST /api/ia/banco-horas/analisar
   * Analisar banco de horas com IA
   */
  app.post('/api/ia/banco-horas/analisar', verificarAcessoIA, async (req, res) => {
    if (!dbConnected) return res.status(503).json({ erro: 'Base de dados não conectada' });
    
    const disponivel = await iaServiceDisponivel();
    if (!disponivel) {
      return res.status(503).json({ 
        erro: 'SERVICO_IA_INDISPONIVEL',
        mensagem: 'Serviço de IA não está disponível.'
      });
    }
    
    try {
      const { registos, funcionarios } = req.body;
      
      const response = await axios.post(`${AI_SERVICE_URL}/api/ia/banco-horas/analisar`, {
        registos,
        funcionarios
      });
      
      res.json(response.data);
    } catch (err) {
      console.error('Erro ao analisar banco de horas:', err.message);
      res.status(500).json({ erro: err.message });
    }
  });

  /**
   * POST /api/ia/banco-horas/relatorio
   * Gerar relatório inteligente de banco de horas
   */
  app.post('/api/ia/banco-horas/relatorio', verificarAcessoIA, async (req, res) => {
    if (!dbConnected) return res.status(503).json({ erro: 'Base de dados não conectada' });
    
    const disponivel = await iaServiceDisponivel();
    if (!disponivel) {
      return res.status(503).json({ 
        erro: 'SERVICO_IA_INDISPONIVEL',
        mensagem: 'Serviço de IA não está disponível.'
      });
    }
    
    try {
      const { registos, funcionarios, mes, ano } = req.body;
      
      const response = await axios.post(`${AI_SERVICE_URL}/api/ia/banco-horas/relatorio`, {
        registos,
        funcionarios,
        mes,
        ano
      });
      
      res.json(response.data);
    } catch (err) {
      console.error('Erro ao gerar relatório:', err.message);
      res.status(500).json({ erro: err.message });
    }
  });

  // ==================== ENDPOINTS DE ALERTAS INTELIGENTES ====================

  /**
   * POST /api/ia/alertas/gerar
   * Gerar alertas inteligentes
   */
  app.post('/api/ia/alertas/gerar', verificarAcessoIA, async (req, res) => {
    if (!dbConnected) return res.status(503).json({ erro: 'Base de dados não conectada' });
    
    const disponivel = await iaServiceDisponivel();
    if (!disponivel) {
      return res.status(503).json({ 
        erro: 'SERVICO_IA_INDISPONIVEL',
        mensagem: 'Serviço de IA não está disponível.'
      });
    }
    
    try {
      const { faturas, fornecedores, historico } = req.body;
      
      const response = await axios.post(`${AI_SERVICE_URL}/api/ia/alertas/gerar`, {
        faturas,
        fornecedores,
        historico
      });
      
      res.json(response.data);
    } catch (err) {
      console.error('Erro ao gerar alertas:', err.message);
      res.status(500).json({ erro: err.message });
    }
  });

  // ==================== ENDPOINTS DO ASSISTENTE VIRTUAL ====================

  /**
   * POST /api/ia/assistente/perguntar
   * Assistente virtual - processar pergunta
   * Requer licença PRO IA
   */
  app.post('/api/ia/assistente/perguntar', async (req, res) => {
    // Verificar licença PRO IA para assistente completo
    const licencaTipo = req.headers['x-licenca-tipo'] || req.query.licencaTipo || '';
    
    if (!['pro-ia', 'pro'].includes(licencaTipo)) {
      return res.status(403).json({
        erro: 'LICENCA_PRO_IA_REQUERIDA',
        mensagem: 'Assistente virtual completo requer licença PRO IA.',
        suporte: {
          email: 'maike.lopes.7@gmail.com',
          telefone: '964689412'
        }
      });
    }
    
    const disponivel = await iaServiceDisponivel();
    if (!disponivel) {
      return res.status(503).json({ 
        erro: 'SERVICO_IA_INDISPONIVEL',
        mensagem: 'Serviço de IA não está disponível.'
      });
    }
    
    try {
      const { pergunta, contexto } = req.body;
      
      const response = await axios.post(`${AI_SERVICE_URL}/api/ia/assistente/perguntar`, {
        pergunta,
        contexto
      });
      
      res.json(response.data);
    } catch (err) {
      console.error('Erro no assistente:', err.message);
      res.status(500).json({ erro: err.message });
    }
  });

  /**
   * POST /api/ia/assistente/interpretar
   * Interpretar pergunta e converter em query SQL
   */
  app.post('/api/ia/assistente/interpretar', verificarAcessoIA, async (req, res) => {
    const disponivel = await iaServiceDisponivel();
    if (!disponivel) {
      return res.status(503).json({ 
        erro: 'SERVICO_IA_INDISPONIVEL',
        mensagem: 'Serviço de IA não está disponível.'
      });
    }
    
    try {
      const { pergunta } = req.body;
      
      const response = await axios.post(`${AI_SERVICE_URL}/api/ia/assistente/interpretar`, {
        pergunta
      });
      
      res.json(response.data);
    } catch (err) {
      console.error('Erro ao interpretar pergunta:', err.message);
      res.status(500).json({ erro: err.message });
    }
  });

  /**
   * POST /api/ia/relatorio-inteligente
   * Gerar relatório escrito por IA
   */
  app.post('/api/ia/relatorio-inteligente', verificarAcessoIA, async (req, res) => {
    const disponivel = await iaServiceDisponivel();
    if (!disponivel) {
      return res.status(503).json({ 
        erro: 'SERVICO_IA_INDISPONIVEL',
        mensagem: 'Serviço de IA não está disponível.'
      });
    }
    
    try {
      const { tipo, mes, ano, dados } = req.body;
      
      const response = await axios.post(`${AI_SERVICE_URL}/api/ia/relatorio-inteligente`, {
        tipo,
        mes,
        ano,
        dados
      });
      
      res.json(response.data);
    } catch (err) {
      console.error('Erro ao gerar relatório:', err.message);
      res.status(500).json({ erro: err.message });
    }
  });

  // ==================== ENDPOINTS DE DADOS PARA IA ====================

  /**
   * GET /api/ia/dados/faturas-historico
   * Obter dados históricos de faturas para treinar modelos
   */
  app.get('/api/ia/dados/faturas-historico', verificarAcessoIA, async (req, res) => {
    if (!dbConnected) return res.status(503).json({ erro: 'Base de dados não conectada' });
    
    try {
      // Buscar todas as faturas com informações de pagamento
      const result = await pool.query(`
        SELECT 
          f.*,
          fn.nome as fornecedor_nome,
          CASE 
            WHEN f.data_pagamento IS NOT NULL AND f.data_vencimento IS NOT NULL 
            THEN GREATEST(0, (f.data_pagamento - f.data_vencimento))
            ELSE 0 
          END as dias_atraso
        FROM faturas f
        JOIN fornecedores fn ON f.fornecedor_id = fn.id
        ORDER BY f.data_emissao DESC
      `);
      
      // Agrupar por fornecedor para histórico
      const historico = {};
      result.rows.forEach(f => {
        const fid = f.fornecedor_id;
        if (!historico[fid]) {
          historico[fid] = [];
        }
        historico[fid].push(f);
      });
      
      res.json({
        sucesso: true,
        faturas: result.rows,
        historico,
        total: result.rows.length
      });
    } catch (err) {
      console.error('Erro ao buscar histórico:', err.message);
      res.status(500).json({ erro: err.message });
    }
  });

  /**
   * GET /api/ia/status
   * Verificar status do serviço de IA
   */
  app.get('/api/ia/status', async (req, res) => {
    const disponivel = await iaServiceDisponivel();
    
    let info = null;
    if (disponivel) {
      try {
        const response = await axios.get(`${AI_SERVICE_URL}/health`, { timeout: 2000 });
        info = response.data;
      } catch (e) {
        // Ignorar erro
      }
    }
    
    res.json({
      sucesso: true,
      disponivel,
      info,
      licencas_ia: LICENCAS_CONFIG_IA
    });
  });

  console.log('✅ Rotas de IA carregadas com sucesso');
  console.log('   - Análise de faturas: POST /api/ia/analisar-faturas');
  console.log('   - Deteção de anomalias: POST /api/ia/detectar-anomalias');
  console.log('   - Previsão de fluxo: POST /api/ia/prever-fluxo-caixa');
  console.log('   - Classificação fornecedores: POST /api/ia/classificar-fornecedores');
  console.log('   - Sugestão de pagamentos: POST /api/ia/sugerir-pagamentos');
  console.log('   - Deteção de erros: POST /api/ia/detectar-erros');
  console.log('   - OCR: POST /api/ia/ocr/processar');
  console.log('   - Banco de horas IA: POST /api/ia/banco-horas/analisar');
  console.log('   - Alertas inteligentes: POST /api/ia/alertas/gerar');
  console.log('   - Assistente: POST /api/ia/assistente/perguntar');
};
