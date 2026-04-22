import { useState } from "react";

const STEPS = [
  { id: 1, label: "Identificação", icon: "🏢" },
  { id: 2, label: "Documentos", icon: "📄" },
  { id: 3, label: "Sócios", icon: "👥" },
  { id: 4, label: "Financeiro", icon: "💰" },
  { id: 5, label: "Compliance", icon: "✅" },
  { id: 6, label: "Contrato", icon: "📝" },
];

const specData = {
  1: {
    title: "Identificação da Empresa",
    objetivo: "Coletar os dados cadastrais básicos da pessoa jurídica para identificação no sistema.",
    campos: [
      { campo: "CNPJ", tipo: "Input mascarado (##.###.###/####-##)", obrigatorio: true, validacao: "Algoritmo de dígito verificador + consulta Receita Federal" },
      { campo: "Razão Social", tipo: "Texto livre", obrigatorio: true, validacao: "Mín. 3 caracteres, preenchido automaticamente via API Receita" },
      { campo: "Nome Fantasia", tipo: "Texto livre", obrigatorio: false, validacao: "Opcional" },
      { campo: "Data de Constituição", tipo: "Date picker", obrigatorio: true, validacao: "Não pode ser futura; empresa deve ter ≥ 6 meses" },
      { campo: "CNAE Principal", tipo: "Select buscável", obrigatorio: true, validacao: "Código e descrição, preenchido via API Receita" },
      { campo: "Natureza Jurídica", tipo: "Readonly", obrigatorio: true, validacao: "Deve ser 206-2 (Sociedade Empresária Limitada)" },
      { campo: "Regime Tributário", tipo: "Readonly", obrigatorio: true, validacao: "Deve ser Simples Nacional (confirmado via API Simples)" },
      { campo: "Porte da Empresa", tipo: "Readonly / Select", obrigatorio: true, validacao: "ME (até R$360k/ano) ou EPP (até R$4,8M/ano)" },
      { campo: "Situação Cadastral", tipo: "Readonly", obrigatorio: true, validacao: "Deve estar ATIVA na Receita Federal" },
    ],
    integracoes: ["API Receita Federal (CNPJ)", "API Simples Nacional (PGMEI/SIMEI)", "Validação de CNAE permitido (whitelist de setores)"],
    regras: [
      "Ao digitar o CNPJ, disparar consulta automática à Receita Federal e preencher campos automaticamente.",
      "Bloquear prosseguimento se situação cadastral for diferente de ATIVA.",
      "Bloquear se regime tributário não for Simples Nacional.",
      "Bloquear se natureza jurídica não for LTDA (206-2).",
      "Exibir alerta se o CNAE principal pertencer a setores restritos (financeiro, armamento, jogos).",
    ],
  },
  2: {
    title: "Documentos da Empresa",
    objetivo: "Coletar e validar os documentos obrigatórios da PJ para análise de compliance e KYC.",
    campos: [
      { campo: "Contrato Social / Última Alteração", tipo: "Upload PDF (máx. 10MB)", obrigatorio: true, validacao: "OCR + verificação de assinaturas e data" },
      { campo: "Comprovante de Endereço PJ", tipo: "Upload PDF/Imagem (máx. 5MB)", obrigatorio: true, validacao: "Data máx. 90 dias. Tipos: conta de luz, telefone, água, aluguel" },
      { campo: "Cartão CNPJ", tipo: "Upload ou geração automática", obrigatorio: true, validacao: "Emitido há no máximo 30 dias" },
      { campo: "Certidão Negativa de Débitos Federais", tipo: "Upload PDF", obrigatorio: true, validacao: "Válida (data de emissão + prazo de validade do documento)" },
      { campo: "Certidão Negativa Municipal", tipo: "Upload PDF", obrigatorio: false, validacao: "Recomendado; obrigatório se faturamento > R$1,2M/ano" },
      { campo: "Declaração de Faturamento Anual", tipo: "Upload ou preenchimento no formulário", obrigatorio: true, validacao: "Assinada por sócio administrador; consistente com porte declarado" },
      { campo: "Declaração de Beneficiário Final", tipo: "Formulário + assinatura digital", obrigatorio: true, validacao: "Obrigatório por BACEN / COAF. Identifica quem detém > 25% do capital" },
    ],
    integracoes: ["OCR para extração de dados de documentos", "Validação de certidões via APIs públicas (Receita, TCU)", "Serviço de armazenamento criptografado (S3 ou equivalente)"],
    regras: [
      "Todos os uploads devem ser armazenados criptografados (AES-256).",
      "OCR deve extrair CNPJ do Contrato Social e cruzar com o informado.",
      "Certidão Negativa vencida bloqueia prosseguimento.",
      "Documentos com resolução abaixo de 72dpi devem ser rejeitados com mensagem de reenvio.",
      "Gerar checklist visual de status de cada documento (Pendente / Em análise / Aprovado / Rejeitado).",
    ],
  },
  3: {
    title: "Cadastro de Sócios",
    objetivo: "Identificar e qualificar todos os sócios da empresa, realizando KYC individual de cada um.",
    campos: [
      { campo: "CPF do Sócio", tipo: "Input mascarado (###.###.###-##)", obrigatorio: true, validacao: "Dígito verificador + consulta situação na Receita" },
      { campo: "Nome Completo", tipo: "Texto", obrigatorio: true, validacao: "Cruzado com Receita Federal via CPF" },
      { campo: "Data de Nascimento", tipo: "Date picker", obrigatorio: true, validacao: "Sócio deve ser maior de 18 anos" },
      { campo: "Qualificação", tipo: "Select (Administrador / Sócio / Sócio-Administrador)", obrigatorio: true, validacao: "Pelo menos um sócio deve ser Administrador" },
      { campo: "Percentual de Participação", tipo: "Número decimal (%)", obrigatorio: true, validacao: "Soma deve ser exatamente 100%" },
      { campo: "PEP (Pessoa Exposta Politicamente)", tipo: "Checkbox + campos condicionais", obrigatorio: true, validacao: "Se PEP, acionar fluxo de due diligence reforçada" },
      { campo: "Documento de Identidade (RG/CNH)", tipo: "Upload frente e verso", obrigatorio: true, validacao: "OCR + liveness check (biometria facial)" },
      { campo: "Selfie / Prova de vida", tipo: "Captura via câmera ou upload", obrigatorio: true, validacao: "Comparação facial com documento via IA" },
      { campo: "Comprovante de Endereço Pessoal", tipo: "Upload (máx. 90 dias)", obrigatorio: true, validacao: "Por sócio com participação ≥ 25%" },
    ],
    integracoes: ["Biometria facial / Liveness Detection", "Consulta CPF Receita Federal", "Listas restritivas: OFAC, CSNU, PEP nacional", "Serasa/SPC para análise de crédito dos sócios"],
    regras: [
      "Fluxo repetido para cada sócio (lista dinâmica: adicionar / remover sócios).",
      "Soma dos percentuais deve ser validada em tempo real e fechar exatamente 100%.",
      "Sócios com participação ≥ 25% são tratados como Beneficiários Finais (COAF).",
      "Sócios PEP devem passar por aprovação manual antes de prosseguir.",
      "Comparação facial com score mínimo configurável (ex.: 85% de similaridade).",
    ],
  },
  4: {
    title: "Perfil Financeiro",
    objetivo: "Avaliar o perfil de risco financeiro da empresa e definir limites operacionais.",
    campos: [
      { campo: "Faturamento Bruto Anual (último exercício)", tipo: "Moeda (R$)", obrigatorio: true, validacao: "Deve ser consistente com porte (ME/EPP)" },
      { campo: "Faturamento Médio Mensal", tipo: "Moeda (calculado automaticamente)", obrigatorio: true, validacao: "Faturamento anual / 12" },
      { campo: "Volume Esperado de Operações/mês", tipo: "Moeda (R$)", obrigatorio: true, validacao: "Não pode exceder 3x o faturamento médio mensal" },
      { campo: "Origem dos Recursos", tipo: "Select múltiplo + texto livre", obrigatorio: true, validacao: "Prestação de serviços, venda de produtos, investimentos, etc." },
      { campo: "Banco Principal (conta PJ)", tipo: "Select + agência + conta", obrigatorio: true, validacao: "Banco regulado pelo BACEN; conta deve estar em nome da PJ" },
      { campo: "Finalidade da Conta na Psagot", tipo: "Select múltiplo", obrigatorio: true, validacao: "Investimentos, câmbio, gestão de caixa, outros" },
      { campo: "Declaração de IR (Simples Nacional - DEFIS)", tipo: "Upload PDF", obrigatorio: true, validacao: "Última declaração entregue. Cruzar faturamento declarado." },
    ],
    integracoes: ["Open Finance (se autorizado pelo cliente)", "Consulta PGFN (dívida ativa)", "Motor de risco interno (score de risco PJ)"],
    regras: [
      "Motor de score deve classificar empresa em Baixo / Médio / Alto risco.",
      "Alto risco redireciona para fila de aprovação manual por compliance.",
      "Volume esperado inconsistente com faturamento gera alerta e campo obrigatório de justificativa.",
      "Empresas com dívida ativa na PGFN não podem prosseguir sem análise de compliance.",
    ],
  },
  5: {
    title: "Compliance & KYC Final",
    objetivo: "Executar as verificações finais de conformidade regulatória antes da aprovação da conta.",
    campos: [
      { campo: "Termos e Política de Privacidade", tipo: "Checkbox com link para documento", obrigatorio: true, validacao: "Aceite explícito obrigatório" },
      { campo: "Política de Prevenção à Lavagem de Dinheiro (PLD)", tipo: "Checkbox + assinatura digital", obrigatorio: true, validacao: "Aceite + assinatura do sócio administrador" },
      { campo: "Declaração de Veracidade das Informações", tipo: "Checkbox + assinatura digital", obrigatorio: true, validacao: "Responsabilidade civil e penal declarada" },
      { campo: "Autorização para Consulta de Dados", tipo: "Checkbox", obrigatorio: true, validacao: "SCR/BACEN, bureaus de crédito, listas restritivas" },
      { campo: "Consentimento LGPD", tipo: "Checkbox granular", obrigatorio: true, validacao: "Por finalidade: análise de crédito, marketing, parceiros" },
    ],
    integracoes: [
      "COAF (monitoramento contínuo após onboarding)",
      "Listas: OFAC SDN, ONU, PEP nacional (Transparência Brasil)",
      "SCR BACEN (com autorização do cliente)",
      "Serasa Experian PJ",
      "Assinatura digital ICP-Brasil ou equivalente (DocuSign, D4Sign)",
    ],
    regras: [
      "Screening automático em listas OFAC, ONU e COAF para CNPJ e todos os CPFs dos sócios.",
      "Match em lista restritiva = bloqueio imediato + alerta para equipe de compliance.",
      "Assinaturas digitais devem ter validade jurídica (MP 2.200-2/2001).",
      "Log imutável de auditoria de todos os aceites (timestamp, IP, user-agent).",
      "Configurar monitoramento contínuo: re-screening mensal após aprovação.",
    ],
  },
  6: {
    title: "Contrato & Abertura de Conta",
    objetivo: "Formalizar a relação contratual e provisionar a conta no sistema da Psagot.",
    campos: [
      { campo: "Revisão do Resumo Cadastral", tipo: "Tela de revisão (read-only)", obrigatorio: true, validacao: "Exibir todos os dados coletados para confirmação final" },
      { campo: "Contrato de Prestação de Serviços", tipo: "PDF gerado dinamicamente + assinatura digital", obrigatorio: true, validacao: "Gerado com dados do cliente; assinatura do sócio administrador via ICP-Brasil" },
      { campo: "Escolha do Plano / Produto", tipo: "Select de produtos disponíveis", obrigatorio: true, validacao: "Produtos compatíveis com perfil financeiro e de risco" },
      { campo: "Dados Bancários para Vínculo (PIX/TED)", tipo: "CNPJ + banco + agência + conta", obrigatorio: true, validacao: "Conta deve estar em nome da PJ (validação via DICT/PIX)" },
    ],
    integracoes: [
      "Gerador de contratos (template engine)",
      "Assinatura digital (D4Sign / DocuSign / Clicksign)",
      "DICT (Diretório de Identificadores de Contas Transacionais) para validação de chave PIX",
      "Core bancário / sistema de contas da Psagot (provisionamento automático)",
      "E-mail / SMS transacional (boas-vindas + credenciais)",
    ],
    regras: [
      "Contrato deve ser gerado em PDF/A (arquivamento de longo prazo).",
      "Após assinatura, enviar cópia ao e-mail do sócio administrador automaticamente.",
      "Provisionamento da conta deve ocorrer em até 1 hora útil após aprovação.",
      "Enviar e-mail/SMS de boas-vindas com dados de acesso e próximos passos.",
      "SLA de análise manual (se necessária): 2 dias úteis com notificação de status.",
      "Em caso de reprovação, enviar comunicado com motivo e possibilidade de recurso.",
    ],
  },
};

