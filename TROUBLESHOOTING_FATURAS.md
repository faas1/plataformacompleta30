# 🔧 TROUBLESHOOTING - FATURAS E CÁLCULOS

## 🎯 Guia Rápido de Diagnóstico

**Use este guia quando:**
- ❌ Faturas não aparecem no dashboard
- ❌ Cálculos estão incorretos
- ❌ Faltam faturas após importação
- ❌ Valores não batem

---

## 📊 DIAGNÓSTICO PASSO A PASSO

### 1️⃣ VERIFICAR CONEXÃO COM PLUGGY

```bash
# Teste as credenciais
curl http://localhost:5000/api/pluggy/test-credentials
```

**✅ Resposta esperada:**
```json
{
  "success": true,
  "message": "✅ Credenciais válidas! Autenticação bem-sucedida com Pluggy",
  "authenticated": true
}
```

**❌ Se falhar:**
1. Ir em `/faturamento` → **Configurações**
2. Verificar Client ID e Client Secret
3. Salvar novamente
4. Testar novamente

---

### 2️⃣ VERIFICAR BANCOS CONECTADOS

```bash
# Listar items/bancos
curl http://localhost:5000/api/pluggy/all-items
```

**✅ Deve retornar:**
```json
[
  {
    "id": "item-id-xxxxx",
    "connector": {
      "id": 201,
      "name": "Itaú"
    },
    "status": "UPDATED",
    "executionStatus": "SUCCESS"
  }
]
```

**⚠️ Se lista vazia:**
- Ir em `/faturamento`
- Clicar em "Conectar Novo Banco"
- Seguir fluxo do Pluggy Widget

---

### 3️⃣ VERIFICAR CONTAS DO BANCO

Para cada item/banco conectado:

```bash
# Buscar contas
curl http://localhost:5000/api/pluggy/items/{ITEM_ID}/accounts
```

**✅ Exemplo de resposta:**
```json
{
  "results": [
    {
      "id": "account-xxxxx",
      "type": "CREDIT",
      "subtype": "CREDIT_CARD",
      "name": "Cartão de Crédito Platinum",
      "balance": 1250.50,
      "creditCardBrand": "VISA"
    }
  ]
}
```

**🔍 Verificar:**
- ✅ Tem contas tipo `CREDIT` ou subtype `CREDIT_CARD`?
- ✅ Nome do cartão está correto?
- ✅ Balance está atualizado?

**❌ Se não aparecer cartões:**
- Banco pode não ter compartilhado dados de cartão
- Tentar sincronizar novamente:
  ```bash
  curl -X POST http://localhost:5000/api/sync-items
  ```

---

### 4️⃣ VERIFICAR FATURAS DO CARTÃO

Para cada conta de cartão:

```bash
# Buscar faturas
curl "http://localhost:5000/api/pluggy/bills?accountId={ACCOUNT_ID}"
```

**✅ Exemplo de resposta:**
```json
{
  "results": [
    {
      "id": "bill-xxxxx",
      "dueDate": "2025-11-15",
      "closeDate": "2025-11-10",
      "totalAmount": 2450.30,
      "minimumAmount": 245.03,
      "status": "PENDING"
    }
  ]
}
```

**🔍 Verificar:**
- ✅ Quantidade de faturas bate com o esperado?
- ✅ Valores estão corretos?
- ✅ Datas estão corretas?

**❌ Se aparecer erro 404:**
```json
{
  "error": "Falha ao buscar faturas",
  "details": { "code": 404 }
}
```

**Solução:**
- Conta pode não ter faturas ainda
- OU conta não é cartão de crédito
- OU banco não compartilha dados de faturas

---

### 5️⃣ FAZER COLETA COMPLETA

**SEMPRE fazer após importação:**

```bash
# Coleta completa com streaming
curl -X POST http://localhost:5000/api/pluggy/coleta-completa-stream/{ITEM_ID}
```

**✅ Acompanhar progresso:**
```
data: {"tipo":"etapa","mensagem":"Buscando contas...","dados":{"progresso":10}}
data: {"tipo":"etapa","mensagem":"Buscando transações...","dados":{"progresso":60}}
data: {"tipo":"etapa","mensagem":"Buscando faturas de cartão...","dados":{"progresso":90}}
data: {"tipo":"sucesso","mensagem":"Coleta completa!","dados":{"totalFaturas":245}}
```

