# DashyLife Panorama

[Abra o index.html](./index.html) em um navegador para explorar a demo. HTML, CSS, JavaScript, fontes e imagens estão nesta pasta. A demo funciona offline e usa dados fictícios a partir de 30 de novembro de 2026. Ao recarregar a página, as alterações da sessão são descartadas.

Se preferir abrir a demo por HTTP, execute o comando abaixo na raiz do repositório e acesse [localhost:4176](http://localhost:4176).

```sh
python3 -m http.server 4176 --bind 127.0.0.1 --directory design-preview/panorama
```

| Tela | O que experimentar |
| --- | --- |
| Visão geral | Conclua a tarefa em destaque e veja o progresso mudar. Selecione um dia da semana para ver a agenda. |
| Tarefas | Busque por título, filtre por status e abra um formulário para criar ou editar uma tarefa. |
| Rotina | Navegue entre semanas e simule o agendamento de uma atividade. |
| GameList | Filtre a biblioteca por status e experimente editar ou adicionar um jogo. |
| Configurações | Escolha entre os temas claro e escuro e retorne à visão geral para comparar. |

## Direção visual

O painel dá destaque à próxima ação, seguido pelo progresso das tarefas e pelos compromissos do dia. A proposta usa Fira Sans, uma paleta de azul-marinho e coral, menu lateral em telas largas e navegação inferior no celular.

## Créditos

A arte do painel e o tríptico de capas foram criados com o ImageGen integrado. [Arte do amanhecer](./assets/amanhecer.webp) e [capas da GameList](./assets/biblioteca.webp).

Os ícones vêm da biblioteca Lucide usada pelo DashyLife. A tipografia Fira Sans está incluída para uso offline. [Licença dos ícones](./assets/Lucide-LICENSE.txt) e [licença da fonte](./assets/Fira-OFL.txt).

<details>
<summary>Prompts das imagens</summary>

**Arte do amanhecer**

> Use case: stylized-concept. Asset type: landscape artwork for a personal day planner dashboard, purely decorative. Design a vivid sculptural sun rising from layered cut-paper hills: on the right, a large, finely stippled saffron yellow sun with a few thin concentric orbital lines; the foothills are overlapping curved shapes of vivid burnt coral, poppy-orange, peach and wine red, sweeping fully across the lower edge. Modernist editorial print meets precise photographic paper texture. Main design fits within right-most 65%, balanced, center of sun at around 66% x and 45% y. Background matte peach pink (#f6b59c), small atmospheric shadows cast by cut-paper geometry, tactile high-end art direction. Landscape approximately 3:2. No text, numbers, people, logos, icons, website chrome, or objects other than the paper landscape and sun.

**Capas da GameList**

> Use case: stylized-concept. Asset type: continuous triptych of three game-cover illustrations for a personal games library demo. Three equal-width independent panels, divided exactly at the 1/3 and 2/3 marks, no gaps, no borders: left contains a luminous teal trail among steep forest canyons, with a little amber trail light in the foreground; center contains a lone white radio dish over lilac and midnight-blue mountain peaks beneath a luminous night sky; right contains a charming compact ochre greenhouse that glows amongst green foliage, in the light of a peach-and-straw dusk. Center each subject inside its own panel. Rich painterly editorial colors, fine texture and lighting, designed to work at small thumbnail size. Original imaginary game worlds. No words, characters, logos, watermark, or interface elements. Landscape 3:2 canvas overall.

</details>
