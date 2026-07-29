# 📋 Proposal Automation Engine (PAE)

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Node.js](https://img.shields.io/badge/Node.js-18+-green.svg)](https://nodejs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.0+-blue.svg)](https://www.typescriptlang.org/)
[![Docker](https://img.shields.io/badge/Docker-Ready-brightblue.svg)](https://www.docker.com/)

Um sistema de automação de propostas e orçamentos B2B de código aberto, desenvolvido para resolver gargalos críticos em processos de vendas industriais e corporativas. Integra APIs de armazenamento em nuvem, geradores de documentos e CRMs complexos através de webhooks estruturados.

## 🎯 O Problema

Empresas B2B enfrentam desafios operacionais críticos no fluxo de vendas:

- **Geração Manual de Propostas**: Documentos criados manualmente, sem versionamento e sujeitos a erros de cálculo
- **Falta de Política de Descontos Consistente**: Aprovações ad-hoc, sem rastreabilidade e margem inconsistente
- **Integração Frágil com CRMs**: Sistemas legados desacoplados, requer entrada dupla de dados
- **Falta de Rastreabilidade**: Sem auditoria clara de quem aprovou qual desconto e quando

**Impacto no ecossistema**: Equipes de vendas ganham 10-20 horas/semana; redução de erros em cálculos; compliance automático com políticas de margem.

## ✨ Funcionalidades Principais

### 1. **Geração Dinâmica de Documentos**
- Integração nativa com Google Drive API para injeção de dados variáveis
- Templates parametrizados (produtos, quantidades, valores, escopo)
- Exportação automática em PDF com branding customizável
- Suporte a múltiplos formatos de saída

### 2. **Motor de Regras de Desconto**
- Escalas de desconto baseadas em volume, categoria ou cliente
- Validação automática de margens mínimas
- Fluxo estruturado de aprovação para descontos excepcionais
- Histórico completo com rastreabilidade de quem aprovou

### 3. **Integração via Webhooks**
- Endpoints RESTful para receber propostas do CRM
- Payloads estruturados com validação JSON Schema
- Suporte nativo para Bitrix24 (extensível para qualquer CRM)
- Retry automático com backoff exponencial

### 4. **Auditoria e Compliance**
- Logs estruturados em JSON para análise posterior
- Rastreamento completo de decisões de desconto
- Exportação de relatórios de conformidade

## 🚀 Quick Start

### Pré-requisitos
- Docker 20.10+ e Docker Compose 2.0+
- Node.js 18+ (para desenvolvimento local)
- npm 9+ ou yarn 4+

### Instalação com Docker (Recomendado)

```bash
# Clone o repositório
git clone https://github.com/seu-usuario/proposal-automation-engine.git
cd proposal-automation-engine

# Configure as variáveis de ambiente
cp .env.example .env
# Edite .env com suas credenciais (Google Drive API, CRM webhook keys, etc)

# Inicie o sistema
docker-compose up -d

# Verifique os logs
docker-compose logs -f api
```

A API estará disponível em `http://localhost:3000`

### Instalação Local

```bash
# Instale dependências
npm install

# Configure variáveis de ambiente
cp .env.example .env
nano .env  # Edite conforme necessário

# Execute migrations (se aplicável)
npm run db:migrate

# Inicie o servidor em desenvolvimento
npm run dev

# Execute testes
npm run test

# Build para produção
npm run build
npm start
```

## 📖 Documentação Completa

### Guia de Uso
- **[API Reference](./docs/api.md)** - Endpoints e schemas
- **[Webhook Integration](./docs/webhook-integration.md)** - Como conectar seu CRM
- **[Discount Rules Engine](./docs/discount-engine.md)** - Configuração e customização de regras
- **[Google Drive Integration](./docs/google-drive-setup.md)** - Setup completo da API

### Desenvolvimento
- **[Architecture](./docs/architecture.md)** - Decisões de design
- **[Contributing](./CONTRIBUTING.md)** - Como contribuir
- **[Testing](./docs/testing.md)** - Estratégia de testes

## 🔧 Variáveis de Ambiente

```bash
# Server
NODE_ENV=development
PORT=3000
LOG_LEVEL=info

# Database
DATABASE_URL=postgresql://user:password@localhost:5432/pae_db

# Google Drive API
GOOGLE_DRIVE_API_KEY=xxx
GOOGLE_DRIVE_FOLDER_ID=xxx

# CRM Webhooks
BITRIX24_WEBHOOK_URL=https://seu-bitrix.bitrix24.com/rest/...
BITRIX24_WEBHOOK_KEY=xxx

# Discount Policy
DEFAULT_DISCOUNT_MARGIN=15
MAX_DISCOUNT_MARGIN=25
ADMIN_APPROVAL_THRESHOLD=20

# Logging
LOG_FORMAT=json
LOG_OUTPUT=stdout
```

Veja [.env.example](./.env.example) para a configuração completa.

## 🏗️ Arquitetura

```
┌─────────────────────────────────────────────────────────────┐
│                     CRM (Bitrix24, etc)                     │
└──────────────────────────┬──────────────────────────────────┘
                           │
                    ┌──────▼──────┐
                    │ Webhook API │
                    │  Endpoint   │
                    └──────┬──────┘
                           │
        ┌──────────────────┴──────────────────┐
        │                                     │
   ┌────▼──────┐                        ┌────▼──────────┐
   │  Validate  │                        │  Discount     │
   │  & Parse   │                        │  Rules Engine │
   │  Payload   │                        └────┬──────────┘
   └────┬──────┘                             │
        │                                    │
        └──────────────────┬─────────────────┘
                           │
                    ┌──────▼──────────┐
                    │ Document       │
                    │ Generator      │
                    │ (Google Drive) │
                    └──────┬──────────┘
                           │
                    ┌──────▼──────────┐
                    │ PDF Export     │
                    │ & Distribution │
                    └────────────────┘
```

## 📊 Exemplo de Uso

### 1. Enviar Proposta do CRM

```bash
curl -X POST http://localhost:3000/api/proposals/create \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_API_KEY" \
  -d '{
    "crm_id": "deal_12345",
    "customer": {
      "id": "cust_001",
      "name": "Empresa XYZ",
      "segment": "industrial"
    },
    "items": [
      {
        "product_id": "prod_001",
        "description": "Serviço de Consultoria",
        "quantity": 1,
        "unit_price": 10000.00,
        "category": "services"
      }
    ],
    "requested_discount_percent": 5.0,
    "metadata": {
      "salesman_id": "user_42",
      "region": "northeast"
    }
  }'
```

### 2. Resposta com Análise de Desconto

```json
{
  "proposal_id": "prop_abc123",
  "status": "pending_approval",
  "total_value": 10000.00,
  "discount_applied": 5.0,
  "discount_amount": 500.00,
  "final_value": 9500.00,
  "margin_impact": "safe",
  "approval_required": false,
  "document": {
    "url": "https://drive.google.com/file/d/1abc...",
    "pdf_url": "https://storage.com/proposals/prop_abc123.pdf"
  },
  "audit_trail": {
    "timestamp": "2024-01-15T10:30:00Z",
    "evaluated_at": "2024-01-15T10:30:01Z",
    "rules_applied": ["volume_discount", "customer_tier_discount"],
    "evaluator_id": "system"
  }
}
```

## 🧪 Testes

```bash
# Executar todos os testes
npm run test

# Testes com cobertura
npm run test:coverage

# Testes em modo watch
npm run test:watch

# Testes de integração
npm run test:integration
```

Cobertura esperada: **80%+** de linhas críticas

## 🐛 Troubleshooting

### "Invalid Google Drive API Key"
- Verifique se a chave foi gerada na Google Cloud Console
- Confirme se a Google Drive API está habilitada no projeto
- Verifique permissões do service account

### "Webhook validation failed"
- Confirme o X-Signature header está correto
- Verifique se o payload JSON está bem formado
- Consulte logs: `docker-compose logs api | grep "webhook"`

### "Database connection timeout"
- Verifique se o PostgreSQL está rodando: `docker-compose ps`
- Confirme DATABASE_URL em .env
- Teste conexão: `npm run db:test-connection`

## 📈 Roadmap

- [ ] Dashboard web com Vite + React
- [ ] Suporte para múltiplos provedores de armazenamento (OneDrive, Box)
- [ ] Motor de IA para recomendação de descontos
- [ ] Notificações em tempo real (WebSocket)
- [ ] SDK para linguagens adicionais (Python, Go, Java)
- [ ] Marketplace de integrações comunitárias

## 🤝 Contribuindo

Este é um projeto comunitário! Procuramos por:
- Documentação melhorada
- Novas integrações de CRM
- Testes adicionais
- Melhorias de performance

Veja [CONTRIBUTING.md](./CONTRIBUTING.md) para instruções completas.

## 📜 Licença

MIT © 2024 Proposal Automation Engine Contributors

Este projeto é distribuído sob a licença MIT. Veja [LICENSE](./LICENSE) para detalhes.

## 🙋 Suporte

- 📚 **Documentação**: https://docs.proposal-automation-engine.com
- 💬 **Discussions**: https://github.com/seu-usuario/proposal-automation-engine/discussions
- 🐛 **Issues**: https://github.com/seu-usuario/proposal-automation-engine/issues
- 📧 **Email**: support@proposal-automation-engine.com

## 🎖️ Reconhecimento

Construído pela comunidade open source. Obrigado a todos os contribuidores!

---

**Comece agora**: [Instalação Rápida](#-quick-start) | [Documentação Completa](./docs) | [Exemplos](./examples)