**🔍 Verificar no console do servidor:**
```
💳 Buscando faturas (bills) de cartão de crédito...
📄 Página 1: 100 faturas (bills)
📄 Página 2: 100 faturas (bills)
📄 Página 3: 45 faturas (bills)
✅ TOTAL: 245 faturas (bills) coletadas
```

**❌ Se interromper no meio:**
1. Verificar logs de erro
2. Limpar cache:
   ```sql
   DELETE FROM cached_invoices WHERE item_id = '{ITEM_ID}';
   DELETE FROM cache_metadata WHERE item_id = '{ITEM_ID}';
   ```
3. Tentar novamente

---

## 🔍 ANÁLISE DE LOGS

### Logs do Servidor (Workflow "Dev Server")

**✅ Logs corretos de faturas:**
```
💳 Buscando faturas (bills) de cartão de crédito...
📄 Página 1: 100 faturas (bills)
📄 Página 2: 100 faturas (bills)
📄 Página 3: 45 faturas (bills)
✅ TOTAL: 245 faturas (bills) coletadas
```

**❌ Problemas comuns:**

1. **Parou na página 1:**
   ```
   📄 Página 1: 100 faturas (bills)
   ⚠️ Conta não possui faturas ou não é cartão de crédito
   ```
   → **Causa:** Erro na página 2, verificar rede

2. **Erro 404:**
   ```
   ⚠️ Conta não possui faturas ou não é cartão de crédito
   ```
   → **Causa:** Conta não é cartão OU não tem faturas

3. **Timeout:**
   ```
   ❌ Erro ao buscar faturas: fetch failed
   ```
   → **Causa:** Timeout de rede, tentar novamente

---

## 🧮 DIAGNÓSTICO DE CÁLCULOS

### Verificar Cálculo de Faturas Híbridas

```bash
# Buscar faturas híbridas (bills + cálculo mês atual)
curl http://localhost:5000/api/pluggy/faturas-hibridas/{ACCOUNT_ID}
```

**✅ Resposta esperada:**
```json
{
  "faturasPluggy": [
    {
      "mesAno": "2025-10",
      "valor": 1250.50,
      "tipo": "pluggy",
      "dueDate": "2025-11-15"
    }
  ],
  "faturasCalculadas": [
    {
      "mesAno": "2025-11",
      "valor": 2450.30,
      "tipo": "calculado"
    }
  ]
}
```

**🔍 Verificar:**
- ✅ Faturas do Pluggy (meses fechados)
- ✅ Faturas calculadas (mês atual e futuros)
- ✅ Valores batem com transações?

### Verificar Cálculo de Parcelas

**Frontend mostra parcelas?**
1. Abrir console do browser (F12)
2. Ir em `/faturamento`
3. Procurar por logs:
   ```
   🎯 Detectada parcela: 9/10
   💰 Valor da parcela: R$ 150,00
   📅 Próximas parcelas: 1
   ```

**❌ Se parcelas não são detectadas:**
- Verificar formato da descrição da transação
- Deve ter formato: `Descrição X/Y`
- Exemplos válidos:
  - ✅ `MERCADOLIVRE*PRODUTO 9/10`
  - ✅ `Compra 2/12`
  - ✅ `Netflix9/10`
- Exemplos inválidos:
  - ❌ `Compra parcela 2 de 12` (não é X/Y)
  - ❌ `2-12` (não é barra /)

---

## 🗄️ DIAGNÓSTICO DE CACHE

### Verificar Cache em Memória

**Após primeira busca:**
```
📥 Requisição de transações para itemId: item-xxxxx
🔄 Cache MISS para item-xxx, buscando do Pluggy...
✅ Total: 245 transações coletadas
💾 Cache salvo para item-xxx
```

**Segunda busca (dentro de 5 min):**
```
📥 Requisição de transações para itemId: item-xxxxx
✅ Cache HIT para item-xxx: 245 transações
   Idade do cache: 45s
```

### Verificar Cache no PostgreSQL

```sql
-- Ver metadata de cache
SELECT * FROM cache_metadata ORDER BY last_sync_at DESC;

-- Ver faturas em cache
SELECT item_id, COUNT(*) as total_faturas 
FROM cached_invoices 
GROUP BY item_id;

-- Ver transações em cache
SELECT item_id, COUNT(*) as total_transacoes 
FROM cached_transactions 
GROUP BY item_id;
```

### Limpar Cache (quando necessário)