const STATUS_COLORS = {
  "Deve ser ATIVA": "text-green-400",
  Obrigatório: "text-amber-400",
  true: "text-green-400",
  false: "text-slate-400",
};

export default function App() {
  const [activeStep, setActiveStep] = useState(1);
  const step = specData[activeStep];

  return (
    <div style={{ fontFamily: "'IBM Plex Mono', monospace", background: "#0a0e1a", minHeight: "100vh", color: "#e2e8f0" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@300;400;500;600&family=Syne:wght@600;700;800&display=swap');
        ::-webkit-scrollbar { width: 4px; }
        ::-webkit-scrollbar-track { background: #0a0e1a; }
        ::-webkit-scrollbar-thumb { background: #2a4a8a; border-radius: 2px; }
        .step-btn { transition: all 0.2s; border: 1px solid #1e3a6e; }
        .step-btn:hover { border-color: #3b82f6; background: #0f172a; }
        .step-btn.active { border-color: #3b82f6; background: #0f1f3d; box-shadow: 0 0 20px rgba(59,130,246,0.15); }
        .tag { display: inline-block; background: #0f1f3d; border: 1px solid #1e3a6e; border-radius: 3px; padding: 2px 8px; font-size: 11px; color: #60a5fa; }
        .rule-item::before { content: "→"; color: #3b82f6; margin-right: 8px; }
        .table-row:nth-child(even) { background: rgba(30,58,110,0.15); }
        .section-header { letter-spacing: 0.15em; font-size: 10px; color: #475569; text-transform: uppercase; margin-bottom: 12px; }
        .badge-required { background: rgba(251,191,36,0.1); color: #fbbf24; border: 1px solid rgba(251,191,36,0.3); padding: 1px 6px; border-radius: 2px; font-size: 10px; }
        .badge-optional { background: rgba(100,116,139,0.1); color: #64748b; border: 1px solid rgba(100,116,139,0.3); padding: 1px 6px; border-radius: 2px; font-size: 10px; }
        .integration-chip { background: rgba(16,185,129,0.08); border: 1px solid rgba(16,185,129,0.25); color: #6ee7b7; padding: 3px 10px; border-radius: 2px; font-size: 11px; display: inline-block; margin: 3px; }
      `}</style>

      {/* Header */}
      <div style={{ borderBottom: "1px solid #1e3a6e", padding: "20px 32px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div>
          <div style={{ fontFamily: "'Syne', sans-serif", fontSize: 22, fontWeight: 800, color: "#fff", letterSpacing: "-0.02em" }}>
            PSAGOT EQUITY
          </div>
          <div style={{ fontSize: 11, color: "#3b82f6", letterSpacing: "0.2em", marginTop: 2 }}>
            ESPECIFICAÇÃO FUNCIONAL — ONBOARDING PJ
          </div>
        </div>
        <div style={{ textAlign: "right", fontSize: 11, color: "#475569" }}>
          <div>LTDA · Simples Nacional · Brasil</div>
          <div style={{ marginTop: 2 }}>v1.0 · Abr 2026</div>
        </div>
      </div>

      {/* Overview banner */}
      <div style={{ background: "linear-gradient(90deg, #0f1f3d 0%, #0a1628 100%)", borderBottom: "1px solid #1e3a6e", padding: "16px 32px", display: "flex", gap: 32, flexWrap: "wrap" }}>
        {[
          ["Tipo de Entidade", "Pessoa Jurídica — LTDA"],
          ["Regime Tributário", "Simples Nacional"],
          ["Natureza Jurídica", "206-2 (Soc. Emp. Limitada)"],
          ["Regulação", "BACEN · COAF · LGPD · PLD-FT"],
          ["Etapas do Fluxo", "6 passos sequenciais"],
          ["SLA Aprovação", "≤ 2 dias úteis (manual)"],
        ].map(([k, v]) => (
          <div key={k}>
            <div style={{ fontSize: 9, color: "#475569", letterSpacing: "0.15em", textTransform: "uppercase" }}>{k}</div>
            <div style={{ fontSize: 12, color: "#e2e8f0", marginTop: 2 }}>{v}</div>
          </div>
        ))}
      </div>

      <div style={{ display: "flex", minHeight: "calc(100vh - 130px)" }}>
        {/* Sidebar */}
        <div style={{ width: 200, flexShrink: 0, borderRight: "1px solid #1e3a6e", padding: "24px 16px" }}>
          <div className="section-header">Etapas</div>
          {STEPS.map((s) => (
            <button
              key={s.id}
              className={`step-btn ${activeStep === s.id ? "active" : ""}`}
              onClick={() => setActiveStep(s.id)}
              style={{ display: "flex", alignItems: "center", gap: 10, width: "100%", background: "transparent", cursor: "pointer", padding: "10px 12px", borderRadius: 4, marginBottom: 6, textAlign: "left", color: activeStep === s.id ? "#e2e8f0" : "#64748b" }}
            >
              <span style={{ fontSize: 16 }}>{s.icon}</span>
              <div>
                <div style={{ fontSize: 10, color: activeStep === s.id ? "#3b82f6" : "#334155", letterSpacing: "0.1em" }}>PASSO {s.id}</div>
                <div style={{ fontSize: 12, marginTop: 1 }}>{s.label}</div>
              </div>
            </button>
          ))}

          <div style={{ marginTop: 24, borderTop: "1px solid #1e3a6e", paddingTop: 16 }}>
            <div className="section-header">Legenda</div>
            {[["🟡", "Campo obrigatório"], ["⚪", "Campo opcional"], ["🔵", "Auto-preenchido"], ["🔴", "Bloqueante"]].map(([icon, label]) => (
              <div key={label} style={{ fontSize: 10, color: "#475569", marginBottom: 6, display: "flex", gap: 6 }}>
                <span>{icon}</span><span>{label}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Main content */}
        <div style={{ flex: 1, padding: "28px 32px", overflowY: "auto", maxHeight: "calc(100vh - 130px)" }}>
          <div style={{ maxWidth: 860 }}>
            {/* Step header */}
            <div style={{ marginBottom: 24 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <span style={{ fontSize: 28 }}>{STEPS[activeStep - 1].icon}</span>
                <div>
                  <div style={{ fontSize: 10, color: "#3b82f6", letterSpacing: "0.2em" }}>PASSO {activeStep} / 6</div>
                  <div style={{ fontFamily: "'Syne', sans-serif", fontSize: 20, fontWeight: 700, color: "#fff", marginTop: 2 }}>{step.title}</div>
                </div>
              </div>
              <div style={{ marginTop: 12, padding: "12px 16px", background: "#0f172a", borderLeft: "3px solid #3b82f6", borderRadius: "0 4px 4px 0", fontSize: 12, color: "#94a3b8", lineHeight: 1.7 }}>
                <strong style={{ color: "#60a5fa" }}>Objetivo:</strong> {step.objetivo}
              </div>
            </div>

            {/* Fields table */}
            <div style={{ marginBottom: 28 }}>
              <div className="section-header">Campos do Formulário</div>
              <div style={{ border: "1px solid #1e3a6e", borderRadius: 6, overflow: "hidden" }}>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 60px 1.5fr", background: "#0f1f3d", padding: "8px 14px", fontSize: 9, color: "#3b82f6", letterSpacing: "0.15em", gap: 8 }}>
                  <div>CAMPO</div><div>TIPO / COMPONENTE</div><div>OBRIG.</div><div>VALIDAÇÃO / REGRA</div>
                </div>
                {step.campos.map((c, i) => (
                  <div key={i} className="table-row" style={{ display: "grid", gridTemplateColumns: "1fr 1fr 60px 1.5fr", padding: "10px 14px", fontSize: 11, gap: 8, borderTop: "1px solid #1a2942", alignItems: "start" }}>
                    <div style={{ color: "#e2e8f0", fontWeight: 500 }}>{c.campo}</div>
                    <div style={{ color: "#94a3b8" }}>{c.tipo}</div>
                    <div>
                      {c.obrigatorio
                        ? <span className="badge-required">SIM</span>
                        : <span className="badge-optional">NÃO</span>}
                    </div>
                    <div style={{ color: "#64748b", lineHeight: 1.5 }}>{c.validacao}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Integrations */}
            <div style={{ marginBottom: 28 }}>
              <div className="section-header">Integrações e APIs Necessárias</div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 4 }}>
                {step.integracoes.map((integ, i) => (
                  <span key={i} className="integration-chip">{integ}</span>
                ))}
              </div>
            </div>

            {/* Business rules */}
            <div style={{ marginBottom: 28 }}>
              <div className="section-header">Regras de Negócio e Comportamentos</div>
              <div style={{ background: "#0a0f1e", border: "1px solid #1e3a6e", borderRadius: 6, padding: "14px 18px" }}>
                {step.regras.map((r, i) => (
                  <div key={i} className="rule-item" style={{ fontSize: 12, color: "#94a3b8", marginBottom: 10, lineHeight: 1.6, display: "flex" }}>
                    <span style={{ color: "#3b82f6", marginRight: 8, flexShrink: 0 }}>→</span>
                    <span>{r}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Navigation */}
            <div style={{ display: "flex", justifyContent: "space-between", marginTop: 32, paddingTop: 20, borderTop: "1px solid #1e3a6e" }}>
              <button
                onClick={() => setActiveStep(Math.max(1, activeStep - 1))}
                disabled={activeStep === 1}
                style={{ background: activeStep === 1 ? "transparent" : "#0f1f3d", border: "1px solid #1e3a6e", color: activeStep === 1 ? "#334155" : "#60a5fa", padding: "8px 20px", borderRadius: 4, cursor: activeStep === 1 ? "not-allowed" : "pointer", fontSize: 12, fontFamily: "inherit" }}
              >
                ← Anterior
              </button>
              <span style={{ fontSize: 11, color: "#334155", alignSelf: "center" }}>
                {activeStep} / 6
              </span>
              <button
                onClick={() => setActiveStep(Math.min(6, activeStep + 1))}
                disabled={activeStep === 6}
                style={{ background: activeStep === 6 ? "transparent" : "#0f1f3d", border: "1px solid #1e3a6e", color: activeStep === 6 ? "#334155" : "#60a5fa", padding: "8px 20px", borderRadius: 4, cursor: activeStep === 6 ? "not-allowed" : "pointer", fontSize: 12, fontFamily: "inherit" }}
              >
                Próxima →
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
