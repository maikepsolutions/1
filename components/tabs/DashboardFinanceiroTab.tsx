import React, { useEffect, useState, memo } from "react"

const API_BASE = "http://localhost:3001/api"

const COLORS = {
  primary: "#667eea",
  success: "#27ae60",
  warning: "#f39c12",
  danger: "#e74c3c",
  info: "#3498db"
}

interface DashboardData {
  totalFaturas:number
  valorTotalFaturado:number
  totalFaturasPagar:number
  totalPagoMes:number
  fornecedoresAtivos:number
  taxaPagamento:number
  topFornecedores:{nome:string,valor:number}[]
  distribuicaoEstado:{pago:number,pendente:number}
  faturasPorMes:{mes:string,pago:number,pendente:number}[]
}

export default function DashboardFinanceiroTab(){

  const [data,setData]=useState<DashboardData|null>(null)
  const [loading,setLoading]=useState(true)

  useEffect(()=>{
    carregar()
  },[])

  async function carregar(){

    try{

      const [faturasRes,fornRes]=await Promise.all([
        fetch(`${API_BASE}/faturas`),
        fetch(`${API_BASE}/fornecedores`)
      ])

      const faturas=await faturasRes.json()
      const fornecedores=await fornRes.json()

      processar(faturas,fornecedores)

    }catch(err){
      console.error(err)
    }

    setLoading(false)
  }

  function processar(faturas:any[],fornecedores:any[]){

    const hoje=new Date()
    const inicioMes=new Date(hoje.getFullYear(),hoje.getMonth(),1)

    const totalFaturas=faturas.length

    const valorTotalFaturado=
      faturas.reduce((a,f)=>a+Number(f.valor||0),0)

    const pendentes=faturas.filter(f=>!f.pago)

    const totalFaturasPagar=pendentes.length

    const totalPagoMes=
      faturas
      .filter(f=>f.pago && new Date(f.data_pagamento)>=inicioMes)
      .reduce((a,f)=>a+Number(f.valor||0),0)

    const pago=
      faturas.filter(f=>f.pago)
      .reduce((a,f)=>a+Number(f.valor||0),0)

    const pendente=
      faturas.filter(f=>!f.pago)
      .reduce((a,f)=>a+Number(f.valor||0),0)

    const taxaPagamento=
      totalFaturas===0?0:(pago/valorTotalFaturado)*100

    const map=new Map<string,number>()

    faturas.forEach(f=>{
      const atual=map.get(f.fornecedor_nome)||0
      map.set(f.fornecedor_nome,atual+Number(f.valor||0))
    })

    const topFornecedores=
      Array.from(map.entries())
      .map(([nome,valor])=>({nome,valor}))
      .sort((a,b)=>b.valor-a.valor)
      .slice(0,5)

    const meses:any[]=[]

    for(let i=5;i>=0;i--){

      const mesData=new Date(hoje.getFullYear(),hoje.getMonth()-i,1)

      const mesNome=mesData.toLocaleDateString("pt-PT",{month:"short"})

      const lista=faturas.filter(f=>{
        const d=new Date(f.data_emissao)
        return d.getMonth()===mesData.getMonth() &&
               d.getFullYear()===mesData.getFullYear()
      })

      const pagoMes=
        lista.filter(f=>f.pago)
        .reduce((a,f)=>a+Number(f.valor||0),0)

      const totalMes=
        lista.reduce((a,f)=>a+Number(f.valor||0),0)

      meses.push({
        mes:mesNome,
        pago:pagoMes,
        pendente:totalMes-pagoMes
      })
    }

    setData({
      totalFaturas,
      valorTotalFaturado,
      totalFaturasPagar,
      totalPagoMes,
      fornecedoresAtivos:fornecedores.length,
      taxaPagamento,
      topFornecedores,
      distribuicaoEstado:{pago,pendente},
      faturasPorMes:meses
    })
  }

  if(loading) return <div style={styles.loading}>A carregar...</div>

  if(!data) return <div>Erro ao carregar</div>

  return(
    <div style={styles.container}>

      <h2 style={styles.title}>Dashboard Financeiro</h2>

      <div style={styles.kpiGrid}>

        <KPI label="Faturas" value={data.totalFaturas} icon="📄"/>
        <KPI label="Total Faturado" value={format(data.valorTotalFaturado)} icon="💰"/>
        <KPI label="Por Pagar" value={data.totalFaturasPagar} icon="⚠️"/>
        <KPI label="Pago este mês" value={format(data.totalPagoMes)} icon="💵"/>
        <KPI label="Fornecedores" value={data.fornecedoresAtivos} icon="🏢"/>
        <KPI label="Taxa Pagamento" value={data.taxaPagamento.toFixed(1)+"%"} icon="📊"/>

      </div>

      <div style={styles.grid}>

        <Card title="Top Fornecedores">
          <BarChart data={data.topFornecedores}/>
        </Card>

        <Card title="Distribuição">
          <PieChart data={data.distribuicaoEstado}/>
        </Card>

        <Card title="Evolução">
          <LineChart data={data.faturasPorMes}/>
        </Card>

      </div>

    </div>
  )
}

