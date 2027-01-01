/* MathQuest · tutor service.
   The interface talks only to MQ.tutor.ask(intent, context). Version 1 answers with prepared,
   rule-based explanations. No AI is connected. A later version can register a provider that
   calls the Claude API through a secure backend; see ClaudeTutorProvider below. */
(() => {
  /* Intents: 'explain' | 'hint' | 'example' | 'simple' | 'why'
     Context: { question, lastTry:{raw,res}, hints, topic }
     Reply:   { parts:[{t:[en,sv], kind?}], source:'rules'|'claude' } */
  const L = (en, sv) => [en, sv];
  const RuleTutorProvider = {
    id: 'rules', live: false,
    async ask(intent, { question: q, lastTry, topic, hints = 0 }) {
      const t = MQ.topic(q ? q.topic : topic), P = [];
      if (intent === 'explain') {
        if (q) P.push({ t: L(`This is a question about ${t.n[0].toLowerCase()}. You are practising to: ${t.obj[0][0].toLowerCase() + t.obj[0].slice(1)}.`, `Det här är en fråga om ${t.n[1].toLowerCase()}. Du övar på att ${t.obj[1][0].toLowerCase() + t.obj[1].slice(1)}.`) }, { t: q.p, kind: 'quote' }, { t: L('Say it in your own words first. What do you know, and what should you find out?', 'Säg det med egna ord först. Vad vet du och vad ska du ta reda på?') });
        else P.push({ t: t.idea });
        P.push({ t: t.ask, kind: 'ask' });
      }
      if (intent === 'hint') {
        if (!q) P.push({ t: t.ask, kind: 'ask' });
        else { const H = MQ.store.hintsOf(q); P.push({ t: H[Math.min(Math.max(hints - 1, 0), H.length - 1)] }, { t: L('Try one small step with that, then check.', 'Pröva ett litet steg med det och kontrollera sedan.') }); }
      }
      if (intent === 'example') {
        const lvl = q ? q.level : MQ.store.top(t.id).lvl; let e;
        if (q && !/^claim_/.test(q.tpl)) e = MQ.generator.generate({ tpl: q.tpl, level: lvl, avoid: new Set([q.sig]) });
        else for (let i = 0; i < 20 && (!e || /^claim_/.test(e.tpl)); i++) e = MQ.generator.generate({ topic: t.id, level: Math.min(lvl, 4) });
        P.push({ t: L('Here is a question of the same kind, with other numbers:', 'Här är en fråga av samma sort, med andra tal:') }, { t: e.p, kind: 'quote', vis: e.vis }, { kind: 'steps', steps: e.s }, { t: q ? L('Now go back to your own question. Which step is the same?', 'Gå nu tillbaka till din egen fråga. Vilket steg är likadant?') : L('Do you want to try one yourself?', 'Vill du pröva en själv?') });
      }
      if (intent === 'simple') P.push({ t: t.idea }, { t: L('An example from real life:', 'Ett exempel från vardagen:') }, { t: t.life, kind: 'quote' });
      if (intent === 'why') {
        if (!q || !lastTry) P.push({ t: L('Answer a question first. If something goes wrong, I can help you look for the reason.', 'Svara på en fråga först. Om något blir fel kan jag hjälpa dig att leta efter orsaken.') });
        else if (lastTry.ok) P.push({ t: L('Your last answer was right. Can you explain to someone how you did it?', 'Ditt senaste svar var rätt. Kan du förklara för någon hur du gjorde?') });
        else {
          const res = MQ.validator.check(q, lastTry.raw, 'xxxxxxxxxx'), g = MQ.validator.diagnose(q, res), w = lastTry.work ? MQ.working.analyse({ ...q, steps: q.s }, lastTry.work, false) : null;
          if (w && w.errors.length) P.push({ t: L(`I checked the working you wrote. Look at line ${w.errors[0].step} once more. The two sides of the equals sign are not worth the same.`, `Jag kontrollerade uträkningen du skrev. Titta på rad ${w.errors[0].step} en gång till. De två sidorna av likhetstecknet är inte lika mycket värda.`) });
          if (g) P.push({ t: g.text || MQ.I18N.pair(g.code) });
          if (!P.length) P.push({ t: L('I cannot see exactly what happened from the answer alone. Let us check it step by step.', 'Jag kan inte se exakt vad som hände bara av svaret. Vi kontrollerar steg för steg.') }, { t: q.h });
          P.push({ t: L('Write one step per line in the working box. Then I can check every line.', 'Skriv ett steg per rad i rutan för uträkning. Då kan jag kontrollera varje rad.') });
        }
      }
      return { parts: P, source: 'rules' };
    }
  };
  /* Placeholder for a future version. Not connected and never used by this page.
     Plan: browser -> own backend (holds the API key, filters, logs nothing personal) -> Claude API.
     Send only: question, topic, level, the child's answer and language. Never a name or other personal data.
     Scores must still come from validator.js, not from the model. */
  const ClaudeTutorProvider = { id: 'claude', live: false, async ask() { throw new Error('ClaudeTutorProvider is not connected in this version'); } };
  let provider = RuleTutorProvider;
  MQ.tutor = { providers: { RuleTutorProvider, ClaudeTutorProvider }, use: p => { provider = p; }, get live() { return provider.live; }, ask: (i, c) => provider.ask(i, c) };
})();
