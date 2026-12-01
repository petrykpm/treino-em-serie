# Plano — Casca do app Treino

## Situação atual
O projeto já tem bem mais do que a casca: as 5 abas existem **com telas completas** (Hoje, Treinos, Histórico, Progresso, Perfil, além do registro de treino), dados de exemplo, salvamento no aparelho e suporte a instalação/offline.

Este plano alinha a casca ao pedido **sem apagar o que já funciona**. Se você preferir voltar às telas vazias, diga e eu troco as telas por estados vazios.

## O que será ajustado
1. **Cores e visual**: confirmar tema escuro padrão, destaque verde-limão #B8FF3C na aba ativa e nos botões principais, cantos arredondados, sombras e números com largura fixa (tabular).
2. **Layout**: coluna central de no máx. 480px, altura de tela cheia (100dvh), respeito às bordas do celular (notch e barra inferior), sem "pulo" ao rolar além do fim.
3. **Barra de abas inferior**: fixa, 5 abas com ícone + uma palavra, aba ativa em verde-limão, respeitando a área segura inferior.
4. **Estado vazio bonito**: componente reutilizável (ícone + título + texto) usado em cada aba quando não houver dados.
5. **Instalação (PWA)**: manifesto "Treino" em tela cheia, cores escuras, ícones 192/512 e maskable com um haltere; meta tags de tela cheia e cor do tema.
6. **Textos e dados**: todos os textos em `pt-BR.ts`; ~25 exercícios e ficha ABC em `mock.ts`; armazenamento local via store e `repo.ts`.

## Fora do escopo
- Nenhuma tela nova ou funcionalidade nova.
- Nenhuma conexão com servidor/banco.

## Detalhes técnicos
- Tokens em `src/styles.css` (`@theme inline`, oklch), fonte Inter via `<link>` no root, `font-variant-numeric: tabular-nums`.
- `.app-frame`: `max-width:480px; min-height:100dvh; padding: env(safe-area-inset-*)`; `html,body{overscroll-behavior:none}`.
- `vite-plugin-pwa` (generateSW, saída `dist/client`, registro só pelo módulo protegido `src/lib/pwa.ts`).
- Ícones gerados em `public/` (já existem; revisar contraste do haltere).
- Store zustand com restauração adiada do localStorage (seguro para SSR), atrás de `src/lib/repo.ts`.
