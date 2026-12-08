# Casos de teste manuais — PERIFERIKO

> Status inicial de todos: **Não executado**. Quem executa deve preencher 'Resultado obtido' e 'Status' (Passou/Falhou). Conforme a atividade, idealmente executa quem não escreveu o caso.

| ID | Descrição | Pré-condição | Passos | Dados de entrada | Resultado esperado | Resultado obtido | Status |
|---|---|---|---|---|---|---|---|
| CT01 | Login válido | Conta cadastrada | 1. Abrir index.html 2. Preencher e-mail e senha 3. Clicar Entrar | E-mail e senha corretos | Toast de sucesso e redirecionamento para lista.html |  | Não executado |
| CT02 | Login com senha errada | Conta cadastrada | 1. Informar e-mail correto 2. Senha incorreta 3. Entrar | Senha errada | Erro no campo senha e alerta vermelho; sem login |  | Não executado |
| CT03 | Login com e-mail inexistente | Nenhuma | 1. Informar e-mail não cadastrado 2. Entrar | a@b.com | Mensagem 'Não encontramos uma conta' |  | Não executado |
| CT04 | Login com campos vazios | Nenhuma | 1. Clicar Entrar sem preencher | (vazio) | Erros em e-mail e senha |  | Não executado |
| CT05 | Cadastro válido | Nenhuma | 1. Abrir cadastro.html 2. Preencher todos os campos válidos 3. Aceitar termos 4. Criar conta | CPF 529.982.247-25, senha Teste1234 | Conta criada, sessão iniciada, vai para a listagem |  | Não executado |
| CT06 | Cadastro com CPF inválido | Nenhuma | 1. Preencher tudo, CPF 111.111.111-11 2. Criar conta | CPF 111.111.111-11 | Erro 'CPF inválido' e conta não criada |  | Não executado |
| CT07 | Cadastro com senhas diferentes | Nenhuma | 1. Senha e confirmação diferentes 2. Criar conta | Teste1234 / Teste12345 | Erro 'As senhas não coincidem' |  | Não executado |
| CT08 | Cadastro com e-mail duplicado | CT05 executado | 1. Repetir cadastro com mesmo e-mail | e-mail do CT05 | Erro 'e-mail já cadastrado' |  | Não executado |
| CT09 | Cadastro sem aceitar termos | Nenhuma | 1. Preencher tudo, sem marcar termos | — | Erro no checkbox |  | Não executado |
| CT10 | Produto cadastrado aparece na listagem | Logado | 1. Aba Cadastrar produto 2. Preencher 3. Cadastrar 4. Abrir lista.html | Nome 'Teste X', teclado, 199,90 | Produto aparece com selo 'Cadastrado por você' |  | Não executado |
| CT11 | Cadastro de produto com preço inválido | Logado | 1. Preço 'abc' 2. Cadastrar | abc | Erro no campo preço |  | Não executado |
| CT12 | Busca/filtro na listagem | Nenhuma | 1. Digitar 'mouse' na busca 2. Filtrar categoria Controle | mouse / controle | Contagem atualiza; sem resultado mostra estado vazio |  | Não executado |
| CT13 | Acesso ao carrinho sem login | Deslogado | 1. Abrir carrinho.html | — | Redireciona ao login com aviso |  | Não executado |
| CT14 | Compra com carrinho vazio | Logado, carrinho vazio | 1. Abrir carrinho.html | — | Mensagem 'Carrinho vazio'; sem formulário de compra |  | Não executado |
| CT15 | Teclas duplicadas na personalização | Nenhuma | 1. Personalizar teclado 2. Gravar a mesma tecla em duas ações 3. Adicionar ao carrinho | Tecla 'U' em 2 ações | Alerta de teclas duplicadas; item não entra no carrinho |  | Não executado |
| CT16 | Compra válida (Pix) | Logado, item no carrinho | 1. Preencher CEP/endereço/número 2. Pix 3. Finalizar | 00000-000 | Pedido confirmado, carrinho zerado, pedido salvo |  | Não executado |
| CT17 | Compra com cartão inválido | Logado, item no carrinho | 1. Escolher cartão 2. Número 1234 5678 9012 3456 | 1234 5678 9012 3456 | Erro 'cartão inválido' |  | Não executado |

Cartão válido (Luhn) para teste: `4539 1488 0343 6467` (número de teste, sem valor real).
