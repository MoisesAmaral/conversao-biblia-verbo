# Bíblia Verbo para Windows

Electron que roda o app web (`../app`) com Bíblia offline e licença por computador.
Regras e fluxo da licença: `docs/PLANOS-E-ASSINATURA.md` (raiz do sistema).

```bash
npm install
npm start            # build do app + abre o Electron
npm run dev          # com o vite do app rodando em ../app (npm run dev), recarrega ao salvar
npm run package      # gera dist/Biblia-Verbo-Setup.exe sem publicar
npm run release      # gera e publica no GitHub Releases (precisa de GH_TOKEN)
```

O build lê as variáveis `VITE_*` de `../app/.env`, `../app/.env.local` e `../app/.env.desktop`.
