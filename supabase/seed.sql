-- =============================================================================
-- UNES UNIVERSIDADE — DADOS INICIAIS (SEED)
-- Categorias, 12 Cursos, Disciplinas, Grades Curriculares, Notícias e Eventos
-- Idempotente e seguro para reexecução sem apagar dados existentes.
-- =============================================================================

-- 1. CATEGORIAS DE CURSOS
insert into public.categorias_cursos (slug, nome, descricao, ordem, ativo)
values
  ('graduacao', 'Graduação', 'Construa uma base sólida e desenvolva competências para o mercado de TI.', 1, true),
  ('pos-graduacao', 'Pós-graduação', 'Aprofunde seus conhecimentos e especialize-se em tecnologias emergentes.', 2, true),
  ('tecnico', 'Técnico', 'Aprenda na prática e prepare-se para ingressar no mercado de trabalho.', 3, true)
on conflict (slug) do update set
  nome = excluded.nome,
  descricao = excluded.descricao,
  ordem = excluded.ordem;

-- 2. OS 12 CURSOS OFICIAIS
with cats as (
  select id, slug from public.categorias_cursos
)
insert into public.cursos (
  categoria_id, slug, nome, tipo_formacao, duracao, descricao, apresentacao,
  objetivos, modalidade_proposta, turno_padrao, perfil_profissional,
  areas_atuacao, competencias, mercado_trabalho, faqs, icone, ativo, ordem
)
values
  -- GRADUAÇÃO (1 a 6)
  (
    (select id from cats where slug = 'graduacao'),
    'analise-e-desenvolvimento-de-sistemas',
    'Análise e Desenvolvimento de Sistemas',
    'Tecnólogo',
    '2,5 anos',
    'Desenvolvimento web, aplicativos, bancos de dados e engenharia de software.',
    'O curso superior de tecnologia em Análise e Desenvolvimento de Sistemas forma profissionais focados no ciclo completo de construção de aplicações digitais, unindo prática intensiva em laboratório, modelagem de dados e arquitetura moderna.',
    array[
      'Projetar e implementar sistemas web e aplicações móveis com boas práticas.',
      'Modelar bancos de dados relacionais e não relacionais de alto desempenho.',
      'Aplicar metodologias ágeis, testes automatizados e controle de versão.'
    ],
    'Presencial no Campus Betim (MG) com projetos integradores semestrais (proposta demonstrativa).',
    'Manhã ou Noite',
    'Profissional versátil capaz de traduzir demandas de negócio em software confiável, escalável e de fácil manutenção.',
    array['Desenvolvimento Full-Stack', 'Engenharia de Aplicativos Móveis', 'Administração de Bancos de Dados', 'Qualidade e Testes de Software'],
    array['Lógica e Estruturas de Dados', 'APIs REST e Arquitetura Web', 'Modelagem SQL e NoSQL', 'DevOps e Integração Contínua'],
    'A região metropolitana de Belo Horizonte e o polo industrial de Betim demandam continuamente analistas de sistemas para modernização corporativa, automação comercial e produtos digitais.',
    '[{"pergunta":"Qual o foco principal do curso tecnólogo?","resposta":"Formação prática e direcionada ao desenvolvimento de aplicações, permitindo ingresso ágil no setor de tecnologia."},{"pergunta":"A matriz curricular apresentada é definitiva?","resposta":"Trata-se de uma proposta curricular demonstrativa estruturada para fins acadêmicos deste portal."}]'::jsonb,
    'git-branch',
    true,
    1
  ),
  (
    (select id from cats where slug = 'graduacao'),
    'ciencia-da-computacao',
    'Ciência da Computação',
    'Bacharelado',
    '4 anos',
    'Algoritmos, inteligência artificial, computação e pesquisa aplicada.',
    'O bacharelado em Ciência da Computação oferece formação científica e tecnológica aprofundada nos fundamentos matemáticos, algorítmicos e computacionais que sustentam inovações em inteligência artificial, sistemas distribuídos e computação avançada.',
    array[
      'Dominar algoritmos complexos, teoria da computação e estruturas avançadas.',
      'Desenvolver soluções baseadas em inteligência artificial e aprendizado de máquina.',
      'Conduzir pesquisa aplicada e inovação tecnológica em ambientes acadêmicos e corporativos.'
    ],
    'Presencial no Campus Betim (MG) com iniciação científica e laboratórios de computação (proposta demonstrativa).',
    'Manhã ou Noite',
    'Cientista e desenvolvedor preparado para resolver desafios computacionais complexos, criar novos algoritmos e liderar iniciativas de pesquisa aplicada.',
    array['Inteligência Artificial e Ciência de Dados', 'Pesquisa e Desenvolvimento (P&D)', 'Engenharia de Compiladores e Sistemas', 'Arquitetura de Computação em Nuvem'],
    array['Algoritmos e Complexidade', 'Cálculo e Álgebra Linear Aplicada', 'Sistemas Operacionais e Redes', 'Aprendizado de Máquina'],
    'Empresas de tecnologia, centros de pesquisa e startups buscam bacharéis com sólida base teórica para atuar no desenvolvimento de plataformas inteligentes e sistemas críticos.',
    '[{"pergunta":"Qual a diferença para Engenharia de Software?","resposta":"Ciência da Computação aprofunda fundamentos teóricos, algoritmos e computação científica; Engenharia de Software enfatiza ciclo de vida, processos e arquitetura de produtos."},{"pergunta":"O curso contempla Inteligência Artificial?","resposta":"Sim, a matriz demonstrativa inclui fundamentos de aprendizado de máquina e ciência de dados."}]'::jsonb,
    'cpu',
    true,
    2
  ),
  (
    (select id from cats where slug = 'graduacao'),
    'sistemas-de-informacao',
    'Sistemas de Informação',
    'Bacharelado',
    '4 anos',
    'Tecnologia, gestão, processos empresariais e transformação digital.',
    'O bacharelado em Sistemas de Informação conecta tecnologia da informação e gestão estratégica, preparando profissionais para desenhar fluxos digitais, governança de TI e sistemas corporativos integrados.',
    array[
      'Alinhar soluções de tecnologia aos objetivos estratégicos das organizações.',
      'Gerenciar projetos de transformação digital, dados e processos empresariais.',
      'Implementar sistemas corporativos seguros e orientados a indicadores.'
    ],
    'Presencial no Campus Betim (MG) com estudos de caso corporativos (proposta demonstrativa).',
    'Noite',
    'Profissional híbrido com visão de negócios e domínio técnico para atuar como ponte entre áreas corporativas e equipes de engenharia.',
    array['Gestão de Projetos e Produtos Digitais', 'Análise de Negócios e BI', 'Governança de TI', 'Consultoria em Sistemas Corporativos'],
    array['Modelagem de Processos (BPMN)', 'Engenharia de Requisitos', 'Análise de Dados Gerenciais', 'Gestão Ágil e Governança'],
    'Indústrias, empresas de logística e organizações de serviços em Betim e região demandam especialistas em sistemas integrados e inteligência de negócios.',
    '[{"pergunta":"O curso exige perfil voltado apenas à programação?","resposta":"Não. Embora envolva desenvolvimento de sistemas, o curso equilibra programação, gestão de processos e estratégia organizacional."},{"pergunta":"Qual a duração proposta?","resposta":"4 anos (8 semestres letivos) em proposta demonstrativa."}]'::jsonb,
    'layout-grid',
    true,
    3
  ),
  (
    (select id from cats where slug = 'graduacao'),
    'redes-de-computadores',
    'Redes de Computadores',
    'Tecnólogo',
    '2,5 anos',
    'Infraestrutura, servidores, redes e computação em nuvem.',
    'O curso superior de tecnologia em Redes de Computadores capacita especialistas no planejamento, implantação e operação de infraestruturas de conectividade, servidores Linux/Windows e ambientes híbridos em nuvem.',
    array[
      'Projetar arquiteturas de redes corporativas de alta disponibilidade.',
      'Administrar servidores, serviços de diretório, virtualização e contêineres.',
      'Monitorar desempenho e assegurar continuidade operacional em nuvem.'
    ],
    'Presencial no Campus Betim (MG) com laboratórios de infraestrutura e roteamento (proposta demonstrativa).',
    'Noite',
    'Especialista em infraestrutura preparado para manter ambientes conectados, escaláveis e resilientes.',
    array['Administração de Redes e Datacenters', 'Computação em Nuvem e Virtualização', 'Suporte Nível Avançado (NOC)', 'Infraestrutura como Código'],
    array['Protocolos TCP/IP e Roteamento', 'Administração Linux e Serviços', 'Cloud Computing e Contêineres', 'Monitoramento e Alta Disponibilidade'],
    'Com a expansão de serviços em nuvem e conectividade industrial, profissionais de infraestrutura continuam essenciais para operação segura de empresas.',
    '[{"pergunta":"Há aulas práticas com equipamentos e simulação?","resposta":"Sim, a proposta pedagógica prevê laboratórios dedicados a redes, servidores e virtualização."},{"pergunta":"O curso aborda computação em nuvem?","resposta":"Sim, os módulos finais exploram arquitetura em nuvem e automação de infraestrutura."}]'::jsonb,
    'network',
    true,
    4
  ),
  (
    (select id from cats where slug = 'graduacao'),
    'seguranca-da-informacao',
    'Segurança da Informação',
    'Tecnólogo',
    '2,5 anos',
    'Proteção de sistemas, análise de riscos e segurança digital.',
    'O tecnólogo em Segurança da Informação forma profissionais dedicados à proteção de ativos digitais, avaliação de vulnerabilidades, conformidade e resposta preventiva a ameaças cibernéticas.',
    array[
      'Identificar vulnerabilidades em redes, sistemas operacionais e aplicações web.',
      'Implementar políticas de controle de acesso, criptografia e proteção de dados.',
      'Conduzir análise de riscos e planos de continuidade de negócios.'
    ],
    'Presencial no Campus Betim (MG) com laboratório de segurança defensiva (proposta demonstrativa).',
    'Noite',
    'Profissional ético e analítico focado em prevenir incidentes, proteger informações corporativas e fortalecer a resiliência digital.',
    array['Analista de Segurança Defensiva (SOC)', 'Gestão de Riscos e Conformidade', 'Auditoria de Sistemas', 'Segurança de Aplicações'],
    array['Criptografia Aplicada', 'Segurança de Redes e Firewalls', 'Análise de Vulnerabilidades', 'Governança e Privacidade de Dados'],
    'O crescimento de operações digitais ampliou a demanda por especialistas capazes de proteger dados e garantir conformidade regulatória.',
    '[{"pergunta":"É necessário já trabalhar na área para ingressar?","resposta":"Não, o curso parte dos fundamentos de sistemas e redes até tópicos avançados de proteção digital."},{"pergunta":"O curso foca em ética profissional?","resposta":"Sim, ética, legislação digital e responsabilidade são eixos centrais da formação."}]'::jsonb,
    'shield-check',
    true,
    5
  ),
  (
    (select id from cats where slug = 'graduacao'),
    'engenharia-de-software',
    'Engenharia de Software',
    'Bacharelado',
    '4 anos',
    'Arquitetura, qualidade, testes e gestão de projetos de software.',
    'O bacharelado em Engenharia de Software forma engenheiros preparados para conceber, arquitetar, testar e evoluir sistemas de grande porte com rigor técnico, automação de qualidade e liderança de equipes.',
    array[
      'Aplicar padrões arquiteturais para sistemas distribuídos e escaláveis.',
      'Estruturar processos completos de garantia de qualidade e testes automatizados.',
      'Liderar ciclos ágeis de entrega contínua e manutenção evolutiva.'
    ],
    'Presencial no Campus Betim (MG) com fábrica de software acadêmica (proposta demonstrativa).',
    'Manhã ou Noite',
    'Engenheiro de software apto a atuar em times multidisciplinares construindo produtos digitais robustos e sustentáveis.',
    array['Arquitetura de Sistemas', 'Engenharia de Qualidade (QA)', 'Liderança Técnica e Produto', 'DevSecOps e Plataforma'],
    array['Padrões de Projeto e Arquitetura', 'Testes Automatizados e Qualidade', 'Engenharia de Requisitos', 'Entrega Contínua e Observabilidade'],
    'Empresas de software, fintechs e indústrias digitais procuram engenheiros com visão sistêmica de qualidade e arquitetura.',
    '[{"pergunta":"O curso tem foco prático em projetos reais?","resposta":"Sim, a proposta inclui projetos integradores simulando fluxos reais de engenharia de produto."},{"pergunta":"Qual a duração do bacharelado?","resposta":"4 anos (8 semestres) em proposta demonstrativa."}]'::jsonb,
    'code-2',
    true,
    6
  ),

  -- PÓS-GRADUAÇÃO (7 a 9)
  (
    (select id from cats where slug = 'pos-graduacao'),
    'inteligencia-artificial-e-dados',
    'Inteligência Artificial e Dados',
    'Especialização',
    '12 meses',
    'Aprendizado de máquina, análise de dados e aplicações inteligentes.',
    'A especialização em Inteligência Artificial e Dados capacita profissionais graduados para construir pipelines de dados, treinar modelos preditivos e integrar soluções de IA com responsabilidade técnica.',
    array[
      'Estruturar pipelines de engenharia e análise exploratória de dados.',
      'Desenvolver e avaliar modelos de aprendizado de máquina supervisionado e não supervisionado.',
      'Integrar aplicações inteligentes em fluxos produtivos com governança.'
    ],
    'Híbrida com encontros síncronos e projetos aplicados (proposta demonstrativa).',
    'Noite',
    'Especialista preparado para transformar bases de dados em modelos analíticos e sistemas inteligentes aplicáveis ao mercado.',
    array['Ciência de Dados Aplicada', 'Engenharia de Machine Learning', 'Analytics Corporativo', 'Arquitetura de Dados'],
    array['Python para Ciência de Dados', 'Estatística e Modelagem Preditiva', 'Engenharia de Dados', 'Ética e Governança em IA'],
    'Setores industriais, financeiros e de serviços buscam especialistas para extrair valor analítico e automatizar decisões com segurança.',
    '[{"pergunta":"Quem pode cursar esta especialização?","resposta":"Profissionais graduados em tecnologia ou áreas correlatas que desejam aprofundar-se em dados e IA."},{"pergunta":"Qual a carga horária proposta?","resposta":"12 meses de duração em proposta demonstrativa."}]'::jsonb,
    'sparkles',
    true,
    7
  ),
  (
    (select id from cats where slug = 'pos-graduacao'),
    'ciberseguranca',
    'Cibersegurança',
    'Especialização',
    '12 meses',
    'Governança, defesa cibernética e resposta a incidentes.',
    'A pós-graduação em Cibersegurança aprofunda conhecimentos em defesa em profundidade, resposta a incidentes, segurança em nuvem e governança corporativa de riscos digitais.',
    array[
      'Estruturar planos corporativos de defesa cibernética e gestão de incidentes.',
      'Avaliar segurança em infraestruturas híbridas e ambientes em nuvem.',
      'Aplicar frameworks de governança, auditoria e continuidade operacional.'
    ],
    'Híbrida com laboratórios simulados de defesa (proposta demonstrativa).',
    'Noite',
    'Especialista capaz de liderar estratégias de defesa cibernética e proteger infraestruturas críticas.',
    array['Arquitetura de Segurança', 'Resposta a Incidentes (CSIRT)', 'Segurança em Nuvem', 'Governança e Compliance Digital'],
    array['Análise Forense e Incidentes', 'Hardening e Defesa de Redes', 'Segurança em Cloud', 'Gestão de Riscos Cibernéticos'],
    'A sofisticação das ameaças digitais torna a especialização em cibersegurança altamente valorizada em empresas de todos os portes.',
    '[{"pergunta":"O curso aborda segurança em nuvem?","resposta":"Sim, há módulo específico dedicado à proteção de arquiteturas em nuvem."},{"pergunta":"Exige formação prévia em redes?","resposta":"Conhecimentos prévios em TI ou redes facilitam o aproveitamento das práticas laboratoriais."}]'::jsonb,
    'shield-alert',
    true,
    8
  ),
  (
    (select id from cats where slug = 'pos-graduacao'),
    'arquitetura-de-software',
    'Arquitetura de Software',
    'Especialização',
    '12 meses',
    'Sistemas distribuídos, padrões e arquitetura de aplicações.',
    'A especialização em Arquitetura de Software prepara desenvolvedores experientes para tomar decisões estruturais em sistemas distribuídos, microsserviços, mensageria e escalabilidade.',
    array[
      'Avaliar trade-offs arquiteturais em sistemas monolíticos modulares e distribuídos.',
      'Projetar integrações assíncronas, mensageria e resiliência em produção.',
      'Estabelecer padrões de observabilidade, desempenho e evolução técnica.'
    ],
    'Híbrida com estudos de caso arquiteturais (proposta demonstrativa).',
    'Noite',
    'Arquiteto de software apto a orientar equipes técnicas em decisões de longo prazo para sistemas complexos.',
    array['Arquitetura de Soluções', 'Plataformas Distribuídas', 'Engenharia de Confiabilidade (SRE)', 'Consultoria Técnica'],
    array['Domain-Driven Design (DDD)', 'Sistemas Distribuídos e Mensageria', 'Escalabilidade e Resiliência', 'Observabilidade e Métricas'],
    'Equipes de engenharia em crescimento buscam arquitetos capazes de evitar dívida técnica crítica e garantir estabilidade operacional.',
    '[{"pergunta":"É recomendada experiência prévia com programação?","resposta":"Sim, recomenda-se vivência prévia em desenvolvimento de software para melhor aproveitamento."},{"pergunta":"Qual a duração?","resposta":"12 meses em proposta demonstrativa."}]'::jsonb,
    'layers',
    true,
    9
  ),

  -- TÉCNICO (10 a 12)
  (
    (select id from cats where slug = 'tecnico'),
    'tecnico-em-informatica',
    'Técnico em Informática',
    'Formação técnica',
    '18 meses',
    'Hardware, sistemas operacionais, redes e programação.',
    'O curso Técnico em Informática oferece formação prática abrangente em manutenção de computadores, instalação de sistemas operacionais, fundamentos de redes locais e lógica de programação.',
    array[
      'Realizar diagnóstico, montagem e manutenção preventiva e corretiva de computadores.',
      'Configurar sistemas operacionais, softwares corporativos e redes locais.',
      'Desenvolver lógica de programação e páginas web iniciais.'
    ],
    'Presencial no Campus Betim (MG) com oficinas práticas em bancada (proposta demonstrativa).',
    'Manhã, Tarde ou Noite',
    'Técnico ágil e preparado para atuar com suporte operacional, manutenção de equipamentos e rotinas iniciais de TI.',
    array['Suporte Técnico e Help Desk', 'Manutenção de Hardware', 'Operação de Sistemas', 'Apoio a Infraestrutura Local'],
    array['Arquitetura de Hardware', 'Sistemas Operacionais', 'Redes Locais e Conectividade', 'Lógica de Programação'],
    'Empresas comerciais, escolas e indústrias em Betim oferecem oportunidades constantes para técnicos em informática de entrada.',
    '[{"pergunta":"Qual o público-alvo do curso técnico?","resposta":"Estudantes do ensino médio ou egressos que buscam rápida inserção prática na área de tecnologia."},{"pergunta":"Qual a duração?","resposta":"18 meses em proposta demonstrativa."}]'::jsonb,
    'wrench',
    true,
    10
  ),
  (
    (select id from cats where slug = 'tecnico'),
    'tecnico-em-desenvolvimento-de-sistemas',
    'Técnico em Desenvolvimento de Sistemas',
    'Formação técnica',
    '18 meses',
    'Programação, interfaces, SQL e aplicações web.',
    'O curso Técnico em Desenvolvimento de Sistemas prepara o estudante na prática para codificar interfaces web, estruturar bancos de dados SQL e construir aplicações funcionais do zero.',
    array[
      'Construir interfaces web responsivas com HTML, CSS e JavaScript.',
      'Manipular bancos de dados relacionais com SQL.',
      'Implementar rotinas de backend e integração de sistemas.'
    ],
    'Presencial no Campus Betim (MG) com prática contínua em laboratório de código (proposta demonstrativa).',
    'Manhã, Tarde ou Noite',
    'Desenvolvedor júnior preparado para integrar equipes de programação e dar continuidade aos estudos em nível superior.',
    array['Desenvolvimento Web Júnior', 'Suporte a Sistemas Corporativos', 'Automação de Rotinas', 'Testes Manuais e Funcionais'],
    array['HTML, CSS e JavaScript', 'Programação Orientada a Objetos', 'Banco de Dados SQL', 'Versionamento com Git'],
    'Excelente porta de entrada para carreiras em programação, com alta aderência às vagas iniciais de desenvolvimento.',
    '[{"pergunta":"Preciso saber programar antes de começar?","resposta":"Não, o curso começa pela lógica de programação e evolui gradualmente até aplicações web completas."},{"pergunta":"Posso aproveitar conhecimentos em uma graduação futura?","resposta":"A formação técnica constrói uma base prática valiosa para quem deseja seguir para graduações em TI."}]'::jsonb,
    'terminal',
    true,
    11
  ),
  (
    (select id from cats where slug = 'tecnico'),
    'tecnico-em-redes-de-computadores',
    'Técnico em Redes de Computadores',
    'Formação técnica',
    '18 meses',
    'Cabeamento, configuração de redes e suporte técnico.',
    'O curso Técnico em Redes de Computadores ensina na prática a estruturar cabeamento, configurar roteadores, switches, redes sem fio e realizar atendimento técnico de conectividade.',
    array[
      'Executar projetos de cabeamento estruturado e certificação física.',
      'Configurar equipamentos ativos de rede local e acesso sem fio.',
      'Diagnosticar falhas de conectividade e prestar suporte técnico.'
    ],
    'Presencial no Campus Betim (MG) em laboratório de cabeamento e redes (proposta demonstrativa).',
    'Tarde ou Noite',
    'Técnico capacitado para implantar e manter redes locais corporativas com segurança e organização.',
    array['Instalação e Manutenção de Redes', 'Suporte Técnico de Campo', 'Operação de Infraestrutura Local', 'Administração Básica de Servidores'],
    array['Cabeamento Estruturado', 'Configuração de Switches e Roteadores', 'Endereçamento IP e Sub-redes', 'Segurança Básica de Rede Local'],
    'Provedores regionais, integradoras e departamentos de TI demandam técnicos capacitados em campo e suporte de redes.',
    '[{"pergunta":"O curso inclui prática com cabeamento físico?","resposta":"Sim, a proposta prevê atividades em bancada com crimpagem, testes e organização de racks."},{"pergunta":"Qual a duração prevista?","resposta":"18 meses em proposta demonstrativa."}]'::jsonb,
    'router',
    true,
    12
  )
