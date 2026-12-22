---
name: checar-acessibilidade
description: Verifica o contraste WCAG AA e a acessibilidade para daltônicos das cores e telas do FitMeleon. Use antes de entregar qualquer tela ou cor nova.
---
# Checar acessibilidade

1. **Contraste (WCAG AA):** texto normal ≥ 4.5:1, texto grande e ícones ≥ 3:1.
   Calcule com este script (Node), passando duas cores em hex:
   ```bash
   node -e 'const L=h=>{const c=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255).map(v=>v<=.03928?v/12.92:((v+.055)/1.055)**2.4);return .2126*c[0]+.7152*c[1]+.0722*c[2]};const[a,b]=process.argv.slice(1).map(L);console.log(((Math.max(a,b)+.05)/(Math.min(a,b)+.05)).toFixed(2)+":1")' "#3DBE4A" "#0B0B0C"
   ```
2. **Daltonismo:** verde (Casa) e vermelho (Crossfit) são o par de risco. Confirme que ícone e nome diferenciam as modalidades sem a cor.
3. **Leitor de tela:** todo ícone e botão tem rótulo (`accessibilityLabel`).
4. **Tamanho de fonte:** a tela não quebra com a fonte do sistema em 200%.
5. Entregue uma tabela: item · resultado · ok/falha · correção.