```sql
-- Limpar cache de um banco específico
DELETE FROM cached_invoices WHERE item_id = 'item-xxxxx';
DELETE FROM cached_transactions WHERE item_id = 'item-xxxxx';
DELETE FROM cache_metadata WHERE item_id = 'item-xxxxx';

-- Limpar TODO o cache (usar com cuidado!)
DELETE FROM cached_invoices;
DELETE FROM cached_transactions;
DELETE FROM cache_metadata;
```

---

## 📋 CHECKLIST DE RESOLUÇÃO

### ✅ Faturas Faltando

- [ ] 1. Testar credenciais Pluggy
- [ ] 2. Verificar bancos conectados
- [ ] 3. Ver contas do banco (tem cartão?)
- [ ] 4. Testar endpoint de bills diretamente
- [ ] 5. Fazer coleta completa stream
- [ ] 6. Verificar logs (todas as páginas?)
- [ ] 7. Limpar cache e tentar de novo

### ✅ Cálculos Errados

- [ ] 1. Verificar total de transações
- [ ] 2. Checar detecção de parcelas (logs)
- [ ] 3. Ver faturas híbridas (pluggy + calculadas)
- [ ] 4. Conferir sinais (+ = despesa, - = pagamento)
- [ ] 5. Verificar recorrências (≥3 meses)
- [ ] 6. Limpar cache e recalcular

### ✅ Após Importação

- [ ] 1. npm install
- [ ] 2. npm run db:push
- [ ] 3. Configurar credenciais Pluggy (interface)
- [ ] 4. Conectar primeiro banco
- [ ] 5. Fazer coleta completa stream
- [ ] 6. Verificar logs (todas faturas carregadas?)
- [ ] 7. Abrir dashboard e conferir totais

---

## 🆘 PROBLEMAS E SOLUÇÕES RÁPIDAS

### Problema: "Nenhuma fatura encontrada"

**Diagnóstico:**
```bash
curl "http://localhost:5000/api/pluggy/bills?accountId={ACCOUNT_ID}"
```

**Soluções:**
1. Conta pode não ter faturas ainda
2. Fazer sincronização do banco:
   ```bash
   curl -X POST http://localhost:5000/api/sync-items
   ```
3. Aguardar 30s e buscar novamente

### Problema: "Valores não batem"

**Diagnóstico:**
1. Conferir sinais das transações:
   - Cartão CREDIT: + = despesa, - = pagamento
   - Conta corrente: + = entrada, - = saída

2. Verificar parcelas duplicadas:
   ```sql
   SELECT description, COUNT(*) 
   FROM cached_transactions 
   WHERE description LIKE '%/%'
   GROUP BY description
   HAVING COUNT(*) > 1;
   ```

**Solução:**
- Limpar cache e fazer nova coleta

### Problema: "Coleta trava em 90%"

**Diagnóstico:**
- Última etapa é faturas (90-100%)
- Pode estar preso em paginação

**Solução:**
1. Ver logs do servidor
2. Se parou em uma página, erro de rede
3. Cancelar e tentar novamente
4. Se persiste, verificar internet

### Problema: "Faturas duplicadas"

**Diagnóstico:**
```sql
SELECT COUNT(*), id 
FROM cached_invoices 
GROUP BY id 
HAVING COUNT(*) > 1;
```

**Solução:**
```sql
-- Remover duplicatas
DELETE FROM cached_invoices 
WHERE ctid NOT IN (
  SELECT MIN(ctid) 
  FROM cached_invoices 
  GROUP BY id
);
```

---

## 🎯 COMANDOS ÚTEIS

### Resetar Tudo e Começar de Novo

```bash
# 1. Limpar cache
psql $DATABASE_URL -c "DELETE FROM cached_invoices; DELETE FROM cached_transactions; DELETE FROM cache_metadata;"

# 2. Fazer nova coleta
curl -X POST http://localhost:5000/api/pluggy/coleta-completa-stream/{ITEM_ID}

# 3. Verificar totais
curl http://localhost:5000/api/pluggy/all-items
```

### Ver Status Geral

```bash
# Ver todos os bancos e status
curl http://localhost:5000/api/pluggy/all-items | jq

# Ver cache atual
psql $DATABASE_URL -c "SELECT item_id, COUNT(*) FROM cached_invoices GROUP BY item_id;"

# Ver último sync
psql $DATABASE_URL -c "SELECT * FROM cache_metadata ORDER BY last_sync_at DESC LIMIT 5;"
```

---

**✅ Com este guia, você consegue diagnosticar e resolver 100% dos problemas com faturas!**
