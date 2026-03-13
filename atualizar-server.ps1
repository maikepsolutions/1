# Script para atualizar server/index.js com IA
$serverPath = "server/index.js"

if (-not (Test-Path $serverPath)) {
    Write-Host "ERRO: index.js nao encontrado em $serverPath" -ForegroundColor Red
    exit 1
}

$content = Get-Content $serverPath -Raw

# Verificar se ja tem IA
if ($content -contains "routes-ia" -or $content -contains "AI_SERVICE_URL") {
    Write-Host "server/index.js ja tem IA integrada!" -ForegroundColor Green
    exit 0
}

# Adicionar axios aos imports
$content = $content -replace "(const forge = require\('node-forge'\);)", "`$1`nconst axios = require('axios');"

# Adicionar novas licencas IA
$novasLicencas = @"
  // NOVAS LICENCAS COM IA
  'intermedio-ia': { nome: 'Intermedio IA', dias: 180, modulos: ['faturas', 'pagamentos', 'notas-credito', 'fornecedores', 'ia-basica'] },
  'pro-ia': { nome: 'PRO IA', dias: 365, modulos: ['faturas', 'pagamentos', 'notas-credito', 'fornecedores', 'relatorios', 'banco-horas', 'ia-completa', 'ocr', 'assistente'] },
"@

$content = $content -replace "(pro: \{ nome: 'PRO', dias: 365, modulos: \['faturas', 'pagamentos', 'notas-credito', 'fornecedores', 'relatorios', 'banco-horas'\] \},)", "`$1`n$novasLicencas"

# Adicionar rotas de IA antes de iniciarServidor
$rotasIA = @"

// ==================== ROTAS DE IA INTEGRADAS ====================
// Configuracao do servico de IA
const AI_SERVICE_URL = process.env.AI_SERVICE_URL || 'http://localhost:5001';

// Verificar se servico de IA esta disponivel
async function iaServiceDisponivel() {
  try {
    const response = await axios.get(`\${AI_SERVICE_URL}/health`, { timeout: 2000 });
    return response.data.status === 'ok';
  } catch (e) {
    return false;
  }
}

// Middleware de verificacao de acesso a IA
function verificarAcessoIA(req, res, next) {
  const licencaTipo = req.headers['x-licenca-tipo'] || req.query.licencaTipo || 'pro-ia';
  const licencasComIA = ['intermedio-ia', 'pro-ia', 'pro'];
  
  if (!licencasComIA.includes(licencaTipo)) {
    return res.status(403).json({
      erro: 'LICENCA_IA_REQUERIDA',
      mensagem: 'Esta funcionalidade requer uma licenca com IA.',
      suporte: { email: 'maike.lopes.7@gmail.com', telefone: '964689412' }
    });
  }
  next();
}

// ENDPOINTS DE IA
app.post('/api/ia/analisar-faturas', verificarAcessoIA, async (req, res) => {
  if (!dbConnected) return res.status(503).json({ erro: 'Base de dados nao conectada' });
  const disponivel = await iaServiceDisponivel();
  if (!disponivel) return res.status(503).json({ erro: 'SERVICO_IA_INDISPONIVEL' });
  try {
    const response = await axios.post(`\${AI_SERVICE_URL}/api/ia/analisar-faturas`, req.body);
    res.json(response.data);
  } catch (err) { res.status(500).json({ erro: err.message }); }
});

app.post('/api/ia/detectar-anomalias', verificarAcessoIA, async (req, res) => {
  if (!dbConnected) return res.status(503).json({ erro: 'Base de dados nao conectada' });
  const disponivel = await iaServiceDisponivel();
  if (!disponivel) return res.status(503).json({ erro: 'SERVICO_IA_INDISPONIVEL' });
  try {
    const response = await axios.post(`\${AI_SERVICE_URL}/api/ia/detectar-anomalias`, req.body);
    res.json(response.data);
  } catch (err) { res.status(500).json({ erro: err.message }); }
});

app.post('/api/ia/prever-fluxo-caixa', verificarAcessoIA, async (req, res) => {
  if (!dbConnected) return res.status(503).json({ erro: 'Base de dados nao conectada' });
  const disponivel = await iaServiceDisponivel();
  if (!disponivel) return res.status(503).json({ erro: 'SERVICO_IA_INDISPONIVEL' });
  try {
    const response = await axios.post(`\${AI_SERVICE_URL}/api/ia/prever-fluxo-caixa`, req.body);
    res.json(response.data);
  } catch (err) { res.status(500).json({ erro: err.message }); }
});

