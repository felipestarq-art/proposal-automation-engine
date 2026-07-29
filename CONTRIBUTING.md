# 🤝 Guia de Contribuição

Obrigado por seu interesse em contribuir para o **Proposal Automation Engine**! Este documento fornece diretrizes para tornar o processo o mais suave possível.

## 📋 Antes de Começar

- Leia o [README.md](./README.md) para entender o projeto
- Verifique [Issues existentes](../../issues) para evitar duplicação
- Familiarize-se com [Arquitetura](./docs/architecture.md)

## 🚀 Como Contribuir

### 1. Reportar Bugs

**Encontrou um bug?** Abra uma [Issue](../../issues) com:

- **Título descritivo**: "API retorna 500 ao validar desconto negativo"
- **Descrição clara** do comportamento esperado vs. atual
- **Steps para reproduzir**:
  ```bash
  1. Enviar proposta com desconto de -10%
  2. Observar resposta
  3. Verificar logs
  ```
- **Ambiente**: Node.js 18.x, Docker 20.10, Sistema Operacional
- **Logs relevantes**: Cole a saída de `docker-compose logs api`

### 2. Sugerir Melhorias

- Abra uma Issue com tag `enhancement`
- Descreva o **problema** que resolve
- Exemplifique com **caso de uso concreto**
- Indique **impacto no escopo** (breakage, backward compatible, etc)

### 3. Submeter um Pull Request

#### Preparando seu ambiente

```bash
# Fork o repositório (no GitHub)

# Clone seu fork
git clone https://github.com/seu-usuario/proposal-automation-engine.git
cd proposal-automation-engine

# Adicione o upstream
git remote add upstream https://github.com/original-usuario/proposal-automation-engine.git

# Crie uma branch feature
git checkout -b feature/descricao-da-feature

# Instale dependências
npm install
```

#### Desenvolvendo

**Padrões de código:**
- TypeScript com tipos completos (sem `any`)
- Componentes pequenos e reutilizáveis
- Princípios SOLID aplicados
- Testes para lógica crítica

**Exemplo de estrutura:**

```typescript
// src/services/discount-engine.ts
import { validateRule } from './validators';
import { logger } from '../utils/logger';

export class DiscountEngine {
  async evaluateDiscount(request: DiscountRequest): Promise<DiscountResult> {
    logger.debug('Evaluating discount', { proposalId: request.id });
    
    const rules = await this.loadRules();
    const validated = validateRule(request, rules);
    
    if (!validated.isValid) {
      throw new ValidationError(validated.errors);
    }
    
    return this.calculate(validated.data);
  }
}
```

#### Testes

Adicione testes para suas mudanças:

```bash
# Executar testes
npm run test

# Testes do seu arquivo específico
npm run test -- src/services/discount-engine.test.ts

# Com cobertura
npm run test:coverage
```

Exemplo de teste:

```typescript
// src/services/discount-engine.test.ts
import { DiscountEngine } from './discount-engine';

describe('DiscountEngine', () => {
  let engine: DiscountEngine;

  beforeEach(() => {
    engine = new DiscountEngine();
  });

  it('should apply volume discount correctly', async () => {
    const result = await engine.evaluateDiscount({
      id: 'prop_001',
      items: [{ quantity: 100, unitPrice: 10 }],
      requestedDiscount: 0,
    });

    expect(result.finalDiscount).toBe(5); // 5% volume discount
  });

  it('should require approval for discount > 20%', async () => {
    const result = await engine.evaluateDiscount({
      id: 'prop_002',
      items: [{ quantity: 10, unitPrice: 100 }],
      requestedDiscount: 25,
    });

    expect(result.requiresApproval).toBe(true);
  });
});
```

#### Commit & Push

```bash
# Mantenha commits atômicos e descritivos
git add src/services/discount-engine.ts
git commit -m "feat: add volume-based discount calculation

- Implements tier-based discount scaling
- Validates against margin policy
- Adds comprehensive test coverage"

# Push para seu fork
git push origin feature/descricao-da-feature
```

