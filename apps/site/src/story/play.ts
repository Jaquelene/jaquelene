import type { Choice } from "#content/frame.ts";

const THINK_MS = 700;
const WORD_MS = 45;

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export function play(frame: HTMLElement) {
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const opening: Choice[] = JSON.parse(frame.dataset.story ?? "[]");
  const log = frame.querySelector<HTMLElement>("[data-log]");
  const choices = frame.querySelector<HTMLElement>("[data-choices]");
  if (!log || !choices) return;
  const told = log.childElementCount;

  const part = (name: string) => {
    const template = frame.querySelector<HTMLTemplateElement>(`template[data-part="${name}"]`);
    const node = template?.content.firstElementChild?.cloneNode(true);
    if (!(node instanceof HTMLElement)) throw new Error(`The story frame has no "${name}" part`);
    return node;
  };

  const say = (name: string, text: string) => {
    const line = part(name);
    line.textContent = text;
    log.append(line);
  };

  const narrate = async (text: string) => {
    if (still) return say("narrator", text);
    log.ariaBusy = "true";
    const thinking = part("thinking");
    log.append(thinking);
    await wait(THINK_MS);
    const line = part("narrator");
    thinking.replaceWith(line);
    for (const word of text.split(" ")) {
      const span = part("word");
      span.textContent = `${word} `;
      line.append(span);
      await wait(WORD_MS);
    }
    log.ariaBusy = "false";
  };

  const offer = (options: Choice[]) => {
    choices.replaceChildren(
      ...options.map((choice) => {
        const button = part("choice");
        button.textContent = choice.action;
        button.addEventListener("click", () => choose(choice));
        return button;
      }),
    );
  };

  const end = () => {
    const ending = part("ending");
    ending.querySelector("[data-restart]")?.addEventListener("click", () => {
      while (log.childElementCount > told) log.lastElementChild?.remove();
      offer(opening);
    });
    choices.replaceChildren(ending);
  };

  const choose = async (choice: Choice) => {
    choices.replaceChildren();
    say("player", choice.action);
    await narrate(choice.reply);
    if (choice.choices) offer(choice.choices);
    else end();
  };

  offer(opening);
}