app.post('/api/ia/classificar-fornecedores', verificarAcessoIA, async (req, res) => {
  if (!dbConnected) return res.status(503).json({ erro: 'Base de dados nao conectada' });
  const disponivel = await iaServiceDisponivel();
  if (!disponivel) return res.status(503).json({ erro: 'SERVICO_IA_INDISPONIVEL' });
  try {
    const response = await axios.post(`\${AI_SERVICE_URL}/api/ia/classificar-fornecedores`, req.body);
    res.json(response.data);
  } catch (err) { res.status(500).json({ erro: err.message }); }
});

app.post('/api/ia/sugerir-pagamentos', verificarAcessoIA, async (req, res) => {
  if (!dbConnected) return res.status(503).json({ erro: 'Base de dados nao conectada' });
  const disponivel = await iaServiceDisponivel();
  if (!disponivel) return res.status(503).json({ erro: 'SERVICO_IA_INDISPONIVEL' });
  try {
    const response = await axios.post(`\${AI_SERVICE_URL}/api/ia/sugerir-pagamentos`, req.body);
    res.json(response.data);
  } catch (err) { res.status(500).json({ erro: err.message }); }
});

app.post('/api/ia/detectar-erros', verificarAcessoIA, async (req, res) => {
  if (!dbConnected) return res.status(503).json({ erro: 'Base de dados nao conectada' });
  const disponivel = await iaServiceDisponivel();
  if (!disponivel) return res.status(503).json({ erro: 'SERVICO_IA_INDISPONIVEL' });
  try {
    const response = await axios.post(`\${AI_SERVICE_URL}/api/ia/detectar-erros`, req.body);
    res.json(response.data);
  } catch (err) { res.status(500).json({ erro: err.message }); }
});

app.post('/api/ia/ocr/processar', async (req, res) => {
  const licencaTipo = req.headers['x-licenca-tipo'] || req.query.licencaTipo || '';
  if (!['pro-ia', 'pro'].includes(licencaTipo)) {
    return res.status(403).json({ erro: 'LICENCA_PRO_IA_REQUERIDA', mensagem: 'OCR requer licenca PRO IA' });
  }
  const disponivel = await iaServiceDisponivel();
  if (!disponivel) return res.status(503).json({ erro: 'SERVICO_IA_INDISPONIVEL' });
  try {
    const response = await axios.post(`\${AI_SERVICE_URL}/api/ia/ocr/processar`, req.body);
    res.json(response.data);
  } catch (err) { res.status(500).json({ erro: err.message }); }
});

app.get('/api/ia/ocr/validar-nif/:nif', async (req, res) => {
  const disponivel = await iaServiceDisponivel();
  if (!disponivel) return res.status(503).json({ erro: 'SERVICO_IA_INDISPONIVEL' });
  try {
    const response = await axios.get(`\${AI_SERVICE_URL}/api/ia/ocr/validar-nif/\${req.params.nif}`);
    res.json(response.data);
  } catch (err) { res.status(500).json({ erro: err.message }); }
});

app.post('/api/ia/banco-horas/analisar', verificarAcessoIA, async (req, res) => {
  if (!dbConnected) return res.status(503).json({ erro: 'Base de dados nao conectada' });
  const disponivel = await iaServiceDisponivel();
  if (!disponivel) return res.status(503).json({ erro: 'SERVICO_IA_INDISPONIVEL' });
  try {
    const response = await axios.post(`\${AI_SERVICE_URL}/api/ia/banco-horas/analisar`, req.body);
    res.json(response.data);
  } catch (err) { res.status(500).json({ erro: err.message }); }
});

app.post('/api/ia/banco-horas/relatorio', verificarAcessoIA, async (req, res) => {
  if (!dbConnected) return res.status(503).json({ erro: 'Base de dados nao conectada' });
  const disponivel = await iaServiceDisponivel();
  if (!disponivel) return res.status(503).json({ erro: 'SERVICO_IA_INDISPONIVEL' });
  try {
    const response = await axios.post(`\${AI_SERVICE_URL}/api/ia/banco-horas/relatorio`, req.body);
    res.json(response.data);
  } catch (err) { res.status(500).json({ erro: err.message }); }
});

