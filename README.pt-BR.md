<div align="center">

<img src="public/favicon.svg" alt="Logo do EchoPort" width="120" height="120">

# EchoPort

**Um scanner de portas localhost em tempo real para devs.**<br>
Veja quais serviços de desenvolvimento estão rodando na sua máquina, sem configuração. Dez terminais em dez portas, um painel só.

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![GitHub stars](https://img.shields.io/github/stars/obrenoalvim/echoport?style=flat&logo=github&color=38bdf8)](https://github.com/obrenoalvim/echoport/stargazers)
[![React](https://img.shields.io/badge/React-20232A?logo=react&logoColor=61DAFB)](#stack)
[![Vite](https://img.shields.io/badge/Vite-646CFF?logo=vite&logoColor=white)](#stack)
[![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)](#stack)

[English](README.md) · **Português**

[Por que](#por-que) · [Início rápido](#início-rápido) · [Modos de scan](#modos-de-scan) · [Como funciona](#como-funciona) · [Perguntas frequentes](#perguntas-frequentes)

<img src=".github/social-preview.png" alt="echoport: What is running on localhost?" width="860">

</div>

---

Scanner de portas localhost em tempo real. Mostra quais serviços de desenvolvimento estão rodando na sua máquina, sem configuração.

## Por que

Dez terminais abertos, cada um numa porta diferente, e você já esqueceu qual é qual. O EchoPort varre o localhost e mostra o que está de pé agora.

## Início rápido

```bash
git clone https://github.com/obrenoalvim/echoport.git
cd echoport
npm install
npm run dev
```

Abre em http://localhost:5173.

Para rodar o app, é preciso Node.js 20.19 ou mais novo. Os testes (`npm test`) precisam de Node.js 22.18 ou mais novo.

## Modos de scan

- **Padrão**: 8 portas essenciais (3000, 4200, 4321, 5173, 8000, 8080, 8888, 9000)
- **Comuns**: ~50 portas e variações (React, Vite, Django, Rails, Storybook...)
- **Todas**: varre as 65.535 portas

## Como funciona

Os modos Padrão e Comuns, e as portas que você adiciona, são verificados pelo servidor local do Vite, na sua máquina. Ele abre uma conexão TCP com `127.0.0.1` e `::1` e informa quais portas aceitam. A verificação não envia requisição HTTP, então servidores lentos aparecem, e portas que o navegador recusa (como a 6666) também são detectadas. Para cada porta online, o servidor do Vite busca `http://localhost:<porta>/` uma vez e lê o `<title>` da página, que o cartão mostra abaixo do número da porta. Na varredura completa (modo Todas), o servidor local também descobre quais portas aceitam conexão TCP, 400 por vez. Depois o navegador confirma só as portas abertas, com uma requisição HTTP e timeout de 2 segundos em cada uma. Sem esse servidor, como num build estático, o navegador verifica todas as portas e nenhum título aparece. Nada sai da sua máquina.

Os modos Padrão e Comuns checam 50 portas por vez. A varredura completa checa 400 por vez e atualiza a lista a cada lote. O auto-refresh vem ligado e refaz o scan a cada 5 segundos, e você pode mudar o intervalo. Com a aba escondida, o auto-refresh pausa e volta quando você retorna à aba. O EchoPort esconde a própria porta da lista.

## Filtro de ruído

Alguns serviços do Windows (SSDP, WSDAPI, WinRM, Delivery Optimization) respondem HTTP e aparecem como falso positivo em scans completos. O EchoPort filtra os conhecidos por padrão (portas 2869, 5357, 5985, 5986, 7680 e 10243). Adicione a porta manualmente se quiser ver mesmo assim.

## Preferências

Modo de scan, auto-refresh, intervalo e portas adicionadas ficam salvos no seu navegador. Fecha e abre de novo, continua do jeito que você deixou.

## Stack

React, TypeScript, Vite, Tailwind CSS.

---

## Perguntas frequentes

**Ele envia algo pela rede?**
Não. O scanner roda no seu navegador e no servidor local do Vite, e só conecta em `localhost`.

**Por que a varredura completa demora?**
Ele checa todas as 65.535 portas. Com o servidor local, leva alguns segundos; sem ele, leva mais. Use o modo Padrão ou Comuns para uma olhada rápida.

**Por que uma porta que eu conheço não aparece?**
Ela pode estar na lista do filtro de ruído. Adicione manualmente e ela aparece.

**Ele diz qual programa é dono de uma porta?**
Não. Nos modos Padrão e Comuns, e nas portas adicionadas, a detecção é uma conexão TCP feita pelo servidor do Vite. No modo Todas, o navegador faz uma requisição `no-cors` só nas portas que o servidor local encontrou abertas, ou em todas as portas sem esse servidor, e a resposta continua opaca. Para portas online, o servidor do Vite também faz uma requisição HTTP a `http://localhost:<porta>/` para ler o `<title>` da página, que o cartão mostra quando a página é HTML. O título muitas vezes diz o nome do app, mas não diz qual programa é dono da porta. Sem esse servidor, nenhum título aparece.

## Mais ferramentas para devs do mesmo autor

- [**claude-terminal-hub**](https://github.com/obrenoalvim/claude-terminal-hub): retome sessões do Claude Code em até quatro painéis de terminal.
- [**rigdeck**](https://github.com/obrenoalvim/rigdeck): um Stream Deck sem hardware, controlado pelo celular.
- [**win-mute**](https://github.com/obrenoalvim/win-mute): toolkit PowerShell que desliga a IA do Windows, telemetria e bloatware.

## Licença

[MIT](LICENSE)

---

<div align="center">

Se o EchoPort achou o servidor que você perdeu, uma ⭐ ajuda outras pessoas desenvolvedoras a encontrá-lo.

<sub>**Tópicos:** port-scanner · localhost · dev-server · port-monitor · developer-tools · devtools · dashboard · react · vite · typescript · tailwindcss</sub>

</div>
