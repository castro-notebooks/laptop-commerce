const questions = [
  {
    title: "Qual é a garantia do notebook?",
    answer: "Todos os nossos notebooks passam por testes e revisão antes da venda. Oferecemos 90 dias de garantia contra defeitos do equipamento, exceto em casos de mau uso, quedas, impactos ou contato com líquidos.",
  },
  {
    title: "Posso parcelar a compra?",
    answer: "Sim! Parcelamos em até 12x no cartão de crédito, com acréscimo das taxas. Também aceitamos PIX e dinheiro.",
  },
  {
    title: "Onde posso retirar meu notebook?",
    answer: "Em nossa loja física, no Edifício Via Import Center, Loja 208, ao lado da Feira dos Importados – Brasília/DF.",
  },
  {
    title: "Vocês realizam entregas?",
    answer: "Sim! Realizamos entregas em todo o Distrito Federal. Consulte as condições com um de nossos consultores.",
  },
  {
    title: "O notebook já vem formatado?",
    answer: "Sim! Todos os equipamentos são entregues com Windows 11, pacote Office e drivers instalados e atualizados, prontos para uso.",
  },
];

export function ShoppingGuide() {
  return (
    <section className="shopping-guide section-wrap" id="perguntas-frequentes" aria-labelledby="faq-title">
      <h2 id="faq-title">Perguntas frequentes</h2>
      {questions.map(({ title, answer }) => (
        <details key={title}>
          <summary>{title}</summary>
          <p>{answer}</p>
        </details>
      ))}
    </section>
  );
}