function format(v:number){

  return new Intl.NumberFormat("pt-PT",{
    style:"currency",
    currency:"EUR"
  }).format(v)
}

const KPI=memo(({label,value,icon}:any)=>(
  <div style={styles.kpi}>
    <div style={styles.kpiIcon}>{icon}</div>
    <div>
      <div style={styles.kpiValue}>{value}</div>
      <div style={styles.kpiLabel}>{label}</div>
    </div>
  </div>
))

const Card=({title,children}:any)=>(
  <div style={styles.card}>
    <h3>{title}</h3>
    {children}
  </div>
)

const BarChart=memo(({data}:any)=>{

  if(!data.length) return <div>Sem dados</div>

  const max=Math.max(...data.map((d:any)=>d.valor))

  return(
    <div>
      {data.map((d:any,i:number)=>(
        <div key={i} style={styles.barRow}>
          <span>{d.nome}</span>
          <div style={styles.barBg}>
            <div
              style={{
                ...styles.barFill,
                width:`${(d.valor/max)*100}%`
              }}
            />
          </div>
        </div>
      ))}
    </div>
  )
})

const PieChart=memo(({data}:any)=>{

  const total=data.pago+data.pendente

  if(total===0) return <div>Sem dados</div>

  const pago=(data.pago/total)*100

  return(
    <div>
      Pago {pago.toFixed(1)}%
      <br/>
      Pendente {(100-pago).toFixed(1)}%
    </div>
  )
})

const LineChart=memo(({data}:any)=>(
  <div>
    {data.map((d:any,i:number)=>(
      <div key={i}>
        {d.mes} — pago {d.pago} / pendente {d.pendente}
      </div>
    ))}
  </div>
))

const styles:any={

container:{padding:20},

title:{color:"white",marginBottom:20},

loading:{padding:40,textAlign:"center"},

kpiGrid:{
display:"grid",
gridTemplateColumns:"repeat(auto-fit,minmax(160px,1fr))",
gap:12,
marginBottom:20
},

kpi:{
background:"white",
borderRadius:10,
padding:15,
display:"flex",
gap:10,
alignItems:"center"
},

kpiIcon:{fontSize:24},

kpiValue:{fontWeight:700,fontSize:18},

kpiLabel:{fontSize:12,color:"#666"},

grid:{
display:"grid",
gridTemplateColumns:"repeat(auto-fit,minmax(300px,1fr))",
gap:20
},

card:{
background:"white",
borderRadius:10,
padding:20
},

barRow:{marginBottom:10},

barBg:{
height:10,
background:"#eee",
borderRadius:5
},

barFill:{
height:10,
background:"#667eea",
borderRadius:5
}

}