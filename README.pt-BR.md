# EchoPort

[English](README.md)

Scanner de portas localhost em tempo real. Mostra quais serviços de desenvolvimento estão rodando na sua máquina, sem configuração.

## Por que

Dez terminais abertos, cada um numa porta diferente, e você já esqueceu qual é qual. O EchoPort varre o localhost e mostra o que está de pé agora.

## Rodar

```
npm install
npm run dev
```

Abre em http://localhost:5173.

## Modos de scan

- **Padrão**: 8 portas essenciais (3000, 5173, 8080...)
- **Comuns**: ~50 portas e variações (React, Vite, Django, Rails, Storybook...)
- **Todas**: varre as 65.535 portas

## Filtro de ruído

Alguns serviços do Windows (SSDP, WSDAPI, WinRM, Delivery Optimization) respondem HTTP e aparecem como falso positivo em scans completos. O EchoPort filtra os conhecidos por padrão. Adicione a porta manualmente se quiser ver mesmo assim.

## Preferências

Modo de scan, auto-refresh, intervalo e portas adicionadas ficam salvos no seu navegador. Fecha e abre de novo, continua do jeito que você deixou.

## Stack

React, TypeScript, Vite, Tailwind CSS.
