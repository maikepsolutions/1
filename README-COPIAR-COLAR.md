# Meu Super Pro - IA - Instruções Copiar e Colar

## ⚡ Método Rápido (Automático)

1. **Copia a pasta `modulo-ia` para a pasta do teu projeto**

2. **Executa o instalador:**
   ```
   INSTALAR-IA-AUTOMATICO.bat
   ```

3. **Instala as dependências Python:**
   ```bash
   cd ai-service
   pip install -r requirements.txt
   ```

4. **Inicia os serviços:**
   ```bash
   # Terminal 1 - IA
   python ai-service/app.py
   
   # Terminal 2 - Servidor
   npm run server
   
   # Terminal 3 - Frontend
   npm run dev
   ```

---

## 📋 Método Manual (Copiar e Colar)

### Passo 1: Instalar axios
```bash
npm install axios
```

### Passo 2: Copiar ficheiros Python
Copia tudo da pasta `ai-service/` para `ai-service/` no teu projeto.

### Passo 3: Copiar componentes React
Copia estes ficheiros para `src/components/`:
- `AssistenteIA.tsx`
- `OCRUpload.tsx`
- `tabs/RelatoriosIATab.tsx`

### Passo 4: Copiar rotas do servidor
Copia `server/routes-ia.js` para `server/routes-ia.js`

### Passo 5: Atualizar server/index.js
**Adiciona no topo (com os outros imports):**
```javascript
const axios = require('axios');
```

**Adiciona nas licenças (depois de 'pro'):**
```javascript
'intermedio-ia': { nome: 'Intermedio IA', dias: 180, modulos: ['faturas', 'pagamentos', 'notas-credito', 'fornecedores', 'ia-basica'] },
'pro-ia': { nome: 'PRO IA', dias: 365, modulos: ['faturas', 'pagamentos', 'notas-credito', 'fornecedores', 'relatorios', 'banco-horas', 'ia-completa', 'ocr', 'assistente'] },
```

**Adiciona no final, antes de `iniciarServidor()`:**
```javascript
require('./routes-ia')(app, pool, dbConnected);
```

### Passo 6: Atualizar Dashboard.tsx
**Adiciona imports:**
```typescript
import RelatoriosIATab from './tabs/RelatoriosIATab';
import AssistenteIA from '../AssistenteIA';
```

**Adiciona ao tipo TabType:**
```typescript
| 'relatorios-ia'
```

**Adiciona função temAcessoIA():**
```typescript
const temAcessoIA = (): boolean => {
  if (utilizador.is_admin) return true;
  if (!licencaStatus || !licencaStatus.valida) return false;
  return licencaStatus.tipo === 'intermedio-ia' || 
         licencaStatus.tipo === 'pro-ia' ||
         licencaStatus.tipo === 'pro';
};
```

**Adiciona case em isTabPermitida():**
```typescript
case 'relatorios-ia':
  return temAcessoIA();
```

**Adiciona case em renderTab():**
```typescript
case 'relatorios-ia':
  return <RelatoriosIATab />;
```

**Adiciona botão na navegação:**
```typescript
{temAcessoIA() && (
  <button
    onClick={() => setActiveTab('relatorios-ia')}
    style={activeTab === 'relatorios-ia' ? styles.navButtonActive : styles.navButton}
  >
    🤖 Relatorios IA
  </button>
)}
```

**Adiciona AssistenteIA no final:**
```typescript
{temAcessoIA() && <AssistenteIA utilizador={utilizador} />}
```

---

## ✅ Verificação

Depois de instalar, verifica:

1. **Health check IA:** `http://localhost:5001/health`
2. **Status IA:** `http://localhost:3001/api/ia/status`
3. **Nova aba "Relatórios IA"** no dashboard
4. **Assistente 🤖** no canto inferior direito

---

## 🆘 Suporte

Email: maike.lopes.7@gmail.com
Telefone: 964689412
