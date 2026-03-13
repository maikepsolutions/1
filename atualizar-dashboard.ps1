# Script para atualizar Dashboard.tsx com IA
$dashboardPath = "src/components/Dashboard.tsx"

if (-not (Test-Path $dashboardPath)) {
    Write-Host "ERRO: Dashboard.tsx nao encontrado em $dashboardPath" -ForegroundColor Red
    exit 1
}

$content = Get-Content $dashboardPath -Raw

# Verificar se ja tem IA
if ($content -contains "RelatoriosIATab" -or $content -contains "AssistenteIA") {
    Write-Host "Dashboard.tsx ja tem IA integrada!" -ForegroundColor Green
    exit 0
}

# Adicionar imports
$imports = @"
import RelatoriosIATab from './tabs/RelatoriosIATab';
import AssistenteIA from '../AssistenteIA';
"@

$content = $content -replace "(import DashboardFinanceiroTab from './tabs/DashboardFinanceiroTab';)", "`$1`n$imports"

# Atualizar tipo TabType
$content = $content -replace "type TabType = 'dashboard' \| 'faturas' \| 'fornecedores' \| 'notas-credito' \| 'relatorios' \| 'certificados' \| 'funcionarios' \| 'configuracoes' \| 'pagamentos' \| 'banco-horas';", "type TabType = 'dashboard' | 'faturas' | 'fornecedores' | 'notas-credito' | 'relatorios' | 'certificados' | 'funcionarios' | 'configuracoes' | 'pagamentos' | 'banco-horas' | 'relatorios-ia';"

# Adicionar estados de IA apos modulosPermitidos
$iaStates = @"
  // Estados para IA
  const [alertasIA, setAlertasIA] = useState<any[]>([]);
  const [iaDisponivel, setIaDisponivel] = useState(false);
"@

$content = $content -replace "(const \[modulosPermitidos, setModulosPermitidos\] = useState<string\[\]>\(\);)", "`$1`n$iaStates"

# Adicionar useEffect para IA
$iaEffect = @"

  // Verificar alertas da IA
  useEffect(() => {
    if (temAcessoIA()) {
      checkIAStatus();
      gerarAlertasIA();
    }
  }, [licencaStatus]);
"@

$content = $content -replace "(// Verificar faturas a vencer`r?`n  useEffect\(\(\) => \{`r?`n    checkFaturas\(\);`r?`n  \}, \[\]\);)", "`$1$iaEffect"

# Adicionar funcoes de IA
$iaFunctions = @"

  // Verificar status do servico de IA
  const checkIAStatus = async () => {
    try {
      const response = await fetch(`\${API_BASE}/ia/status`);
      const data = await response.json();
      setIaDisponivel(data.disponivel);
    } catch {
      setIaDisponivel(false);
    }
  };

  // Gerar alertas da IA
  const gerarAlertasIA = async () => {
    try {
      const [faturasRes, fornecedoresRes] = await Promise.all([
        fetch(`\${API_BASE}/faturas`),
        fetch(`\${API_BASE}/fornecedores`)
      ]);
      
      const faturas = await faturasRes.json();
      const fornecedores = await fornecedoresRes.json();
      
      const histResponse = await fetch(`\${API_BASE}/ia/dados/faturas-historico`);
      const histData = await histResponse.json();
      
      const response = await fetch(`\${API_BASE}/ia/alertas/gerar`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          faturas,
          fornecedores,
          historico: histData.historico
        })
      });
      
      const data = await response.json();
      if (data.sucesso) {
        setAlertasIA(data.alertas || []);
      }
    } catch (err) {
      console.error('Erro ao gerar alertas IA:', err);
    }
  };
"@

$content = $content -replace "(const checkFaturas = async \(\) => \{)", "$iaFunctions`n`$1"

# Adicionar temAcessoIA
$iaAccess = @"

  // Verificar se tem acesso a funcionalidades de IA
  const temAcessoIA = (): boolean => {
    if (utilizador.is_admin) return true;
    if (!licencaStatus || !licencaStatus.valida) return false;
    return licencaStatus.tipo === 'intermedio-ia' || 
           licencaStatus.tipo === 'pro-ia' ||
           licencaStatus.tipo === 'pro';
  };
"@

$content = $content -replace "(// Verificar se tem acesso ao dashboard financeiro)", "$iaAccess`n`n`$1"

# Atualizar isTabPermitida para incluir relatorios-ia
$content = $content -replace "(case 'banco-horas':`r?`n        return moduloPermitido\('banco-horas'\);)", "`$1`n      case 'relatorios-ia':`n        return temAcessoIA();"

# Atualizar renderTab
$content = $content -replace "(case 'banco-horas':`r?`n        return <BancoHorasTab />;)", "`$1`n      case 'relatorios-ia':`n        return <RelatoriosIATab />;"

# Atualizar getLicencaIndicator para licencas IA
$content = $content -replace "(if \(licencaStatus.estado === 'prestes_expirar'\) \{`r?`n      return \{ cor: '#f39c12', texto: `\$\{`\{`\}Expira em `\$\{licencaStatus.diasRestantes`\}d`\}, bg: '#fff3cd' \};`r?`n    \})", "`$1`n    // Indicador especial para licencas com IA`n    if (licencaStatus.tipo === 'intermedio-ia' || licencaStatus.tipo === 'pro-ia') {`n      return { cor: '#9b59b6', texto: `🤖 `\${licencaStatus.nome}`, bg: '#e8daef' };`n    }"

# Adicionar indicador de IA no header
$content = $content -replace "(<div style=\{styles.dbStatus\}>", "{iaDisponivel && temAcessoIA() && (`n            <div style={styles.iaIndicator} title="IA Ativa">`n              🤖 IA`n            </div>`n          )}`n`n          <div style={styles.dbStatus}>"

# Adicionar alertas IA
$content = $content -replace "(</div>`r?`n      \)}`r?`n`r?`n      \{/_\* Navigation)