#### Abra um Pull Request

- **Título**: Use conventional commits (`feat:`, `fix:`, `docs:`, `test:`, `refactor:`, `chore:`)
- **Descrição**: Explique **o quê** e **por quê**
- **Link issues**: `Fixes #123` (se aplicável)
- **Checklist**:
  - [ ] Testes adicionados/atualizados
  - [ ] Documentação atualizada
  - [ ] Sem console.log ou código de debug
  - [ ] Cobertura de testes > 80%

**Exemplo de PR description:**

```markdown
## Descrição
Implementa cálculo de desconto baseado em volume para adequar à política de margem da empresa.

## Tipo de Mudança
- [x] Nova funcionalidade
- [ ] Correção de bug
- [ ] Breaking change
- [ ] Mudança na documentação

## Como foi testado?
- Testes unitários cobrindo 3 cenários de volume
- Teste de integração com banco de dados mock
- Validação manual contra casos de uso de cliente real

## Checklist
- [x] Meu código segue o style guide do projeto
- [x] Executei `npm run lint` e `npm run test`
- [x] Documentação foi atualizada
- [x] Sem warnings no build
```

## 📐 Padrões de Código

### Naming Conventions

```typescript
// Classes: PascalCase
export class DiscountEngine { }

// Functions/Methods: camelCase
async evaluateDiscount() { }

// Constants: UPPER_SNAKE_CASE
const DEFAULT_DISCOUNT_MARGIN = 15;

// Files: kebab-case
// ✅ discount-engine.ts
// ❌ DiscountEngine.ts
```

### Type Safety

```typescript
// ✅ Tipos explícitos
interface DiscountRequest {
  proposalId: string;
  items: LineItem[];
  requestedDiscount: number; // percentage, 0-100
}

// ❌ Evite any
const evaluate = (data: any) => { /* ... */ }
```

### Error Handling

```typescript
// ✅ Erros tipados
class ValidationError extends Error {
  constructor(
    public code: string,
    public details: Record<string, string>
  ) {
    super(`Validation failed: ${code}`);
  }
}

// ❌ Erros genéricos
throw new Error('Invalid input');
```

### Logging

```typescript
// ✅ Logs estruturados
logger.info('Discount evaluated', {
  proposalId: request.id,
  discountApplied: result.discount,
  executionTime: elapsed,
});

// ❌ Logs não estruturados
console.log('Discount: ' + result.discount);
```

## 📁 Estrutura de Diretórios

```
src/
├── api/           # Controllers/Handlers
├── services/      # Lógica de negócio
├── models/        # Types e interfaces
├── utils/         # Funções utilitárias
├── middleware/    # Express/Fastify middleware
└── tests/         # Testes unitários
```

## 🔄 Processo de Review

1. **Automated Checks**
   - Linting (ESLint)
   - Type checking (TypeScript)
   - Tests (Jest)
   - Coverage (> 80%)

2. **Code Review**
   - Manutenedores reviewam lógica
   - Feedback sobre padrões
   - Discussão de design

3. **Aprovação & Merge**
   - Pelo menos 1 aprovação necessária
   - CI/CD pipelines devem passar
   - Squash merge para histórico limpo

## 🎖️ Manutenedores

- **Lead**: [seu-nome](https://github.com/seu-usuario)
- **Maintainers**: [lista de manutenedores]

## 📚 Recursos Úteis

- [Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/)
- [TypeScript Handbook](https://www.typescriptlang.org/docs/)
- [Jest Testing Guide](https://jestjs.io/docs/getting-started)
- [Architecture Decisions](./docs/adr/)

## 💡 Dúvidas?

- Abra uma [Discussion](../../discussions)
- Faça perguntas em Issues
- Leia documentação existente

---

**Obrigado por contribuir!** 🚀
