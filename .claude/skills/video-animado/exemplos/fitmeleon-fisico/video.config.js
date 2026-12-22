export default {
  largura: 1080, altura: 1920, // 1080×1920 vertical · 1080×1080 quadrado · 1920×1080 deitado
  duracao: 60,                 // segundos; de preferência múltiplo do compasso (4 batidas)
  fps: 30,
  bpm: 147,                    // o mesmo da trilha. 120 = 1 batida a cada 0,5 s e 1 compasso a cada 2 s
  desfoque: 16,                // fotos por quadro, no máximo; 0 desliga
  obturador: 180,              // graus: maior borra mais
  grao: 2,                     // textura de filme; 0 desliga
  cenas: ['s1', 's2', 's3', 's4', 's5', 's6', 's7'],               // arquivos em scenes/, sem .js
  // celular: { x: 540, y: 1150, escala: 1.74 }, // posição padrão do celular, se quiser mudar
};
