import { playNote } from "@/lib/sound";

/**
 * Runs the studio's opening: the cards go up one by one, an energy wave knocks
 * them into place, and a camera glides between them for the tour. Only
 * transforms and opacity move, so the browser's compositor does the work.
 */

export const STOPS: { card: string; building: string; title: string; text: string; note: number }[] = [
  { card: "stage", building: "Raising the stage", title: "This is your stage", text: "Your instrument lives here, with your next lesson beside it. Move over the strings and they answer.", note: 48 },
  { card: "record", building: "Putting a record on", title: "Your week on record", text: "Each day you practise cuts another groove. Fill all seven and the arm reaches the middle.", note: 55 },
  { card: "keys", building: "Laying the keys", title: "Seven keys, seven days", text: "The keys held down are the days you practised, with your minutes on them. Press one to hear it.", note: 60 },
  { card: "practice", building: "Setting the metronome", title: "Your practice room", text: "Start the timer, set the beat, and save when you finish. It goes straight into your practice log.", note: 64 },
  { card: "score", building: "Writing the score", title: "The piece you're learning", text: "Every milestone on your roadmap is a note. Filled notes are done, and the brass one is next.", note: 67 },
  { card: "setlist", building: "Printing the setlist", title: "What's coming up", text: "Your next lessons, in order, with the time, the instructor and the place.", note: 71 },
  { card: "notices", building: "Pinning up the notices", title: "Word from the school", text: "Recitals, rehearsals and changes to opening times are pinned here.", note: 72 },
];

const EASE = "cubic-bezier(0.22, 1, 0.36, 1)";
const SPRING = "linear(0, 0.35 9%, 0.86 20%, 1.09 30%, 1.13 36%, 1.05 50%, 0.98 63%, 0.99 76%, 1)";
const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
export const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

interface Area { left: number; top: number; width: number; height: number }
const spot = (card: HTMLElement): Area => ({ left: card.offsetLeft, top: card.offsetTop, width: card.offsetWidth, height: card.offsetHeight });

