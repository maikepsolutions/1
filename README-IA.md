# Meu Super Pro - Módulo de Inteligência Artificial

Este documento descreve o módulo de IA implementado no Meu Super Pro.

## Visão Geral

O módulo de IA adiciona funcionalidades inteligentes ao sistema de gestão de faturas, incluindo:

- 🤖 **Assistente Virtual** - Chatbot inteligente para consultas
- 📊 **Análise de Faturas** - Previsão de atrasos e deteção de anomalias
- 💰 **Fluxo de Caixa** - Previsões financeiras com ML
- 🏢 **Fornecedores** - Classificação automática e análise de risco
- 📄 **OCR** - Leitura automática de faturas em PDF/imagem
- ⏱️ **Banco de Horas** - Análise inteligente de horas
- 🔔 **Alertas** - Sistema inteligente de alertas
- 🔍 **Auditoria** - Deteção de erros e fraude

## Arquitetura

```
┌─────────────────┐
│   Frontend      │  React + TypeScript
│   (Porta 5173)  │
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│  Node.js Server │  Express + PostgreSQL
│   (Porta 3001)  │
└────────┬────────┘
         │ HTTP/REST
         ▼
┌─────────────────┐
│  Python AI      │  Flask + scikit-learn
│   (Porta 5001)  │  + Tesseract OCR
└─────────────────┘
```

## Funcionalidades por Licença

### Intermédio IA (6 meses) - 180€
- ✅ Análise inteligente de faturas
- ✅ Previsão de atrasos
- ✅ Deteção de anomalias
- ✅ Alertas inteligentes
- ✅ Classificação de fornecedores
- ✅ Sugestões de pagamento prioritário
- ✅ Relatórios IA (básico)
- ✅ Análise de banco de horas

### PRO IA (1 ano) - 365€
Todas as funcionalidades do Intermédio IA, mais:
- ✅ OCR de faturas (PDF/imagem)
- ✅ Assistente virtual completo
- ✅ Relatórios gerados por IA (avançado)
- ✅ Análise avançada de banco de horas
- ✅ Deteção de erros contabilísticos
- ✅ Previsão de fluxo de caixa
- ✅ Sistema antifraude
- ✅ Exportação inteligente (PDF/Excel)

## Instalação Rápida

### 1. Requisitos
- Python 3.8+
- Node.js (já necessário)
- Tesseract OCR

### 2. Instalar Tesseract

**Windows:**
```powershell
# Download em: https://github.com/UB-Mannheim/tesseract/wiki
# Instalar e adicionar ao PATH
```

**macOS:**
```bash
brew install tesseract
brew install tesseract-lang
```

**Linux:**
```bash
sudo apt-get install tesseract-ocr tesseract-ocr-por
```

### 3. Instalar Dependências Python

```bash
cd ai-service
pip install -r requirements.txt
```

### 4. Instalar axios (Node.js)

```bash
npm install axios
```

### 5. Integrar no Servidor

Editar `server/index.js` e adicionar no final:

```javascript
require('./routes-ia')(app, pool, dbConnected);
```

### 6. Iniciar Serviços

Terminal 1 - Serviço de IA:
```bash
cd ai-service
python app.py
```

Terminal 2 - Servidor Node.js:
```bash
npm run server
```

Terminal 3 - Frontend:
```bash
npm run dev
```

## Endpoints da API

### Análise de Faturas
```http
POST /api/ia/analisar-faturas
{
  "faturas": [...],
  "historico": {...}
}
```

### OCR
```http
POST /api/ia/ocr/processar
{
  "imagem_base64": "...",
  // ou
  "texto": "..."
}
```

### Previsão de Fluxo de Caixa
```http
POST /api/ia/prever-fluxo-caixa
{
  "historico": [...],
  "dados_atuais": {...},
  "meses": 3
}
```

### Assistente Virtual
```http
POST /api/ia/assistente/perguntar
{
  "pergunta": "Quanto devo pagar este mês?",
  "contexto": {...}
}
```

