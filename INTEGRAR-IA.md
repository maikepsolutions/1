# Meu Super Pro - Integração do Módulo de IA

Este documento explica como integrar o módulo de IA no projeto existente.

## Ficheiros Criados

### Backend (Node.js)
- `server/routes-ia.js` - Novos endpoints de IA

### Frontend (React)
- `src/components/tabs/RelatoriosIATab.tsx` - Aba de relatórios IA
- `src/components/AssistenteIA.tsx` - Assistente virtual
- `src/components/OCRUpload.tsx` - Upload de faturas com OCR

### Python AI Service
- `ai-service/app.py` - Serviço principal Flask
- `ai-service/ai_service.py` - Modelos de ML
- `ai-service/ocr_service.py` - Serviço OCR
- `ai-service/requirements.txt` - Dependências Python

## Passos de Integração

### 1. Instalar Dependências Node.js

No diretório principal do projeto:

```bash
npm install axios
```

### 2. Integrar Rotas de IA no Servidor

Editar `server/index.js` e adicionar no **final do ficheiro**, antes de `iniciarServidor()`:

```javascript
// ==================== ROTAS DE IA ====================
// Carregar rotas de IA (novo módulo)
try {
  require('./routes-ia')(app, pool, dbConnected);
  console.log('✅ Rotas de IA carregadas');
} catch (e) {
  console.warn('⚠️ Rotas de IA não carregadas:', e.message);
}
```

### 3. Atualizar Dashboard.tsx

Editar `src/components/Dashboard.tsx`:

#### 3.1 Adicionar import no topo:
```typescript
import RelatoriosIATab from './tabs/RelatoriosIATab';
import AssistenteIA from '../AssistenteIA';
```

#### 3.2 Adicionar novo tipo de tab:
```typescript
type TabType = 'dashboard' | 'faturas' | 'fornecedores' | 'notas-credito' | 
               'relatorios' | 'certificados' | 'funcionarios' | 
               'configuracoes' | 'pagamentos' | 'banco-horas' | 'relatorios-ia';
```

#### 3.3 Adicionar função de verificação de módulo IA:
```typescript
// Verificar se tem acesso a funcionalidades de IA
const temAcessoIA = (): boolean => {
  if (utilizador.is_admin) return true;
  if (!licencaStatus || !licencaStatus.valida) return false;
  return licencaStatus.tipo === 'intermedio-ia' || 
         licencaStatus.tipo === 'pro-ia' ||
         licencaStatus.tipo === 'pro';
};
```

#### 3.4 Adicionar nova tab na navegação (depois de 'relatorios'):
```typescript
{temAcessoIA() && (
  <button
    onClick={() => setActiveTab('relatorios-ia')}
    style={activeTab === 'relatorios-ia' ? styles.navButtonActive : styles.navButton}
  >
    🤖 Relatórios IA
  </button>
)}
```

#### 3.5 Adicionar case no renderTab():
```typescript
case 'relatorios-ia':
  return <RelatoriosIATab />;
```

#### 3.6 Adicionar componente AssistenteIA no final do return (antes de fechar </div>):
```typescript
{temAcessoIA() && <AssistenteIA utilizador={utilizador} />}
```

### 4. Atualizar Sistema de Licenças

Editar `server/index.js` e adicionar as novas licenças na configuração:

```javascript
const LICENCAS_CONFIG = {
  // ... licenças existentes ...
  
  'intermedio-ia': {
    nome: 'Intermédio IA',
    dias: 180,
    modulos: ['faturas', 'pagamentos', 'notas-credito', 'fornecedores', 'ia-basica']
  },
  'pro-ia': {
    nome: 'PRO IA',
    dias: 365,
    modulos: ['faturas', 'pagamentos', 'notas-credito', 'fornecedores', 
              'relatorios', 'banco-horas', 'ia-completa', 'ocr', 'assistente']
  }
};
```

### 5. Adicionar Botão OCR no FaturasTab

Editar `src/components/tabs/FaturasTab.tsx`:

#### 5.1 Adicionar import:
```typescript
import OCRUpload from '../OCRUpload';
```

#### 5.2 Adicionar estado:
```typescript
const [showOCR, setShowOCR] = useState(false);
```

#### 5.3 Adicionar botão no header (se tiver licença PRO IA):
```typescript
<button onClick={() => setShowOCR(true)} style={styles.ocrButton}>
  📄 Ler Fatura (OCR)
</button>
```

#### 5.4 Adicionar componente OCR condicional:
```typescript
{showOCR && (
  <OCRUpload
    onDadosExtraidos={(dados) => {
      // Preencher formulário com dados extraídos
      setNovaFatura({
        ...novaFatura,
        numeroFatura: dados.numero_fatura || '',
        valor: dados.valor_total?.toString() || '',
        dataEmissao: dados.data || ''
      });
      setShowOCR(false);
    }}
    onCancelar={() => setShowOCR(false)}
  />
)}
```

### 6. Iniciar Serviço de IA

```bash
# Terminal 1: Servidor Node.js
npm run server

# Terminal 2: Serviço Python de IA
cd ai-service
python app.py

# Terminal 3: Frontend
npm run dev
```

## Funcionalidades por Licença

### Intermédio IA (6 meses)
- ✅ Análise inteligente de faturas
- ✅ Previsão de atrasos
- ✅ Deteção de anomalias
- ✅ Alertas inteligentes
- ✅ Classificação de fornecedores
- ✅ Sugestões de pagamento
- ✅ Relatórios IA

### PRO IA (1 ano)
Todas as funcionalidades do Intermédio IA, mais:
- ✅ OCR de faturas (PDF/imagem)
- ✅ Assistente virtual completo
- ✅ Relatórios gerados por IA
- ✅ Análise avançada de banco de horas
- ✅ Deteção de erros contabilísticos
- ✅ Previsão de fluxo de caixa
- ✅ Sistema antifraude

## Testar Instalação

1. Verificar health check da IA:
   ```
   GET http://localhost:5001/health
   ```

2. Testar OCR:
   ```
   POST http://localhost:3001/api/ia/ocr/processar
   Body: { "texto": "Fatura exemplo..." }
   ```

3. Testar análise de faturas:
   ```
   POST http://localhost:3001/api/ia/analisar-faturas
   Body: { "faturas": [...], "historico": {...} }
   ```

## Resolução de Problemas

### "Cannot find module 'axios'"
```bash
npm install axios
```

### "Serviço de IA não disponível"
- Verificar se Python está em execução na porta 5001
- Verificar logs do serviço Python

### Erros de OCR
- Verificar instalação do Tesseract
- Configurar caminho no `ocr_service.py` se necessário

## Suporte

Em caso de dúvidas:
- Email: maike.lopes.7@gmail.com
- Telefone: 964689412
