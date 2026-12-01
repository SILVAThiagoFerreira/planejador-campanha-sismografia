/**
 * Sequência de inicialização da aplicação. Cada etapa roda depois da anterior e anuncia o próprio nome,
 * para o overlay de carregamento mostrar onde está. Falha em uma etapa interrompe a sequência e
 * devolve o nome dela na mensagem; nada é engolido.
 */
export async function runStartupSteps(steps, onStep = () => {}) {
  for (const step of steps) {
    onStep(step.label);
    try {
      await step.run();
    } catch (error) {
      throw new Error(`${step.label} ${error.message}`);
    }
  }
}

/** Espera a promessa por até `ms`. Devolve false se o prazo acabar; erros da promessa seguem para quem chamou. */
export function withTimeout(promise, ms) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => resolve(false), ms);
    Promise.resolve(promise).then(
      value => { clearTimeout(timer); resolve(value === undefined ? true : value); },
      error => { clearTimeout(timer); reject(error); },
    );
  });
}