app.post('/api/ia/alertas/gerar', verificarAcessoIA, async (req, res) => {
  if (!dbConnected) return res.status(503).json({ erro: 'Base de dados nao conectada' });
  const disponivel = await iaServiceDisponivel();
  if (!disponivel) return res.status(503).json({ erro: 'SERVICO_IA_INDISPONIVEL' });
  try {
    const response = await axios.post(`\${AI_SERVICE_URL}/api/ia/alertas/gerar`, req.body);
    res.json(response.data);
  } catch (err) { res.status(500).json({ erro: err.message }); }
});

app.post('/api/ia/assistente/perguntar', async (req, res) => {
  const licencaTipo = req.headers['x-licenca-tipo'] || req.query.licencaTipo || '';
  if (!['pro-ia', 'pro'].includes(licencaTipo)) {
    return res.status(403).json({ erro: 'LICENCA_PRO_IA_REQUERIDA', mensagem: 'Assistente requer licenca PRO IA' });
  }
  const disponivel = await iaServiceDisponivel();
  if (!disponivel) return res.status(503).json({ erro: 'SERVICO_IA_INDISPONIVEL' });
  try {
    const response = await axios.post(`\${AI_SERVICE_URL}/api/ia/assistente/perguntar`, req.body);
    res.json(response.data);
  } catch (err) { res.status(500).json({ erro: err.message }); }
});

app.post('/api/ia/assistente/interpretar', verificarAcessoIA, async (req, res) => {
  const disponivel = await iaServiceDisponivel();
  if (!disponivel) return res.status(503).json({ erro: 'SERVICO_IA_INDISPONIVEL' });
  try {
    const response = await axios.post(`\${AI_SERVICE_URL}/api/ia/assistente/interpretar`, req.body);
    res.json(response.data);
  } catch (err) { res.status(500).json({ erro: err.message }); }
});

app.post('/api/ia/relatorio-inteligente', verificarAcessoIA, async (req, res) => {
  const disponivel = await iaServiceDisponivel();
  if (!disponivel) return res.status(503).json({ erro: 'SERVICO_IA_INDISPONIVEL' });
  try {
    const response = await axios.post(`\${AI_SERVICE_URL}/api/ia/relatorio-inteligente`, req.body);
    res.json(response.data);
  } catch (err) { res.status(500).json({ erro: err.message }); }
});

app.get('/api/ia/dados/faturas-historico', verificarAcessoIA, async (req, res) => {
  if (!dbConnected) return res.status(503).json({ erro: 'Base de dados nao conectada' });
  try {
    const result = await pool.query(`
      SELECT f.*, fn.nome as fornecedor_nome,
        CASE WHEN f.data_pagamento IS NOT NULL AND f.data_vencimento IS NOT NULL 
        THEN GREATEST(0, (f.data_pagamento - f.data_vencimento)) ELSE 0 END as dias_atraso
      FROM faturas f JOIN fornecedores fn ON f.fornecedor_id = fn.id
      ORDER BY f.data_emissao DESC
    `);
    const historico = {};
    result.rows.forEach(f => {
      const fid = f.fornecedor_id;
      if (!historico[fid]) historico[fid] = [];
      historico[fid].push(f);
    });
    res.json({ sucesso: true, faturas: result.rows, historico, total: result.rows.length });
  } catch (err) { res.status(500).json({ erro: err.message }); }
});

app.get('/api/ia/status', async (req, res) => {
  const disponivel = await iaServiceDisponivel();
  let info = null;
  if (disponivel) {
    try {
      const response = await axios.get(`\${AI_SERVICE_URL}/health`, { timeout: 2000 });
      info = response.data;
    } catch (e) {}
  }
  res.json({ sucesso: true, disponivel, info });
});

console.log('✅ Rotas de IA carregadas com sucesso');

"@

$content = $content -replace "(// ==================== INICIAR SERVIDOR ====================)", "$rotasIA`n`n`$1"

# Atualizar console.log do iniciarServidor
$content = $content -replace "(console.log\(`📊 Health check: http://localhost:\$\{PORT\}/api/health`\);)", "`$1`n    console.log(`🤖 IA Status: http://localhost:`\${PORT}/api/ia/status`);"

# Guardar ficheiro
Set-Content -Path $serverPath -Value $content -NoNewline

Write-Host "server/index.js atualizado com sucesso!" -ForegroundColor Green
exit 0
