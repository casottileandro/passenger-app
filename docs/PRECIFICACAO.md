# Precificação de corridas — estado atual e contrato proposto

## Estado atual (5 de dezembro de 2026)

- O Passenger solicita `GET service-quotes` para origem/destino, mostra a tarifa estimada e cria a ordem com `service_quote`. A cotação é calculada no FleetOps por `ServiceRate`.
- O modelo `Passenger` exige cotação na criação e ativa `pricing.reprice_on_completion`, a partir de `in_progress`. O preço final pode diferir da estimativa conforme distância e tempo efetivos.
- O Navigator recebe corridas ofertadas ao motorista e pode criar uma ordem quando a empresa permite. O campo `cod_amount` desta criação é cobrança na entrega; **não** é preço da corrida nem aceite do passageiro. O link enviado nesse fluxo é para acompanhamento, não para aprovar tarifa.
- Não há no fluxo atual proposta de tarifa pelo motorista com aceite do passageiro. O fluxo abaixo é uma especificação para implementação, não uma funcionalidade entregue.

## Tarifa automática

O servidor deve ser a fonte do valor. Configurar por categoria e área: moeda BRL, tarifa inicial, distância (valor por quilômetro ou faixas), tempo (se a fórmula escolhida o usar), adicionais explícitos e eventual valor mínimo. Hoje `ServiceRate` aceita taxa base, distância por unidade/faixa, algoritmo com `distance_m` e `time_s`, taxa de horário de pico e outras regras. Valor mínimo exige configuração por algoritmo ou desenvolvimento específico; não presumir que já exista um campo universal.

Exibir ao passageiro o preço estimado, sua composição e a regra do preço final. Se a configuração recalcular no fim, informar essa condição antes da confirmação. Persistir a cotação aceita na ordem. A taxa do aplicativo no cartão é um componente separado, mostrado antes da aceitação e incluído no total a cobrar; a cobrança por Pix diretamente ao motorista exige tratamento próprio e não deve ser confundida com `cod_amount` de encomenda.

## Proposta manual: contrato mínimo

Os dois caminhos fazem parte do produto:

- **Motorista inicia:** no Navigator, cria origem, destino e valor, escolhe o passageiro e envia uma proposta. A criação não confirma nem inicia a corrida. O passageiro recebe a proposta no Passenger e aceita ou recusa.
- **Passageiro inicia:** no Passenger, solicita a corrida e pode receber uma proposta de valor do motorista no Navigator. Essa resposta requer aceite do passageiro antes de vincular o novo preço. A cotação automática continua disponível como modalidade própria; a proposta manual não altera silenciosamente a cotação original.

Ambos convergem no mesmo registro de proposta, validação de identidade, consentimento, pagamento e histórico. Uma solicitação pendente de proposta não deve entrar no fluxo atual de `dispatch` que permite ao motorista iniciar a viagem apenas aceitando uma oferta de trabalho.

1. Motorista autenticado e autorizado cria uma proposta vinculada a uma ordem da mesma empresa, com origem, destino, moeda BRL, preço da corrida em centavos, categoria, prazo de validade e identificador de idempotência. Nunca aceitar valor, motorista ou cliente enviado pelo aplicativo sem validar identidade e vínculo no servidor.
2. Servidor guarda a proposta em `pending`, calcula separadamente eventual taxa do aplicativo e entrega ao passageiro identificado. Enviar SMS/push apenas como aviso; o link, por si só, não aceita o preço. Uma ordem criada pelo motorista deve aguardar aceite e não entrar na rota como corrida confirmada antes disso.
3. Passageiro autenticado vê preço da corrida, taxa e total, além de origem e destino, e escolhe **Aceitar** ou **Recusar**. A decisão é registrada uma só vez, com horário, identidade e versão da proposta. Proposta vencida, revogada, de outra empresa ou alterada exige novo aceite.
4. No aceite, o servidor vincula o preço à ordem e resolve o pagamento. Para cartão, validar a cobrança/autorização para o total aceito antes do início conforme a integração escolhida. Para Pix direto ao motorista, registrar apenas o método e o estado apropriado, sem afirmar que o aplicativo recebeu o dinheiro.
5. A liquidação da proposta aceita **não** deve usar `reprice_on_completion` como se fosse tarifa automática. Mudança de destino, parada ou preço requer nova proposta e aceite; o histórico preserva preço e decisões anteriores. Cancelamento e expiração liberam a ordem sem cobrança indevida.

Estados sugeridos: `pending` → `accepted` / `declined` / `expired` / `revoked`. Garantir transições atômicas, autorização por motorista/passageiro, limites de valor configuráveis pela empresa e trilha de auditoria. As APIs e telas só devem ser consideradas concluídas depois de testes de concorrência, permissão cruzada, pagamento e reconciliação.

## Pendências de decisão

- Parâmetros concretos e limites de preço por categoria/área; política para pedágios, espera, mudança de rota e cancelamento.
- Taxa do aplicativo e provedor de cartão, inclusive quem recebe e repassa o valor da corrida.
