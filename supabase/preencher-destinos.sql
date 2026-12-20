-- Preenche "época ideal", "orçamento estimado" (casal, em reais, saindo de Maringá) e uma nota com as premissas
-- dos destinos que ainda estão vazios. NÃO sobrescreve nada que vocês já tenham escrito.
-- Valores são estimativas de pesquisa (guias e sites de viagem, 2026), perfil moderado. Confirmem preços na hora de comprar.

update public.destinations set
  ideal_season = case when coalesce(ideal_season,'') = '' then 'Outubro e novembro (primavera) ou abril (outono): clima ameno, menos gente e passagens mais baratas que no inverno. Só vale junho a setembro se for esquiar.' else ideal_season end,
  estimated_budget = coalesce(estimated_budget, 8700),
  notes = case when coalesce(notes,'') = '' then 'Estimativa para o casal, 5 noites, saindo de Maringá com conexão: passagens ~R$ 4.400, hotel ~R$ 2.250, gastos do dia a dia e passeios ~R$ 1.750, seguro ~R$ 300. Faixa realista: R$ 7.500 a R$ 10.500.' else notes end
where place ilike 'Santiago%';

update public.destinations set
  ideal_season = case when coalesce(ideal_season,'') = '' then 'Abril, maio, setembro e outubro: rios de água cristalina, tempo ameno e preços menores. Evitar dezembro a fevereiro (chuva deixa a água turva) e julho (férias, tudo mais caro).' else ideal_season end,
  estimated_budget = coalesce(estimated_budget, 6600),
  notes = case when coalesce(notes,'') = '' then 'Estimativa para o casal, 4 noites: ida e volta até Bonito ~R$ 1.600, pousada ~R$ 1.800, 3 passeios principais para os dois ~R$ 2.000, comida ~R$ 1.200. Faixa realista: R$ 5.500 a R$ 8.000. Passeios lotam: reservar com antecedência.' else notes end
where place ilike 'Bonito%';

update public.destinations set
  ideal_season = case when coalesce(ideal_season,'') = '' then 'Abril a junho e setembro a outubro: menos chuva, cidade mais vazia e hospedagem bem mais barata (em maio, até metade do preço). Evitar réveillon e feriados prolongados.' else ideal_season end,
  estimated_budget = coalesce(estimated_budget, 5300),
  notes = case when coalesce(notes,'') = '' then 'Estimativa para o casal, 4 noites: voo e traslado ~R$ 1.500, pousada ~R$ 2.000, comida ~R$ 1.200, passeio de barco e extras ~R$ 600. Faixa realista: R$ 4.500 a R$ 7.000. Dá para economizar ficando de segunda a quinta.' else notes end
where place ilike 'Paraty%';

update public.destinations set
  ideal_season = case when coalesce(ideal_season,'') = '' then 'Maio ou outubro: clima agradável, cidade sem lotar e bom custo-benefício. Junho a agosto tem frio e geada, mas é alta temporada. Novembro a janeiro é o Natal Luz, o período mais cheio e caro.' else ideal_season end,
  estimated_budget = coalesce(estimated_budget, 6900),
  notes = case when coalesce(notes,'') = '' then 'Estimativa para o casal, 4 noites: voo até Porto Alegre e traslado ~R$ 2.100, hotel ~R$ 2.400, comida e ingressos ~R$ 2.400. Faixa realista: R$ 5.800 a R$ 9.000. No inverno e no Natal Luz, conte com 30% a 50% a mais.' else notes end
where place ilike 'Gramado%';

update public.destinations set
  ideal_season = case when coalesce(ideal_season,'') = '' then 'Junho (lagoas cheias e menos gente que em julho). A temporada boa vai de maio a setembro, com o auge das lagoas em julho e agosto; depois as lagoas secam. A próxima janela é em 2027.' else ideal_season end,
  estimated_budget = coalesce(estimated_budget, 7700),
  notes = case when coalesce(notes,'') = '' then 'Estimativa para o casal, 6 noites (3 em São Luís e 3 em Barreirinhas): voos com conexão ~R$ 2.400, traslado ~R$ 600, hospedagem ~R$ 2.400, passeios de lancha e jipe ~R$ 800, comida ~R$ 1.500. Faixa realista: R$ 6.500 a R$ 9.500. O voo é o item que mais varia: acompanhar promoções.' else notes end
where place ilike 'São Luís%' or place ilike 'Sao Luis%';

-- Curitiba: só a época ideal (o orçamento real da viagem já está na própria viagem).
update public.destinations set
  ideal_season = case when coalesce(ideal_season,'') = '' then 'Março a maio (outono) ou setembro e outubro (primavera): clima ameno e menos gente. Julho, dezembro e janeiro são os meses mais caros. Fim de março, como a viagem de vocês, é uma boa escolha.' else ideal_season end
where place ilike 'Curitiba%';