on conflict (slug) do update set
  categoria_id = excluded.categoria_id,
  nome = excluded.nome,
  tipo_formacao = excluded.tipo_formacao,
  duracao = excluded.duracao,
  descricao = excluded.descricao,
  apresentacao = excluded.apresentacao,
  objetivos = excluded.objetivos,
  modalidade_proposta = excluded.modalidade_proposta,
  turno_padrao = excluded.turno_padrao,
  perfil_profissional = excluded.perfil_profissional,
  areas_atuacao = excluded.areas_atuacao,
  competencias = excluded.competencias,
  mercado_trabalho = excluded.mercado_trabalho,
  faqs = excluded.faqs,
  icone = excluded.icone,
  ordem = excluded.ordem;

-- 3. DISCIPLINAS DEMONSTRATIVAS
insert into public.disciplinas (codigo, nome, carga_horaria, ementa, ativo)
values
  ('ALG-101', 'Algoritmos e Lógica de Programação', 80, 'Construção de algoritmos, estruturas condicionais, repetição, vetores e modularização.', true),
  ('WEB-102', 'Fundamentos de Desenvolvimento Web', 80, 'HTML semântico, CSS moderno, responsividade, acessibilidade e JavaScript no navegador.', true),
  ('BDD-201', 'Modelagem e Bancos de Dados SQL', 80, 'Modelo entidade-relacionamento, normalização, consultas SQL e integridade referencial.', true),
  ('ENG-202', 'Engenharia de Software e Métodos Ágeis', 60, 'Ciclo de vida de software, requisitos, Scrum, Kanban e controle de versão.', true),
  ('RED-103', 'Arquitetura e Redes de Computadores', 80, 'Modelo OSI, TCP/IP, endereçamento, comutação, roteamento e serviços de rede.', true),
  ('SEG-301', 'Fundamentos de Segurança da Informação', 60, 'Princípios CIA, criptografia básica, gestão de acessos e boas práticas de proteção.', true),
  ('IAD-401', 'Aprendizado de Máquina Aplicado', 80, 'Modelos supervisionados, validação cruzada, métricas e pipelines de dados.', true),
  ('ARQ-402', 'Arquitetura de Sistemas Distribuídos', 80, 'Padrões arquiteturais, mensageria, resiliência, APIs e observabilidade.', true),
  ('SUP-104', 'Montagem, Hardware e Sistemas Operacionais', 80, 'Arquitetura física de computadores, manutenção, Linux e administração básica.', true),
  ('PJI-302', 'Projeto Integrador de Tecnologia', 80, 'Desenvolvimento colaborativo de solução aplicada a demandas reais da comunidade.', true)
