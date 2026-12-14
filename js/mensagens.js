/*
 * Banco de mensagens do Caça ao Phishing.
 *
 * TODAS as marcas, pessoas, números e domínios são FICTÍCIOS.
 * Domínios terminam sempre em .exemplo ou .test (não existem na internet).
 *
 * Como marcar uma pista dentro de qualquer campo de texto:
 *   [[trecho do texto|tipo]]
 * Tipos de pista: remetente, link, urgencia, dados, dinheiro, oferta, contato, anexo
 * Tipo especial (NÃO é pista, só aparece como link azul): linkok
 *
 * Campos por canal:
 *   sms   -> de, info, corpo
 *   chat  -> de, info, corpo (balões separados por linha em branco)
 *   email -> de, info (endereço), assunto, corpo
 *   dm    -> de, info, corpo
 *   web   -> url, titulo, corpo, campos (lista de campos de formulário de mentira)
 *   qr    -> de (onde está o QR), corpo (texto do cartaz), scan (o que aparece ao escanear)
 * Opcional em todos: contexto (a situação, aparece em itálico e não é clicável)
 */
var TIPOS_PISTA = {
  remetente: { icone: '👤', nome: 'Remetente ou recebedor estranho' },
  link: { icone: '🔗', nome: 'Link ou endereço falso' },
  urgencia: { icone: '⏰', nome: 'Pressa, susto ou ameaça' },
  dados: { icone: '🔑', nome: 'Pede senha, código ou dados' },
  dinheiro: { icone: '💸', nome: 'Pede dinheiro ou Pix' },
  oferta: { icone: '🎁', nome: 'Bom demais pra ser verdade' },
  contato: { icone: '📞', nome: 'Telefone pra você ligar' },
  anexo: { icone: '📎', nome: 'Anexo perigoso' }
};

var CANAIS = {
  sms: '📱 SMS',
  chat: '💬 App de mensagem',
  email: '✉️ E-mail',
  dm: '📸 Rede social (DM)',
  web: '🌐 Navegador',
  qr: '🔳 QR code'
};