## Modelos de Machine Learning

### 1. Previsão de Atrasos
- **Algoritmo:** Random Forest Classifier
- **Features:** Valor, dias até vencimento, histórico do fornecedor
- **Output:** Probabilidade de atraso (0-1)

### 2. Deteção de Anomalias
- **Algoritmo:** Isolation Forest
- **Features:** Valor, comparação com média do fornecedor
- **Output:** Score de anomalia

### 3. Previsão de Fluxo de Caixa
- **Algoritmo:** Gradient Boosting Regressor
- **Features:** Mês, ano, tendência temporal
- **Output:** Previsão de entradas/saídas

## OCR - Reconhecimento de Texto

### Formatos Suportados
- JPG/JPEG
- PNG
- PDF

### Dados Extraídos
- Nome do fornecedor
- NIF
- Número da fatura
- Data
- Valor total
- Valor do IVA
- Taxa de IVA

### Validação
- Validação de NIF português
- Verificação de campos obrigatórios
- Deteção de possíveis erros

## Exemplos de Uso

### Exemplo 1: Analisar Fatura
```javascript
const response = await fetch('/api/ia/analisar-faturas', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    faturas: [{
      id: '...',
      valor: 1500.00,
      data_vencimento: '2024-03-15',
      fornecedor_id: '...'
    }]
  })
});

const resultado = await response.json();
// resultado.analises[0].probabilidade_atraso
// resultado.analises[0].risco // 'baixo', 'medio', 'alto', 'critico'
```

### Exemplo 2: Processar Fatura com OCR
```javascript
const response = await fetch('/api/ia/ocr/processar', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    imagem_base64: base64String
  })
});

const resultado = await response.json();
// resultado.dados.fornecedor
// resultado.dados.valor_total
// resultado.dados.nif
```

### Exemplo 3: Perguntar ao Assistente
```javascript
const response = await fetch('/api/ia/assistente/perguntar', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    pergunta: 'Mostra faturas vencidas'
  })
});

const resultado = await response.json();
// resultado.resposta
// resultado.acao // 'navegar_faturas_vencidas'
```

## Configuração

### Variáveis de Ambiente
```bash
# Porta do serviço de IA (padrão: 5001)
AI_PORT=5001

# Modo debug (padrão: false)
AI_DEBUG=false

# URL do serviço de IA (Node.js)
AI_SERVICE_URL=http://localhost:5001
```

### Configuração do Tesseract (Windows)
Se o Tesseract não estiver no PATH, editar `ai-service/ocr_service.py`:

```python
pytesseract.pytesseract.tesseract_cmd = r'C:\Program Files\Tesseract-OCR\tesseract.exe'
```

## Troubleshooting

### "Serviço de IA não disponível"
- Verificar se Python está em execução na porta 5001
- Verificar logs do serviço Python

### Erros de OCR
- Verificar instalação do Tesseract
- Verificar se idioma português está instalado

### Modelos não treinados
- Os modelos são treinados automaticamente com dados históricos
- Mínimo de 10 faturas para treinar modelo de atrasos
- Mínimo de 6 meses de dados para previsão de fluxo

## Performance

- **Tempo de resposta OCR:** 1-3 segundos
- **Tempo de análise de faturas:** < 1 segundo
- **Memória utilizada:** ~200MB (Python)
- **CPU:** Baixo consumo em idle, pico durante OCR

## Segurança

- Dados sensíveis não são armazenados no serviço de IA
- Comunicação via HTTP local (não exposto externamente)
- Validação de licença em todos os endpoints de IA

## Suporte

Em caso de dúvidas ou problemas:
- **Email:** maike.lopes.7@gmail.com
- **Telefone:** 964689412

## Changelog

### v1.0.0 (2024)
- Lançamento inicial do módulo de IA
- Assistente virtual
- Análise de faturas
- OCR básico
- Previsão de fluxo de caixa

---

**Nota:** Este módulo foi desenvolvido para funcionar offline, sem dependência de serviços cloud.