on conflict (codigo) do update set
  nome = excluded.nome,
  carga_horaria = excluded.carga_horaria,
  ementa = excluded.ementa;

-- 4. VÍNCULOS DE GRADE CURRICULAR DEMONSTRATIVA
insert into public.grades_curriculares (curso_id, disciplina_id, semestre, obrigatoria, ordem)
select c.id, d.id, v.semestre, true, v.ordem
from (
  values
    ('analise-e-desenvolvimento-de-sistemas', 'ALG-101', 1, 1),
    ('analise-e-desenvolvimento-de-sistemas', 'WEB-102', 1, 2),
    ('analise-e-desenvolvimento-de-sistemas', 'BDD-201', 2, 1),
    ('analise-e-desenvolvimento-de-sistemas', 'ENG-202', 2, 2),
    ('analise-e-desenvolvimento-de-sistemas', 'SEG-301', 3, 1),
    ('analise-e-desenvolvimento-de-sistemas', 'PJI-302', 4, 1),

    ('ciencia-da-computacao', 'ALG-101', 1, 1),
    ('ciencia-da-computacao', 'RED-103', 2, 1),
    ('ciencia-da-computacao', 'BDD-201', 3, 1),
    ('ciencia-da-computacao', 'IAD-401', 5, 1),
    ('ciencia-da-computacao', 'ARQ-402', 6, 1),

    ('sistemas-de-informacao', 'ALG-101', 1, 1),
    ('sistemas-de-informacao', 'WEB-102', 2, 1),
    ('sistemas-de-informacao', 'BDD-201', 3, 1),
    ('sistemas-de-informacao', 'ENG-202', 4, 1),
    ('sistemas-de-informacao', 'PJI-302', 6, 1),

    ('redes-de-computadores', 'SUP-104', 1, 1),
    ('redes-de-computadores', 'RED-103', 1, 2),
    ('redes-de-computadores', 'SEG-301', 2, 1),
    ('redes-de-computadores', 'PJI-302', 3, 1),

    ('seguranca-da-informacao', 'RED-103', 1, 1),
    ('seguranca-da-informacao', 'SEG-301', 1, 2),
    ('seguranca-da-informacao', 'BDD-201', 2, 1),
    ('seguranca-da-informacao', 'PJI-302', 3, 1),

    ('engenharia-de-software', 'ALG-101', 1, 1),
    ('engenharia-de-software', 'WEB-102', 2, 1),
    ('engenharia-de-software', 'ENG-202', 3, 1),
    ('engenharia-de-software', 'ARQ-402', 5, 1),
    ('engenharia-de-software', 'PJI-302', 6, 1),

    ('inteligencia-artificial-e-dados', 'BDD-201', 1, 1),
    ('inteligencia-artificial-e-dados', 'IAD-401', 1, 2),
    ('inteligencia-artificial-e-dados', 'PJI-302', 2, 1),

    ('ciberseguranca', 'RED-103', 1, 1),
    ('ciberseguranca', 'SEG-301', 1, 2),
    ('ciberseguranca', 'PJI-302', 2, 1),

    ('arquitetura-de-software', 'ENG-202', 1, 1),
    ('arquitetura-de-software', 'ARQ-402', 1, 2),
    ('arquitetura-de-software', 'PJI-302', 2, 1),

    ('tecnico-em-informatica', 'SUP-104', 1, 1),
    ('tecnico-em-informatica', 'ALG-101', 1, 2),
    ('tecnico-em-informatica', 'RED-103', 2, 1),

    ('tecnico-em-desenvolvimento-de-sistemas', 'ALG-101', 1, 1),
    ('tecnico-em-desenvolvimento-de-sistemas', 'WEB-102', 1, 2),
    ('tecnico-em-desenvolvimento-de-sistemas', 'BDD-201', 2, 1),

    ('tecnico-em-redes-de-computadores', 'SUP-104', 1, 1),
    ('tecnico-em-redes-de-computadores', 'RED-103', 1, 2),
    ('tecnico-em-redes-de-computadores', 'SEG-301', 2, 1)
) as v(curso_slug, disc_codigo, semestre, ordem)
join public.cursos c on c.slug = v.curso_slug
join public.disciplinas d on d.codigo = v.disc_codigo
on conflict (curso_id, disciplina_id) do update set
  semestre = excluded.semestre,
  ordem = excluded.ordem;

