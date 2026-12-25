"""Quantos quadros cada movimento tem e em quantas folhas eles vão. Sem Blender: serve também para juntar as folhas e escrever o índice."""
# estes andam em círculo: o último quadro emenda no primeiro
CICLO={'corrida':24,'double-under':24}
# folhas de quadros de cada movimento: com uma são 16 quadros; com duas, 31; com três, 46. Quem salta mais de um quadro para o outro leva mais
PARTES={**dict.fromkeys(('prancha','encolhimento','encolhimento-com-barra','panturrilha-em-pe','panturrilha-em-pe-com-halteres','panturrilha-em-pe-no-smith','panturrilha-sentada','corrida','double-under'),1),
 **dict.fromkeys(('polichinelo','snatch','clean','clean-and-jerk','toes-to-bar','burpee','box-jump'),3)}
# nestes, a ida é a descida: devagar para descer, mais rápido para subir
DESCE=('agachamento-livre','agachamento-com-halteres','agachamento-no-smith','agachamento-goblet','agachamento-goblet-com-halter','agachamento-bulgaro','agachamento-bulgaro-com-barra','afundo-com-halteres','afundo-com-barra','afundo','hack','leg-press','stiff','stiff-com-halteres','stiff-com-kettlebell','agachamento')
