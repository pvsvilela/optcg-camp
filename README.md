# OPTCG Campeonatos

Site para organizar campeonatos de One Piece Card Game em loja ou entre amigos: cria as partidas, recebe os resultados e calcula a classificação.

## Como usar
1. Informe o nome, adicione os jogadores (de 2 a 64) com Enter ou colando uma lista, e escolha a primeira fase.
2. Em cada partida, toque no nome do vencedor ou em **Empate**. Toque de novo para apagar.
3. No suíço e no X-0, use **Gerar próxima rodada** quando todos os resultados estiverem lançados.
4. Ao terminar a fase, toque em **Marcar como finalizado** e depois em **Fazer corte Top 8**.
5. **Compartilhar link** ou **Baixar arquivo** para enviar o campeonato. Quem abre o link só lê, e pode importar uma cópia própria.

## Regras
| Item | Regra |
|---|---|
| Pontos | vitória 3, empate 1, derrota 0; bye vale vitória |
| Desempate | pontos, OMW% (mínimo 33,3%), OOMW%, ordem inicial (sorteio ou posição na fase anterior) |
| Pontos corridos | todos contra todos, uma vez |
| Suíço | log2 do número de jogadores, arredondado para cima; evita revanches |
| Top 8 | 3 rodadas de suíço, primeira rodada 1x8, 2x7, 3x6, 4x5. Com menos de 8 jogadores, entram todos |
| X-0 | rodadas suíças até restar no máximo um invicto (empate tira a invencibilidade) |

Estas regras são do próprio site e não substituem o regulamento oficial de torneios.

## Dados e limites
- Os campeonatos ficam no `localStorage` do navegador. Limpar os dados do navegador apaga tudo, então baixe o arquivo como backup.
- Não há servidor nem login. O link carrega uma foto do campeonato e não atualiza sozinho.
- "Somente leitura" vale para o link: quem importa ganha uma cópia independente, que não altera a sua.

## Como foi feito
HTML, CSS e JavaScript puro, sem build. `core.js` tem as regras, `app.js` a interface e `styles.css` os tokens do [OPTCG Design System](https://optcg-ds.vercel.app/) (Space Black, Mellow White, Burnt Orange; Space Grotesk, Inter, JetBrains Mono). O link compartilhado é o JSON comprimido com gzip no próprio endereço. Feito com a ajuda do Claude.

## Rodar, testar e publicar
```bash
npm run dev    # servidor local
npm test       # testa o pareamento
```
**GitHub:** crie um repositório vazio em github.com/new e, dentro da pasta:
```bash
git remote add origin https://github.com/SEU_USUARIO/optcg-campeonatos.git
git push -u origin main
```
**Vercel:** Add New → Project → importe o repositório → Framework Preset "Other" → Deploy.