-- 5. NOTÍCIAS INICIAIS
insert into public.noticias (slug, categoria, titulo, resumo, conteudo, publicado_em, publicado)
values
  (
    'semana-de-tecnologia-unes',
    'INOVAÇÃO',
    'Semana de Tecnologia UNES',
    'Uma programação de oficinas, palestras e desafios de programação para aproximar estudantes do mercado.',
    E'A Semana de Tecnologia da UNES Universidade reúne estudantes, docentes e profissionais convidados de Minas Gerais para dias de imersão prática em engenharia de software, infraestrutura em nuvem e segurança digital.\n\nDurante o encontro, os participantes têm contato com oficinas práticas em laboratório, mesas de debate sobre carreira em tecnologia e desafios colaborativos de programação voltados a problemas reais de empresas e da comunidade de Betim.\n\nA programação integra a proposta institucional da UNES de aproximar a formação acadêmica do cotidiano do setor de Tecnologia da Informação, estimulando o trabalho em equipe, a troca de experiências e a construção de portfólio.',
    now() - interval '12 days',
    true
  ),
  (
    'projetos-que-conectam-teoria-e-pratica',
    'CARREIRA',
    'Projetos que conectam teoria e prática',
    'Conheça nossa proposta de aprendizagem por projetos, com soluções para problemas reais de empresas e comunidades.',
    E'Desde os primeiros períodos dos cursos de graduação e formação técnica, os estudantes da UNES são convidados a aplicar conhecimentos de programação, bancos de dados e infraestrutura no desenvolvimento de projetos integradores.\n\nEm vez de restringir a aprendizagem a exercícios isolados, as equipes analisam cenários reais, levantam requisitos, estruturam protótipos e apresentam entregas incrementais acompanhadas por professores orientadores.\n\nEssa abordagem fortalece a autonomia técnica, a comunicação profissional e a capacidade de resolver problemas em ambientes colaborativos.',
    now() - interval '7 days',
    true
  ),
  (
    'laboratorios-para-aprender-fazendo',
    'CAMPUS',
    'Laboratórios para aprender fazendo',
    'Conheça os ambientes planejados para desenvolvimento de software, infraestrutura e segurança.',
    E'Os ambientes acadêmicos do campus da UNES em Betim foram concebidos para apoiar a experimentação prática em todas as etapas da formação em Tecnologia da Informação.\n\nOs espaços reúnem estações de desenvolvimento de software, bancadas de montagem e manutenção de hardware, laboratórios dedicados à configuração de redes e ambientes simulados para análise de segurança da informação.\n\nAliados às salas colaborativas, os laboratórios permitem que os estudantes vivenciem rotinas próximas às encontradas no mercado regional e nacional de tecnologia.',
    now() - interval '3 days',
    true
  )
