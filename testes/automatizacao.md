# Base para teste automatizado
Elementos principais possuem `data-testid` (ex.: `login-email`, `login-senha`, `login-submit`, `cad-submit`, `buy-submit`, `custom-add`, `cart-total`).
Ferramentas sugeridas (opcional, fora do site): Playwright ou Cypress. Servir a pasta com `python -m http.server` e testar em http://localhost:8000.
Limpar estado entre testes: `localStorage.clear()`.
Chaves usadas: periferiko:usuarios, :sessao, :produtos, :carrinho, :setups, :pedidos.