export function createDirector(el: HTMLElement, layer: HTMLElement) {
  const cards = STOPS.map((s) => el.querySelector<HTMLElement>(`[data-card="${s.card}"]`)!);
  /** Raised to abandon whatever is playing. */
  let run = 0;
  let at = { x: 0, y: 0, s: 1 };
  let loose: Animation[] = [];

  /** Glides the whole studio so that one area fills the screen. No area means its normal place. */
  function look(area: Area | null, ms: number, { max = 1.35, foot = 0.3 } = {}) {
    const box = el.getBoundingClientRect();
    const home = { left: box.left - at.x, top: box.top - at.y };
    let to = { x: 0, y: 0, s: 1 };
    if (area) {
      const free = window.innerHeight * (1 - foot);
      const s = Math.min((window.innerWidth * 0.9) / area.width, (free * 0.84) / area.height, max);
      to = {
        s,
        x: window.innerWidth / 2 - home.left - (area.left + area.width / 2) * s,
        y: free / 2 + window.innerHeight * 0.03 - home.top - (area.top + area.height / 2) * s,
      };
    }
    const css = (p: typeof to) => `translate3d(${p.x}px, ${p.y}px, 0) scale(${p.s})`;
    const from = at;
    at = to;
    el.style.transform = css(to);
    if (ms && !calm()) {
      // Pull back a little on the way across, like a camera on a crane.
      const far = area && el.hasAttribute("data-tour") && Math.hypot(to.x - from.x, to.y - from.y) > 60;
      const middle = { s: Math.min(from.s, to.s) * 0.86, x: 0, y: 0 };
      const cx = window.innerWidth / 2 - home.left, cy = window.innerHeight / 2 - home.top;
      const centre = (p: typeof to) => ({ x: (cx - p.x) / p.s, y: (cy - p.y) / p.s });
      const a = centre(from), b = centre(to);
      middle.x = cx - ((a.x + b.x) / 2) * middle.s;
      middle.y = cy - ((a.y + b.y) / 2) * middle.s;
      el.animate(far ? [{ transform: css(from), easing: "ease-in" }, { transform: css(middle), easing: "ease-out" }, { transform: css(to) }] : [{ transform: css(from) }, { transform: css(to) }], { duration: ms, easing: far ? "linear" : EASE });
    }
  }

  const visit = (index: number, ms: number) => look(spot(cards[index]), ms, { foot: window.innerWidth < 640 ? 0.42 : 0.32 });

  function light(index: number | null) {
    el.toggleAttribute("data-tour", index !== null);
    cards.forEach((c, i) => c.toggleAttribute("data-lit", i === index));
  }

  /** Stops everything and leaves the studio finished and in place. */
  function settle(ms = 0) {
    run++;
    loose.forEach((a) => a.cancel());
    loose = [];
    layer.replaceChildren();
    el.setAttribute("data-phase", "ready");
    el.removeAttribute("data-rest");
    light(null);
    look(null, ms);
  }

  /** Plays the build and the wave. Resolves to false if it was cut short. */
  async function build({ caption, wave }: { caption: (words: string) => void; wave: () => void }) {
    settle();
    const me = run;
    const alive = () => run === me;
    el.setAttribute("data-phase", "waiting");
    el.setAttribute("data-rest", ""); // the strings hold still, leaving the graphics chip to the show
    await sleep(700);
    if (!alive()) return false;

    const whole = { left: 0, top: 0, width: el.offsetWidth, height: el.offsetHeight };
    const small = window.innerWidth < 1024;

    for (const [i, card] of cards.entries()) {
      const box = spot(card);
      // Starts close and pulls back as the studio grows. A phone follows each card instead.
      if (small) look(box, i ? 520 : 0, { max: 0.8, foot: 0.24 });
      else look({ ...whole, height: box.top + box.height }, i ? 700 : 0, { max: 0.95, foot: 0.16 });
      caption(STOPS[i].building);

      // First the outline is chalked on the floor…
      const chalk = document.createElement("div");
      chalk.className = "studio-chalk";
      Object.assign(chalk.style, { left: `${box.left}px`, top: `${box.top}px`, width: `${box.width}px`, height: `${box.height}px` });
      layer.append(chalk);
      chalk.animate([{ clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0 0 0)" }], { duration: 300, easing: "ease-out" });
      await sleep(240);
      if (!alive()) return false;

      // …then the card swings in and lands, not quite straight.
      const side = i % 2 ? 1 : -1;
      const tilt = side * (1.6 + (i % 3) * 0.7);
      const resting = `translate3d(${side * 9}px, ${(i % 3) * 7 - 6}px, 0) rotate(${tilt}deg) scale(0.965)`;
      loose.push(
        card.animate(
          [
            { opacity: 0, transform: `perspective(1400px) translate3d(${side * 340}px, ${-420 + i * 30}px, 260px) rotate(${side * 24}deg) rotateX(48deg)` },
            { opacity: 1, offset: 0.35 },
            { opacity: 1, transform: `perspective(1400px) ${resting}` },
          ],
          { duration: 820, easing: SPRING, fill: "both" }
        ),
        card.animate(
          [{ transform: "translate3d(0,0,0)" }, { transform: `translate3d(0, -5px, 0) rotate(${side * 0.5}deg)` }, { transform: "translate3d(0,0,0)" }],
          { duration: 2400 + i * 170, delay: 820, iterations: Infinity, easing: "ease-in-out", composite: "add" }
        )
      );
      [...card.children].forEach((child, n) =>
        loose.push(child.animate([{ opacity: 0, transform: "translateY(26px)" }, { opacity: 1, transform: "none" }], { duration: 480, delay: 260 + n * 90, easing: EASE, fill: "backwards" }))
      );
      playNote(STOPS[i].note, 0.2);
      await sleep(small ? 640 : 430);
      if (!alive()) return false;
    }

    // Everything is up, and shaky. Gather energy on the stage…
    if (small) look(whole, 800, { max: 0.8, foot: 0.1 });
    caption("And now, bring it to life");
    await sleep(small ? 1100 : 900);
    if (!alive()) return false;
    wave();
    const source = spot(cards[0]);
    const ox = source.left + source.width / 2, oy = source.top + source.height / 2;
    const reach = Math.hypot(el.offsetWidth, el.offsetHeight) * 1.15;
    const core = document.createElement("div");
    core.className = "studio-core";
    Object.assign(core.style, { left: `${ox}px`, top: `${oy}px` });
    layer.append(core);
    core.animate([{ transform: "translate(-50%,-50%) scale(0)", opacity: 0 }, { transform: "translate(-50%,-50%) scale(1.25)", opacity: 1, offset: 0.75 }, { transform: "translate(-50%,-50%) scale(0.35)", opacity: 1 }], { duration: 720, easing: "ease-in", fill: "forwards" });
    await sleep(700);
    if (!alive()) return false;
    core.remove();

    // …and let it go. Each card is hit when the front reaches it.
    const TRAVEL = 1150;
    for (let r = 0; r < 3; r++) {
      const ring = document.createElement("div");
      ring.className = "studio-wave";
      Object.assign(ring.style, { left: `${ox - 360}px`, top: `${oy - 360}px` });
      layer.append(ring);
      ring.animate([{ transform: "scale(0)", opacity: 1 }, { opacity: 0.9, offset: 0.6 }, { transform: `scale(${reach / 360})`, opacity: 0 }], { duration: TRAVEL, delay: r * 130, easing: "cubic-bezier(0.2, 0.6, 0.5, 1)", fill: "both" });
    }
    [48, 55, 60, 64, 67, 72].forEach((n, i) => playNote(n, i * 0.05));
    const landing = cards.map((card, i) => {
      const box = spot(card);
      const dx = box.left + box.width / 2 - ox, dy = box.top + box.height / 2 - oy;
      const far = Math.hypot(dx, dy);
      const delay = 60 + (far / reach) * TRAVEL * 0.55;
      const push = i ? 46 / Math.max(far, 1) : 0;
      const side = i % 2 ? 1 : -1;
      const flash = layer.querySelectorAll<HTMLElement>(".studio-chalk")[i];
      flash?.classList.add("studio-flash");
      flash?.animate([{ opacity: 0 }, { opacity: 0.75, offset: 0.15 }, { opacity: 0 }], { duration: 700, delay, fill: "both" });
      // Starts from wherever the card is hanging and ends exactly in place.
      const hanging = getComputedStyle(card).transform;
      return card.animate(
        [
          { transform: hanging, easing: "ease-out" },
          { transform: `translate3d(${dx * push}px, ${dy * push}px, 0) rotate(${side * -3}deg) scale(${i ? 1.05 : 1.08})`, offset: 0.2, easing: SPRING },
          { transform: "none" },
        ],
        { duration: 1150, delay, fill: "both" }
      );
    });
    loose.push(...landing);
    await sleep(TRAVEL * 0.6);
    if (!alive()) return false;
    look(null, 1100);
    await Promise.allSettled(landing.map((a) => a.finished));
    return alive();
  }

  return { build, visit, light, settle };
}

export type Director = ReturnType<typeof createDirector>;