on conflict (slug) do update set
  categoria = excluded.categoria,
  titulo = excluded.titulo,
  resumo = excluded.resumo,
  conteudo = excluded.conteudo,
  publicado = excluded.publicado;

-- 6. EVENTOS INICIAIS
insert into public.eventos (slug, titulo, categoria, descricao, local, data_inicio, data_fim, publicado)
values
  (
    'encontro-de-projetos-integradores-2026',
    'Mostra de Projetos Integradores de TI',
    'ACADÊMICO',
    'Apresentação aberta dos projetos desenvolvidos pelas turmas de graduação e formação técnica no campus de Betim.',
    'Auditório Principal — Campus Betim',
    now() + interval '18 days',
    now() + interval '18 days' + interval '4 hours',
    true
  ),
  (
    'oficina-introducao-seguranca-digital',
    'Oficina Aberta: Fundamentos de Segurança Digital',
    'EXTENSÃO',
    'Atividade demonstrativa voltada à comunidade local sobre boas práticas de proteção de dados e redes.',
    'Laboratório de Redes — Bloco B',
    now() + interval '26 days',
    now() + interval '26 days' + interval '3 hours',
    true
  )
on conflict (slug) do update set
  titulo = excluded.titulo,
  categoria = excluded.categoria,
  descricao = excluded.descricao,
  local = excluded.local;
