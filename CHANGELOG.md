# Registro de alterações

Este arquivo registra as mudanças do aplicativo de passageiros feitas neste projeto. As entradas em **Em desenvolvimento** ainda não representam uma versão publicada.

## Em desenvolvimento

### 2026-12-05

- Iniciada a tradução para português brasileiro, com textos de entrada e verificação de telefone em um catálogo compartilhado.
- Traduzidos os textos das telas de origem, destino, escolha de categoria, preço estimado e forma de pagamento.
- Traduzidos os estados da corrida, compartilhamento, segurança na tela, chat, pagamento final e avaliação.
- Traduzidos histórico, detalhes de corrida e recibos, lugares salvos, conta, perfil, exclusão de conta e ajuda.
- Lugares salvos chamados Home e Work aparecem como Casa e Trabalho para o passageiro, mantendo os dados originais da API.
- Traduzidos erros compartilhados, rótulos de acessibilidade do cabeçalho, mapa e foto do motorista, localização atual e aviso do modo de demonstração.
- Traduzidos lugares, tarifas, veículo, resposta do motorista e página simulada de cartão no modo de demonstração; valores em reais seguem a formatação brasileira.
- Erros de endereço não encontrado e tarifa indisponível agora têm mensagens específicas em português.
- Rótulos conhecidos do detalhamento de tarifa do FleetOps são traduzidos, preservando descrições personalizadas da empresa.
- Documentado o funcionamento atual da tarifa automática e o contrato proposto para preço definido pelo motorista com aceite do passageiro em `docs/PRECIFICACAO.md`.
- Respostas rápidas do chat são enviadas no idioma exibido ao passageiro.
- Valores monetários, distâncias e nota do motorista seguem a formatação do idioma do aparelho nas telas de corrida.
- O aplicativo escolhe o português quando o idioma do aparelho é português; outros idiomas usam inglês.
- Adicionados testes para seleção do idioma, preservação do telefone, categoria de veículo, link da corrida, recibo, lugares salvos e singular/plural de lugares e estrelas.

### 2026-12-11

- A tela inicial consulta propostas pendentes feitas por motoristas para o passageiro autenticado e atualiza a lista enquanto está aberta. Exibe percurso, total em reais e validade; permite aceitar com Pix direto ao motorista ou dinheiro, ou recusar.
- O aceite usa a rota transacional do FleetOps e exibe o identificador da corrida criada. O servidor agora persiste a corrida despachada para o motorista designado e agenda o evento após o commit; ainda faltam testar a entrega da notificação e abrir o acompanhamento no aplicativo.
- Teste de contrato verifica token de passageiro, valor vindo do servidor e meio de pagamento enviado; lint, tipos, testes e build web passaram no check do CI 48805655970. Builds Android/iOS ainda em andamento. O check Dependency Review recebe 403 Forbidden da API do GitHub no fork.

### Acompanhamento da tarifa proposta — 2026-12-11

- Depois do aceite, o Passenger busca a ordem confirmada pelo identificador retornado pelo FleetOps e abre a tela de acompanhamento quando ela está disponível. A busca de corrida ativa após reiniciar também reconhece ordens `driver-fare` despachadas.
- Histórico e tela de conclusão distinguem Pix direto ao motorista de cartão: não abrem checkout de cartão nem afirmam que o Pix foi recebido. A cobrança e a confirmação do Pix ocorrem fora do aplicativo.
- Teste da retomada confere ordem, token, valor e Pix; lint, tipos, testes e build web passaram no check 48870743166. Builds móveis seguem em execução e a entrega de push ainda exige teste de ponta a ponta.

### Pendente antes de publicar

- Definir os parâmetros da tarifa automática (taxa inicial, distância, tempo, mínimo e eventuais adicionais) e distinguir valor da corrida da taxa cobrada do passageiro no cartão.
- Concluir a interface do Navigator para criar e enviar ofertas, validar a entrega da notificação após o aceite e validar o acompanhamento da corrida no Passenger em instalação completa; implementar também a proposta em resposta a uma solicitação já feita pelo passageiro.
- Tratar mensagens vindas do servidor, textos técnicos de serviços e revisar a tradução do provedor real de pagamento.
- Testar as telas no Android, iOS e navegador com os componentes renderizados.
- Corrigir a chave de API da empresa incorporada ao aplicativo e validar as permissões efetivas no servidor.

## 13 de dezembro de 2026 — propostas pendentes

- A tela inicial permite navegar entre todas as propostas de tarifa pendentes recebidas do servidor, com posição e controles acessíveis em português brasileiro e inglês. Aceite e recusa usam a proposta visível; ao desaparecer, a seleção volta para a primeira disponível. A entrega por notificação push e o teste integrado com FleetOps e Navigator ainda dependem de homologação.
- Verificação local desta revisão: `yarn typecheck`, `yarn lint` (sem erros, 26 avisos preexistentes), 74 testes Jest e `yarn web:build` passaram. O workflow de Actions e builds nativos Android/iOS não foram executados nesta revisão.

## 14 de dezembro de 2026 — aviso de nova proposta

- Ao tocar a notificação de nova proposta, o aplicativo abre a tela inicial, consulta as propostas pendentes e seleciona a proposta indicada pelo aviso. Quando o aplicativo está aberto, a lista é atualizada ao receber o aviso.
- O aviso contém apenas o tipo e o identificador da proposta; valor, percurso e validade continuam vindo da API autenticada. Entrega real por APNs/FCM e abertura em Android/iOS ainda requerem teste com aparelhos e credenciais configuradas.

## 14 de dezembro de 2026 — auditoria de dependências no fork

- O check de segurança usa auditoria Yarn para dependências diretas e transitivas no fork, pois a API de Dependency Review do GitHub responde 403 em forks. Em repositórios não derivados, mantém a revisão de diferenças do GitHub.
- Atualizadas versões indiretas de `cross-spawn`, `http-proxy-middleware`, `tar`, `websocket-driver` e `ws` identificadas com alertas altos. A auditoria local não apontou alertas altos após a atualização.
