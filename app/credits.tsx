"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";

const phrases = [
  ["orchestrated by", "& his"],
  ["prompted by", ", shipped by his"],
  ["commanded by", "& his"],
  ["spawned by", "& his"],
  ["engineered by", "& his"],
  ["dispatched by", "& his"],
  ["steered by", "& his"],
  ["conjured by", "& his"],
  ["manifested by", "& his"],
  ["cooked by", "& his"],
];
const glyphs = "01#@*&%$§∆λΨ~_/<>{}=+";
const agents = "agents";
let initialPhrase: number | undefined;
const subscribe = () => () => {};
const getClientPhrase = () => (initialPhrase ??= Math.floor(Math.random() * phrases.length));
const getServerPhrase = () => 0;

export default function Credits() {
  const phrase = useSyncExternalStore(subscribe, getClientPhrase, getServerPhrase);
  const [turn, setTurn] = useState(0);
  const [letters, setLetters] = useState(agents);
  const frame = useRef<number | null>(null);

  useEffect(() => () => {
    if (frame.current !== null) cancelAnimationFrame(frame.current);
    frame.current = null;
  }, []);

  function scramble() {
    if (frame.current !== null || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const start = performance.now();
    function tick(now: number) {
      const progress = Math.min(1, (now - start) / 450);
      setLetters([...agents].map((char, index) =>
        progress >= (index + 1) / agents.length ? char : glyphs[Math.floor(Math.random() * glyphs.length)],
      ).join(""));
      frame.current = progress < 1 ? requestAnimationFrame(tick) : null;
    }
    frame.current = requestAnimationFrame(tick);
  }

  const [prefix, suffix] = phrases[(phrase + turn) % phrases.length];
  return <div className="credits">
    <p className="footer-credit">
      <span aria-live="polite" aria-atomic="true">{prefix}{" "}
        <a className="credit-signature" href="https://sc.is-a.dev/" target="_blank" rel="noopener noreferrer">SC</a>{suffix.startsWith(",") ? "" : " "}{suffix}
      </span>{" "}
      <button type="button" className="credit-agents" onMouseEnter={scramble} onClick={() => { setTurn(value => value + 1); scramble(); }} aria-label="Show another credit">
        <span aria-hidden="true">{letters}</span>
      </button>
    </p>
  </div>;
}