var MENSAGENS = [
  /* ===================== NÍVEL 1 · FÁCIL ===================== */
  {
    id: 'f-taxa-entrega', nivel: 1, canal: 'sms', golpe: true,
    de: 'ENTREGAS JÁ', info: 'Número: 29784',
    contexto: 'Você não comprou nada pela internet nas últimas semanas.',
    corpo: 'ENTREGAS JA: Sua encomenda esta RETIDA. [[Pague a taxa de R$ 2,49|dinheiro]] [[em até 24h ou ela será devolvida|urgencia]]: [[entregasja-taxa.exemplo/pagar|link]]',
    dicas: [
      'Taxa surpresa de entrega é um dos golpes mais comuns do Brasil, e você nem estava esperando encomenda.',
      'O endereço "entregasja-taxa.exemplo" não é o site oficial da empresa.',
      '"Em até 24h" é pressão pra você pagar sem pensar.'
    ]
  },
  {
    id: 'f-primo-pix', nivel: 1, canal: 'chat', golpe: true,
    de: '[[+55 11 9xxxx-4821|remetente]]', info: 'Número não salvo nos seus contatos',
    corpo: 'E aí! Aqui é o Gabriel, seu primo 😅 Troquei de número, salva esse aí.\n\n[[Preciso de um Pix de R$ 200|dinheiro]] [[urgente, é pra agora|urgencia]]. Amanhã te devolvo, juro!',
    dicas: [
      'Número desconhecido dizendo ser alguém da família: clássico golpe do "troquei de número".',
      'Pedido de dinheiro com urgência logo na primeira conversa.',
      'Como checar: ligue ou mande mensagem pro número ANTIGO da pessoa antes de qualquer Pix.'
    ]
  },
  {
    id: 'f-blockcraft-ban', nivel: 1, canal: 'email', golpe: true,
    de: 'Suporte BlockCraft', info: '[[suporte@blockcraft-seguranca.exemplo|remetente]]',
    assunto: '[[URGENTE: sua conta será BANIDA em 24 horas|urgencia]]',
    corpo: 'Detectamos atividade suspeita na sua conta.\n[[Confirme seu usuário e senha|dados]] para evitar o banimento: [[blockcraft-seguranca.exemplo/login|link]]',
    dicas: [
      'Ameaça e pressa ("banida em 24 horas") pra você agir no susto.',
      'Nenhum jogo ou site sério pede sua senha por e-mail.',
      'O endereço do remetente e o link não são do site oficial do jogo.'
    ]
  },
  {
    id: 'f-sorteio-celular', nivel: 1, canal: 'dm', golpe: true,
    de: '[[@promo.celulares.oficiaal|remetente]]', info: 'Perfil criado há 3 dias',
    corpo: '🎉🎉 PARABÉNS!!! [[Você foi sorteado(a) e ganhou um celular novo!|oferta]]\n\nPara receber, é só [[pagar o frete de R$ 39,90|dinheiro]] no [[link da bio|link]] 📲',
    dicas: [
      'Você não participou de sorteio nenhum. Como ganhou?',
      'Prêmio de verdade não cobra "frete" antes.',
      'Perfil novo, com nome esquisito ("oficiaal" com dois "a").'
    ]
  },
  {
    id: 'f-renda-extra', nivel: 1, canal: 'chat', golpe: true,
    de: '[[Vagas Rápidas 💰|remetente]]', info: 'Grupo "Renda Extra Fácil": você foi adicionado(a) por um número desconhecido',
    corpo: '[[Ganhe R$ 300 POR DIA só curtindo vídeos!|oferta]] 🤑\n\n[[Últimas vagas, corre!|urgencia]] Para liberar seu acesso, [[pague R$ 50 de cadastro|dinheiro]].',
    dicas: [
      'Dinheiro fácil demais pra ser verdade.',
      'Emprego de verdade não cobra pra você começar a trabalhar.',
      '"Últimas vagas" é pressão pra você não pensar direito.'
    ]
  },
  {
    id: 'f-gemas-gratis', nivel: 1, canal: 'sms', golpe: true,
    de: '[[+55 21 9xxxx-0007|remetente]]', info: 'Número desconhecido',
    corpo: 'Arena Zênite: [[voce ganhou 10.000 GEMAS GRATIS!!!|oferta]] Resgata em [[arena-gemas-gratis.exemplo|link]] [[com seu login e senha do jogo|dados]]',
    dicas: [
      'Moeda de jogo "grátis" é a isca preferida pra roubar contas.',
      'Pede login e senha: quem pega isso fica com a sua conta.',
      'Um jogo não manda SMS de um celular comum.'
    ]
  },
  {
    id: 'f-pagina-falsa', nivel: 1, canal: 'web', golpe: true,
    contexto: 'Você clicou num link que chegou por SMS.',
    url: '[[http://bancoaurora.atualiza-cadastro.exemplo/acesso|link]]',
    titulo: 'Banco Aurora: atualização obrigatória',
    corpo: '[[Seu acesso será BLOQUEADO hoje!|urgencia]]\n[[Digite a senha do cartão e o código que chegou por SMS|dados]] para continuar.',
    campos: ['Senha do cartão', 'Código do SMS'],
    dicas: [
      'O navegador avisa "Não seguro" e o endereço não termina no site do banco.',
      'Banco nunca pede senha do cartão E código do SMS juntos.',
      'Você chegou aqui por um link de mensagem, e não digitando o endereço.'
    ]
  },
  {
    id: 'f-reuniao-pais', nivel: 1, canal: 'email', golpe: false,
    de: 'Secretaria · E.M. Horizonte', info: 'secretaria@emhorizonte.edu.exemplo',
    assunto: 'Reunião de pais: dia 12, às 18h',
    corpo: 'Olá, famílias! A reunião de pais será no dia 12, às 18h, no pátio. Contamos com a presença de vocês.\nAtenciosamente, Secretaria.',
    dicas: [
      'Remetente conhecido, com o endereço oficial da escola.',
      'Não pede senha, dinheiro nem dados.',
      'Não tem link nem anexo.'
    ]
  },
  {
    id: 'f-codigo-pedido', nivel: 1, canal: 'sms', golpe: false,
    de: 'Verificação', info: 'Número: 31415',
    contexto: 'Você acabou de pedir um código para entrar no app de mensagens.',
    corpo: 'Seu código de acesso é 482913. Não compartilhe este código com ninguém.',
    dicas: [
      'Foi você mesmo que pediu o código agora há pouco.',
      'A mensagem manda NÃO compartilhar e não tem link.',
      'Atenção: se alguém te pedir esse código depois, AÍ é golpe!'
    ]
  },
  {
    id: 'f-amigo-trabalho', nivel: 1, canal: 'chat', golpe: false,
    de: 'Lucas 9ºB', info: 'Contato salvo · vocês conversam sempre',
    corpo: 'Bora fazer o trabalho de ciências amanhã depois da aula?\n\nEu levo a cartolina, você leva as canetinhas 🖍️',
    dicas: [
      'Contato salvo, que você já conhece.',
      'O assunto bate com a sua rotina (trabalho da escola).',
      'Não pede dinheiro, senha nem tem link.'
    ]
  },
  {
    id: 'f-prof-atividade', nivel: 1, canal: 'email', golpe: false,
    de: 'Prof.ª Carla (Matemática)', info: 'carla.souza@emhorizonte.edu.exemplo',
    assunto: 'Atividade de frações',
    corpo: 'Turma, a atividade de frações já está na EduNuvem, a plataforma da escola. Entrem pelo app, como sempre.\nDúvidas, me procurem na aula!',
    dicas: [
      'Professora conhecida, com e-mail oficial da escola.',
      'Manda entrar pelo caminho de sempre (o app), sem link.',
      'Não pede senha nem dinheiro.'
    ]
  },
  {
    id: 'f-loja-carrinho', nivel: 1, canal: 'web', golpe: false,
    contexto: 'Você digitou o endereço da loja que sua família sempre usa.',
    url: 'https://www.megapreco.exemplo/carrinho',
    titulo: 'MegaPreço: seu carrinho',
    corpo: 'Fone de ouvido sem fio: R$ 89,90.\nEscolha a forma de pagamento para finalizar.',
    campos: ['Forma de pagamento'],
    dicas: [
      'Foi você quem digitou o endereço, em vez de clicar em link de mensagem.',
      'O endereço está certinho e tem o cadeado (conexão protegida).',
      'O cadeado sozinho não garante nada, mas aqui todas as pistas batem.'
    ]
  },

  /* ===================== NÍVEL 2 · MÉDIO ===================== */
  {
    id: 'm-falsa-central', nivel: 2, canal: 'sms', golpe: true,
    de: 'BANCO AURORA', info: 'Número: 27420',
    corpo: '[[Compra de R$ 1.200,00 APROVADA|urgencia]] em LOJA ONLINE. Se nao reconhece, [[ligue AGORA para 0800 555 0199|contato]].',
    dicas: [
      'O susto da compra alta é proposital, pra você ligar sem pensar.',
      'O golpe está no telefone: quem atende é o golpista, fingindo ser do banco.',
      'Como checar: ligue só no número que está atrás do cartão ou abra o app do banco.',
      'Sim, o SMS veio do mesmo número que o banco usa: golpista consegue disfarçar o remetente de SMS.'
    ]
  },
  {
    id: 'm-link-encurtado', nivel: 2, canal: 'chat', golpe: true,
    de: 'Bia 9ºA', info: 'Contato salvo',
    corpo: '[[MEU DEUS olha essa foto sua que tá rodando no grupo 😱😱|urgencia]]\n\n[[encurta.exemplo/f0t0-sua|link]]',
    dicas: [
      'Até contato conhecido pode ter a conta invadida e mandar golpe.',
      'Link encurtado esconde o endereço de verdade.',
      'Curiosidade e vergonha são iscas fortes. Na dúvida, pergunte pra Bia por outro meio.'
    ]
  },
  {
    id: 'm-vaga-aprendiz', nivel: 2, canal: 'email', golpe: true,
    de: 'RH Jovem Talento', info: '[[vagas.jovemtalento@caixapostal.exemplo|remetente]]',
    assunto: 'Você foi aprovado(a) para Jovem Aprendiz!',
    corpo: 'Parabéns! [[Seu perfil foi aprovado sem entrevista.|oferta]]\nPara garantir a vaga, [[envie foto do RG, do CPF e uma selfie|dados]] e [[pague R$ 35 do uniforme via Pix|dinheiro]] [[até hoje às 18h|urgencia]].',
    dicas: [
      'Aprovado sem entrevista, numa vaga que você nem lembra de ter se candidatado?',
      'Empresa séria não cobra uniforme antes de contratar.',
      'Foto de documento + selfie servem pra abrir conta e fazer dívida no seu nome.'
    ]
  },
  {
    id: 'm-suporte-jogo', nivel: 2, canal: 'dm', golpe: true,
    de: '[[@arena.zenite.suporte_|remetente]]', info: 'Perfil sem selo · 48 seguidores',
    corpo: 'Oi! Aqui é do suporte oficial do Arena Zênite 👋\n\nSua conta foi denunciada e [[vai ser suspensa em 2h|urgencia]]. Pra provar que é você, [[me manda o código que chegou no seu SMS|dados]].',
    dicas: [
      'Suporte de jogo não chama ninguém por DM de rede social.',
      'O código do SMS é a chave da sua conta: quem tem ele, entra.',
      'Perfil com poucos seguidores e "_" no final imitando o oficial.'
    ]
  },
  {
    id: 'm-qr-onibus', nivel: 2, canal: 'qr', golpe: true,
    de: 'Cartaz colado por cima de outro, no ponto de ônibus',
    corpo: 'RECARGA DO CARTÃO TRANSPORTE\n[[50% OFF só hoje!|oferta]] Escaneie e pague no Pix.',
    scan: 'Abrir [[recarga-transporte-desconto.exemplo/pix|link]]?',
    dicas: [
      'QR code também pode levar pra golpe, e você não vê o endereço antes de escanear.',
      'Cartaz colado por cima de outro é sinal de armadilha.',
      'Desconto enorme "só hoje" é isca. Recarga se faz no app ou no posto oficial.'
    ]
  },
  {
    id: 'm-virus-suporte', nivel: 2, canal: 'email', golpe: true,
    de: 'Central de Segurança do Computador', info: '[[alerta@protecao-pc.exemplo|remetente]]',
    assunto: '[[⚠️ Vírus detectado! 3 ameaças encontradas|urgencia]]',
    corpo: 'Seu computador está infectado.\nPara remover agora, [[abra o anexo Limpeza_Rapida.exe|anexo]] ou [[ligue para nosso técnico: (11) 5555-0142|contato]].',
    dicas: [
      'Ninguém de fora consegue "ver" vírus no seu computador e te mandar e-mail.',
      'Arquivo .exe em anexo pode ser justamente o vírus.',
      'Falso suporte técnico pede pra você ligar ou instalar programa de acesso remoto.'
    ]
  },
  {
    id: 'm-visitante-premiado', nivel: 2, canal: 'web', golpe: true,
    contexto: 'Uma janela abriu sozinha enquanto você via um site de vídeos.',
    url: '[[http://premio-visitante.exemplo/ganhou|link]]',
    titulo: '🎉 Você é o visitante nº 1.000.000!',
    corpo: '[[Ganhe um videogame novinho!|oferta]]\nPara receber, [[preencha nome, endereço e o número do cartão da sua família|dados]].\n[[Oferta expira em 04:59|urgencia]]',
    campos: ['Nome completo', 'Endereço', 'Número do cartão'],
    dicas: [
      'Janela que abre sozinha prometendo prêmio é golpe quase sempre.',
      'Pede número de cartão pra "entregar um presente".',
      'O cronômetro é só pressão de mentira.'
    ]
  },
  {
    id: 'm-banco-compra-ok', nivel: 2, canal: 'sms', golpe: false,
    de: 'BANCO AURORA', info: 'Número: 27420',
    contexto: 'Você acabou de comprar um lanche na padaria com o cartão.',
    corpo: 'Banco Aurora: compra de R$ 15,90 em PADARIA PAO QUENTE aprovada no cartao final 3321. Duvidas? Use o app ou o numero atras do seu cartao.',
    dicas: [
      'A compra bate com o que você acabou de fazer.',
      'Não tem link e não manda ligar pra número desconhecido.',
      'Orienta a usar o app ou o telefone do cartão, que são os caminhos seguros.'
    ]
  },
  {
    id: 'm-pedido-saiu', nivel: 2, canal: 'email', golpe: false,
    de: 'Entregas Já', info: 'avisos@entregasja.exemplo',
    contexto: 'Você comprou um fone na MegaPreço semana passada.',
    assunto: 'Seu pedido saiu para entrega',
    corpo: 'Olá! Seu pedido #48213 da MegaPreço saiu para entrega e chega hoje até as 20h.\nAcompanhe pelo app da Entregas Já. Nós nunca cobramos taxas por mensagem.',
    dicas: [
      'Você estava esperando essa entrega.',
      'Endereço oficial da empresa, sem nada a mais no nome.',
      'Não pede pagamento nem tem link. Manda usar o app.'
    ]
  },
  {
    id: 'm-grupo-turma', nivel: 2, canal: 'chat', golpe: false,
    de: 'Avisos 9ºB', info: 'Mensagem da Prof.ª Carla · contato salvo',
    corpo: 'Pessoal, amanhã a aula de Educação Física vai ser na quadra coberta.\n\nTragam garrafinha de água! 💧',
    dicas: [
      'Grupo da turma, mensagem de professora conhecida.',
      'Informação do dia a dia, sem pedido nenhum.',
      'Sem link, sem pressa, sem dinheiro.'
    ]
  },
  {
    id: 'm-amiga-desenho', nivel: 2, canal: 'dm', golpe: false,
    de: '@mari.desenhos', info: 'Sua amiga da escola · vocês se seguem há 2 anos',
    corpo: 'Terminei aquele desenho que você pediu!! 🎨\n\nTe mostro amanhã no intervalo',
    dicas: [
      'Perfil que você conhece há tempos.',
      'Conversa normal, sem pedido estranho.',
      'Não tem link nem oferta.'
    ]
  },
  {
    id: 'm-plataforma-escola', nivel: 2, canal: 'web', golpe: false,
    contexto: 'Você abriu o favorito que a escola ensinou a salvar no navegador.',
    url: 'https://escola.edunuvem.exemplo/entrar',
    titulo: 'EduNuvem: E.M. Horizonte',
    corpo: 'Entre com o usuário e a senha que a escola te passou.',
    campos: ['Usuário', 'Senha'],
    dicas: [
      'Você chegou aqui pelo favorito, não por link de mensagem.',
      'O final do endereço é "edunuvem.exemplo", o site oficial da plataforma.',
      'Pedir senha na página certa, que VOCÊ abriu, é normal.'
    ]
  },

  /* ===================== NÍVEL 3 · DIFÍCIL ===================== */
  {
    id: 'd-atualizacao-cadastral', nivel: 3, canal: 'email', golpe: true,
    de: 'Banco Aurora', info: '[[atendimento@bancoaurora-clientes.exemplo|remetente]]',
    assunto: 'Atualização cadastral',
    corpo: 'Prezado(a) cliente,\nEm cumprimento às novas normas, pedimos que atualize seus dados cadastrais. O procedimento leva menos de 2 minutos.\nAcesse: [[bancoaurora-clientes.exemplo/atualizar|link]]\nCaso a atualização não seja feita [[até 15/12, alguns serviços podem ficar indisponíveis|urgencia]].\nAtenciosamente, Equipe Banco Aurora.',
    dicas: [
      'Português perfeito e tom calmo NÃO garantem nada.',
      '"bancoaurora-clientes.exemplo" é outro site: o oficial seria só "bancoaurora.exemplo".',
      'A ameaça é suave ("podem ficar indisponíveis"), mas continua sendo pressão.'
    ]
  },
  {
    id: 'd-reagendar-entrega', nivel: 3, canal: 'sms', golpe: true,
    de: 'Entregas Já', info: 'Número: 29784',
    contexto: 'Você ESTÁ esperando uma encomenda da MegaPreço.',
    corpo: 'Entregas Já: não conseguimos entregar seu pedido por endereço incompleto. Reagende em [[entregasja.reagendar.exemplo|link]] [[(taxa de reagendamento: R$ 1,99)|dinheiro]]',
    dicas: [
      'O golpista acerta quando você está esperando encomenda: é sorte dele, não prova de nada.',
      'O que vale é o FINAL do endereço: "entregasja.reagendar.exemplo" pertence a "reagendar.exemplo".',
      'Taxinha pequena é pra você não desconfiar. O objetivo é pegar os dados do cartão.'
    ]
  },
  {
    id: 'd-anuncio-clonado', nivel: 3, canal: 'web', golpe: true,
    contexto: 'Você chegou aqui clicando no primeiro resultado da busca, marcado como "Patrocinado".',
    url: '[[https://www.bancoaur0ra.exemplo/entrar|link]]',
    titulo: 'Banco Aurora',
    corpo: 'Acesse sua conta.\nInforme agência, conta, [[senha de 6 dígitos e o código do token|dados]].',
    campos: ['Agência', 'Conta', 'Senha', 'Código do token'],
    dicas: [
      'Repare: "aur0ra" com ZERO no lugar da letra O.',
      'O cadeado aparece, mas golpista também consegue cadeado. Ele só diz que a conexão é protegida, não que o site é confiável.',
      'Anúncio patrocinado pode ser golpe. Digite o endereço ou use o app.'
    ]
  },
  {
    id: 'd-tia-boleto', nivel: 3, canal: 'chat', golpe: true,
    de: 'Tia Rose 🌻', info: '[[Número não salvo · usa a foto de perfil da sua tia|remetente]]',
    corpo: 'Oi, meu amor! Tô com número novo, o outro deu problema. Salva aí 😘\n\nMe faz um favor? Tô sem acesso ao app do banco e [[preciso pagar um boleto ainda hoje|urgencia]].\n\n[[Paga pra mim no Pix? Te passo a chave|dinheiro]], amanhã devolvo certinho.',
    dicas: [
      'Foto e jeito de falar são fáceis de copiar das redes sociais.',
      'Número novo + pedido de dinheiro = confirme ligando pro número antigo.',
      'Desculpa convincente ("sem acesso ao app") é parte do roteiro do golpe.'
    ]
  },
  {
    id: 'd-qr-lanchonete', nivel: 3, canal: 'qr', golpe: true,
    de: 'Adesivo de QR code colado em cima do cardápio da Lanches da Praça',
    corpo: 'PAGUE PELO QR E [[GANHE 10% DE DESCONTO|oferta]]',
    scan: 'Pix de R$ 18,00 para [[J. S. SERVICOS DIGITAIS|remetente]]',
    dicas: [
      'Antes de confirmar um Pix, SEMPRE leia o nome de quem vai receber.',
      'O recebedor não tem nada a ver com a lanchonete.',
      'Adesivo colado por cima do original é truque comum de QR falso.'
    ]
  },
  {
    id: 'd-loja-falsa-dm', nivel: 3, canal: 'dm', golpe: true,
    de: '[[@megapreco.ofertas|remetente]]', info: 'Conta criada este mês · 120 seguidores',
    corpo: 'Oi! Vi que você curtiu nosso post 💛\n\n[[Fone sem fio de R$ 89,90 por R$ 19,90|oferta]], só pra seguidores.\n\nPagamento [[só no Pix, direto na minha chave pessoal|dinheiro]]. Seguro o seu [[até hoje à noite|urgencia]] 😉',
    dicas: [
      'Perfil novo usando o nome de uma loja conhecida.',
      'Loja de verdade não pede Pix pra chave pessoal de alguém.',
      'Preço 80% menor é bom demais pra ser verdade.'
    ]
  },
  {
    id: 'd-caixa-cheia', nivel: 3, canal: 'email', golpe: true,
    de: 'EduNuvem', info: '[[no-reply@edunuvem-suporte.exemplo|remetente]]',
    assunto: 'Sua caixa de entrada está 98% cheia',
    corpo: 'Olá, estudante.\nSua conta da escola atingiu 98% do armazenamento. Para evitar a perda de arquivos, [[confirme seu login da escola|dados]] no endereço abaixo:\n[[edunuvem-suporte.exemplo/validar|link]]',
    dicas: [
      'O site oficial da plataforma é "edunuvem.exemplo". O "-suporte" faz ser outro site.',
      'Pedir pra "confirmar login" por link é a forma mais comum de roubar conta.',
      'Na dúvida, entre pelo app ou favorito de sempre e veja se o aviso aparece lá.'
    ]
  },
  {
    id: 'd-cartao-vence', nivel: 3, canal: 'email', golpe: false,
    de: 'Banco Aurora', info: 'avisos@bancoaurora.exemplo',
    contexto: 'Seu responsável tem conta no Banco Aurora.',
    assunto: 'Seu cartão vence este mês',
    corpo: 'Olá! O cartão final 3321 vence em 30/12. O novo cartão será enviado para o endereço cadastrado, sem custo.\nNão pedimos senhas, códigos ou dados por e-mail, SMS ou telefone. Dúvidas? Use o app do Banco Aurora.',
    dicas: [
      'Endereço oficial do banco, sem nada a mais no nome.',
      'Não tem link, não pede dados nem dinheiro.',
      'O próprio e-mail lembra que o banco nunca pede senha. Isso é sinal de mensagem legítima.'
    ]
  },
  {
    id: 'd-pedido-confirmado', nivel: 3, canal: 'sms', golpe: false,
    de: 'MegaPreço', info: 'Número: 30310',
    contexto: 'Você acabou de fazer um pedido no site da MegaPreço.',
    corpo: 'MegaPreço: pedido #48213 confirmado! Acompanhe em [[megapreco.exemplo/pedidos|linkok]]. Nunca pedimos pagamento por SMS.',
    dicas: [
      'Nem todo link é golpe: este é o endereço oficial da loja, sem nada a mais.',
      'Você tinha acabado de fazer o pedido, então a mensagem faz sentido.',
      'Não pede dinheiro, senha nem dados.'
    ]
  },
  {
    id: 'd-pai-excursao', nivel: 3, canal: 'chat', golpe: false,
    de: 'Pai', info: 'Contato salvo há anos',
    contexto: 'A escola pediu R$ 15 da excursão e você pediu pro seu pai ontem.',
    corpo: 'Mandei o Pix de R$ 15 da excursão pra você.\n\nConfere no app se caiu, tá? 👍',
    dicas: [
      'Contato salvo há anos, e o assunto foi combinado ontem.',
      'Ele está MANDANDO dinheiro, não pedindo.',
      'O jeito certo de conferir é exatamente o que ele disse: olhar no app.'
    ]
  },
  {
    id: 'd-login-longo', nivel: 3, canal: 'web', golpe: false,
    contexto: 'Você digitou o endereço do banco na barra do navegador.',
    url: 'https://conta.bancoaurora.exemplo/entrar?origem=web',
    titulo: 'Banco Aurora',
    corpo: 'Digite sua agência e conta.\nA senha será pedida na próxima etapa, no teclado virtual.',
    campos: ['Agência', 'Conta'],
    dicas: [
      'Endereço comprido não é problema: o que importa é que ele termina em "bancoaurora.exemplo".',
      '"conta." antes do nome é só uma parte do site oficial.',
      'Foi você quem digitou o endereço.'
    ]
  },
  {
    id: 'd-qr-oficial', nivel: 3, canal: 'qr', golpe: false,
    de: 'QR code impresso na comanda que o caixa da Lanches da Praça te entregou',
    corpo: 'PAGUE AQUI COM PIX',
    scan: 'Pix de R$ 18,00 para LANCHES DA PRACA LTDA',
    dicas: [
      'O QR veio impresso na comanda, direto do caixa.',
      'O nome de quem recebe é a própria lanchonete.',
      'O valor bate com o que você pediu.'
    ]
  }
];

if (typeof module !== 'undefined') module.exports = { MENSAGENS: MENSAGENS, TIPOS_PISTA: TIPOS_PISTA, CANAIS: CANAIS };
